/**
 * POST /api/admin/send-proposal — email a built proposal to the customer.
 *
 * Auth-gated: requires a valid admin session cookie (set by /api/admin/login).
 *
 * The admin's browser renders the proposal to a PDF and posts it here as base64.
 * We attach it and send via Resend, BCC'ing the business inbox so there's always
 * a sent-copy on record (the design is stateless — no proposal database). The
 * customer approves by replying "approved", so Reply-To points at the business
 * inbox, not the no-reply From address.
 */
import { cleanEmail, proposalNumberOrNull, quoteUrl, saveQuote, saveQuotePhotos } from '../_quotes';
import {
  EMAIL_BIZ as BIZ,
  EMAIL_CONTACT_TEXT,
  EMAIL_FONT,
  EMAIL_QUESTIONS_TEXT,
  emailButtonRow,
  escapeHtml,
  firstNameOf,
  renderEmail,
} from '../_emailLayout';
import {
  type AdminContext,
  type AdminEnv,
  json,
  isAllowedOrigin,
  readBoundedText,
  requireSession,
  sendViaResend,
} from './_shared';

// PDFs are small one-pagers, but base64 inflates ~33%. 6 MB covers a generous
// proposal with a logo while still rejecting obvious abuse.
/**
 * Carries the rendered PDF **and** the photos that went into it, so it needs
 * room for both. 6 MB was sized for the PDF alone; with eight photos also on
 * the payload the two together can pass it, and the send would fail after the
 * PDF had already been rendered.
 */
const MAX_BODY_BYTES = 14 * 1024 * 1024;
const FIELD_MAX = 4000;

type Customer = { name?: string; address?: string; email?: string; phone?: string };
type Pool = {
  gallons?: string;
  length?: string;
  width?: string;
  avgDepth?: string;
  shape?: string;
  sanitization?: string;
  pump?: string;
  filterType?: string;
  filterServiceIncluded?: boolean | string;
  filter?: string;
  heater?: string;
  automation?: string;
  equipmentNotes?: string;
};
type Tier = {
  name?: string;
  price?: string;
  tagline?: string;
  priceNote?: string;
  includes?: string[];
  recommended?: boolean;
  valueNote?: string;
  finePrint?: string;
};

type Proposal = {
  scope?: string;
  price?: string;
  addOns?: Array<{ label?: string; price?: string }>;
  includeBenefits?: boolean;
  emailNote?: string;
  pricingMode?: string;
  tiers?: Tier[];
  /** 'recurring' | 'recovery' | 'repair'; absent means recurring. */
  jobKind?: string;
};

/**
 * The two lines of the email that are NOT derived from a form field.
 *
 * The greeting is computed from the customer's name and the subject from the
 * proposal number, which is right nearly every time and occasionally isn't:
 * an HOA quote addressed to the association has no first name to greet, a
 * property manager wants their own name rather than the entity's, a follow-up
 * send wants a subject that says so. Everything else in the email — the note,
 * the prices, the scope — is already an editable field somewhere in the
 * builder, so these are the only two that needed a way in.
 *
 * Absent or blank means "use the computed default", NOT "send an empty
 * greeting". The review step seeds its inputs with the defaults and only sends
 * back what the operator actually changed.
 */
type EmailOverrides = { subject?: string; greeting?: string };

export type SendProposalPayload = {
  customer?: Customer;
  pool?: Pool;
  proposal?: Proposal;
  overrides?: EmailOverrides;
  /** Reserved by the builder before it rendered the PDF, and printed on it. */
  proposalNumber?: number | null;
  pdfBase64?: string;
  /** Downscaled data URLs, stored so the customer's own download matches. */
  photos?: string[];
  filename?: string;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const onRequestPost = async (ctx: AdminContext): Promise<Response> => {
  const { request, env } = ctx;
  try {
    if (!isAllowedOrigin(request, env)) {
      return json({ ok: false, error: 'forbidden' }, 403);
    }

    const denied = await requireSession(request, env);
    if (denied) return denied;

    let payload: SendProposalPayload;
    try {
      payload = JSON.parse(await readBoundedText(request, MAX_BODY_BYTES)) as SendProposalPayload;
    } catch {
      return json({ ok: false, error: 'bad_request' }, 400);
    }

    const customer = { ...(payload.customer ?? {}), email: cleanEmail(payload.customer?.email) };
    const toEmail = customer.email;
    if (!EMAIL_RE.test(toEmail)) {
      return json({ ok: false, error: 'invalid_customer_email' }, 400);
    }

    const apiKey = env.RESEND_API_KEY;
    // Proposals send from service@ (a monitored inbox) rather than the no-reply
    // contact address, so a customer who replies outside the "APPROVED" flow
    // still reaches a real mailbox. Overridable via PROPOSAL_FROM_EMAIL.
    const fromEmail = env.PROPOSAL_FROM_EMAIL || 'service@suncoastpoolpros.com';
    // Reply-To must NEVER fall back to CONTACT_TO_EMAIL: that's the contact
    // form's delivery inbox and is deliberately a personal gmail address, which
    // would then be visible to every customer who gets a proposal. Fall back to
    // the public service@ address instead (it forwards to the same inbox).
    const replyTo = env.PROPOSAL_REPLY_TO || 'service@suncoastpoolpros.com';
    const bcc = env.CONTACT_TO_EMAIL || env.PROPOSAL_REPLY_TO;
    if (!apiKey || !fromEmail) {
      const missing = [!apiKey && 'RESEND_API_KEY', !fromEmail && 'PROPOSAL_FROM_EMAIL/CONTACT_FROM_EMAIL']
        .filter(Boolean)
        .join(', ');
      return json({ ok: false, error: 'email_config_missing', detail: missing }, 500);
    }
    // Show the business name in the inbox ("Suncoast Pool Pros") instead of the
    // bare noreply@ address. Resend accepts "Display Name <email@domain>".
    const from = fromEmail.includes('<') ? fromEmail : `${BIZ.name} <${fromEmail}>`;

    // Stored before sending so the email can carry a one-click accept link.
    // Returns null when D1 isn't bound or the write fails — the proposal then
    // sends exactly as it always has, minus the link.
    // Trust the number the builder sent rather than reserving a second one:
    // it's already printed on the attached PDF, and a fresh reservation here
    // would store a number the customer's document doesn't show.
    const proposalNumber = proposalNumberOrNull(payload.proposalNumber);
    const token = await saveQuote((env as { DB?: unknown }).DB, {
      customer,
      pool: payload.pool ?? {},
      proposal: payload.proposal ?? {},
      number: proposalNumber,
    });
    /**
     * The BREAKDOWN-first link, not the plans-first one.
     *
     * /approve-… exists for a customer who has already read the proposal and
     * only needs to sign. That used to describe every emailed customer, because
     * the email itself carried the Difference box, the value stack and the
     * plans. It no longer does — so dropping them straight onto two priced
     * cards would be asking them to choose between numbers they have not been
     * given a reason for.
     */
    const acceptLink = token ? quoteUrl(new URL(request.url).origin, token, proposalNumber) : '';
    // After the response, never before it. The photos are already inside the
    // PDF being attached, so this is purely the archival copy for a later
    // re-download — it must not add seconds to the send the operator is
    // waiting on, and it must not be able to fail it.
    if (token && Array.isArray(payload.photos) && payload.photos.length > 0) {
      ctx.waitUntil?.(saveQuotePhotos((env as { DB?: unknown }).DB, token, payload.photos));
    }

    const { html, text } = composeProposalEmail(payload, env, acceptLink);
    const attach = attachesPdf(payload, acceptLink !== '');
    const pdf =
      typeof payload.pdfBase64 === 'string' && payload.pdfBase64.length > 0
        ? [
            {
              filename: sanitizeFilename(payload.filename) || 'Suncoast-Pool-Proposal.pdf',
              // Strip a data: URI prefix if the client left one on.
              content: payload.pdfBase64.replace(/^data:[^;]+;base64,/, ''),
            },
          ]
        : undefined;

    try {
      await sendViaResend(apiKey, {
        from,
        to: toEmail,
        replyTo: replyTo || undefined,
        // With the PDF attached, the owner's copy is a BCC of this email, as
        // it always was. Without it, the owner gets their own copy below.
        bcc: attach ? bcc || undefined : undefined,
        subject: proposalSubject(payload),
        html,
        text,
        attachments: attach ? pdf : undefined,
        tags: [{ name: 'source', value: 'admin_proposal' }],
      });
    } catch (err) {
      console.log('[admin/send-proposal] delivery_failed:', String(err).slice(0, 300));
      return json({ ok: false, error: 'delivery_failed', detail: String(err).slice(0, 300) }, 502);
    }

    /*
     * The owner's record keeps its PDF. When the customer's email goes without
     * one, the owner's copy is sent separately, with it: the same email, the
     * PDF attached. Never allowed to fail the send, which has already happened.
     */
    if (!attach && bcc) {
      await sendViaResend(apiKey, {
        from,
        to: bcc,
        subject: `Your copy: ${proposalSubject(payload)}`,
        html,
        text,
        attachments: pdf,
        tags: [{ name: 'source', value: 'admin_proposal_owner_copy' }],
      }).catch((err) => console.log('[admin/send-proposal] owner_copy_failed:', String(err).slice(0, 300)));
    }

    /**
     * `stored` is the honest half of this response. A storage failure
     * deliberately does NOT fail the send — the customer still gets their
     * proposal and PDF — but it means the email went out WITHOUT an accept
     * link and the quote is in no list anywhere. Reporting only `ok: true`
     * made that indistinguishable from a clean send, so the one case that
     * needs the operator's attention was the one case they never saw.
     */
    return json({ ok: true, stored: !!token, url: acceptLink || null, attached: attach }, 200);
  } catch (err) {
    console.log('[admin/send-proposal] server_error:', String(err).slice(0, 300));
    return json({ ok: false, error: 'server_error' }, 500);
  }
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);

// ----- email body -------------------------------------------------------

/**
 * Does the customer's proposal email carry the PDF? One switch per kind of
 * job, so the owner can change a type without touching the code below.
 *
 * RECURRING: NO (Dec 2026). The email is deliberately price-free and the PDF
 * shows the price; an attached PDF goes out of date if the quote is changed;
 * and the customer reads, downloads and accepts on the proposal page anyway.
 * One-time cleanups and repairs keep it for now. (Commercial bids are not
 * emailed from here at all: they are downloaded and handed over.)
 */
export const ATTACH_PDF_TO_EMAIL: Record<'recurring' | 'recovery' | 'repair', boolean> = {
  recurring: false,
  recovery: true,
  repair: true,
};

/**
 * The money-back guarantee's length as the recurring email words it. A copy of
 * GUARANTEE_BENEFIT's (src/components/admin/proposalBenefits.ts), which
 * functions/ can't import; scripts/check-mirrors.mjs fails the build if the two
 * disagree.
 */
export const EMAIL_GUARANTEE_TERM = 'two-week';

/**
 * Whether this email carries the PDF. Always yes when there is no proposal
 * link (storage was down): the attachment is then the only way to read it.
 */
export const attachesPdf = (p: SendProposalPayload, hasLink: boolean): boolean => {
  const k = p.proposal?.jobKind;
  const kind = k === 'recovery' || k === 'repair' ? k : 'recurring';
  return !hasLink || ATTACH_PDF_TO_EMAIL[kind];
};


// The Suncoast Difference, the value stack and the plan cards used to be
// duplicated here so the EMAIL could render them beside the PDF. The email no
// longer renders the proposal — it carries a note and a link — so the copies
// are gone rather than left to rot. They live once, in src/components/admin/,
// and reach the customer through the PDF and the approve page.


/**
 * The subject line.
 *
 * Short, and it does NOT repeat the sender. The From name already displays
 * "Suncoast Pool Pros" beside the subject, so the 22 characters this used to
 * spend saying it again bought nothing — and phone inboxes truncate around
 * 35–40, which put the proposal NUMBER, the one part worth reading, at risk of
 * being cut.
 *
 * One wording for both pricing modes. It used to say "Plans" or "Proposal",
 * which on a single-price send read "Your Pool Service Proposal — Proposal
 * #1042": the same word twice in six.
 *
 * Shared by the send and the review step so what the operator approves is the
 * subject that goes out, rather than a second copy of this sentence.
 */
export const proposalSubject = (p: SendProposalPayload): string => {
  const override = safe(String(p.overrides?.subject ?? '').trim(), 160);
  if (override) return override;
  const n = proposalNumberOrNull(p.proposalNumber);
  return `Your pool service proposal${n ? ` (#${n})` : ''}`;
};

// Exported (not just module-local) so the email can be rendered and eyeballed
// offline — it's a pure function of the payload, and it's customer-facing HTML
// that no test would otherwise cover.
/**
 * The covering email — a short note and a way in, NOT the proposal itself.
 *
 * It used to render the whole thing: the Difference box, the value stack, both
 * plan cards and the scope. Two problems with that, and the second is the one
 * that decided it.
 *
 * It duplicated the PDF, which is why scripts/check-mirrors.mjs had to exist —
 * every promise and every price written twice, in two languages, drifting
 * quietly apart.
 *
 * And it let a customer read the entire proposal, decide, and reply without
 * ever opening the link. Quote activity then showed "Not opened yet" on a quote
 * that had been read twice, which is worse than no signal at all: it reads as
 * cold and invites chasing someone who is already sold, or writing off someone
 * who is still deciding.
 *
 * So the body carries the customer's own note, the number, and one button. The
 * proposal lives in two places the customer must actually open — the attached
 * PDF, and the link — and both are things we can see them do.
 */
export const composeProposalEmail = (
  p: SendProposalPayload,
  _env: AdminEnv,
  /** Where the proposal is read and accepted. Empty when storage is down. */
  acceptLink = '',
  /** `defaultGreeting` is what the composer WOULD have used, so the review step
   *  can seed its input and offer "use the default" after an edit. */
): { html: string; text: string; defaultGreeting: string } => {
  const proposalNumber = proposalNumberOrNull(p.proposalNumber);
  const name = safe(String(p.customer?.name ?? '').trim(), 120);
  /**
   * The first name the heading uses ("Your proposal is ready, Jonathan"), or
   * none, in which case the heading simply reads "Your proposal is ready".
   *
   * The no-name case is common now, not an edge: a quote can be saved from an
   * address alone, which is the whole point of the texted-lead flow. It used to
   * read "Hi there," — a stranger's cheeriness where a business letter should
   * simply open.
   *
   * A company name is never split for a first name: see firstNameOf.
   */
  /**
   * The builder now STATES what the name is (customer.nameMode), so the
   * marker regex above is only the fallback for quotes sent by an older
   * client. Stated beats guessed: 'company' is never greeted by its first
   * word even when no marker word appears ("Blue Horizon"), and 'person'
   * greets from the explicit first-name field — so an operator who filled in
   * only a last name gets "Hello," rather than "Hello Timms,".
   */
  const nameMode = String((p.customer as { nameMode?: unknown } | undefined)?.nameMode ?? '');
  const explicitFirst = String(
    (p.customer as { firstName?: unknown } | undefined)?.firstName ?? '',
  ).trim();
  const greetName =
    nameMode === 'company'
      ? ''
      : nameMode === 'person'
        ? firstNameOf(explicitFirst)
        : firstNameOf(name);
  /**
   * The heading: "Your proposal is ready, Doug", or without the name for a
   * company or when there is no first name to use.
   *
   * It is the line the review step lets the operator reword (the field is
   * still called `greeting` on the wire, from when this was "Hello Doug,").
   * A blank override means "nothing typed", not "no heading".
   */
  const defaultGreeting = greetName ? `Your proposal is ready, ${greetName}` : 'Your proposal is ready';
  const heading = safe(String(p.overrides?.greeting ?? '').trim(), 120) || defaultGreeting;
  // Email only: deliberately absent from the PDF, which is the formal document.
  const emailNote = safe(String(p.proposal?.emailNote ?? '').trim(), FIELD_MAX);
  const emailNoteParas = emailNote.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  /**
   * Without a link there is no way in but the attachment, so the email has to
   * fall back to the reply-to-accept route it always had. Storage being down
   * must never cost the customer a way to say yes.
   */
  const hasLink = acceptLink !== '';

  // No price anywhere in this email: the price lives in the proposal.
  //
  // Recurring service names the two things that stop "let me think about it"
  // right before an approval: no contract, and the money-back guarantee. Both
  // are on every recurring proposal page already (scripts/check-mirrors.mjs
  // fails the build if either stops being true there), so the email repeats a
  // promise; it never makes a new one. One-time jobs have neither, so they
  // get the plain version.
  const recurring = !['recovery', 'repair'].includes(String(p.proposal?.jobKind ?? ''));
  const opener = 'Thanks for the opportunity to earn your business.';
  const body = !hasLink
    ? `${opener} Your proposal is attached to this email as a PDF. It covers the scope of work, what’s included in your rate, and the price.`
    : recurring
      ? `${opener} Your proposal shows exactly what we do on every visit and your monthly price. There’s no contract, and it’s backed by our ${EMAIL_GUARANTEE_TERM} money-back guarantee. If it looks right, approve it on the same page and we’ll reach out to schedule your first service.`
      : `${opener} Your proposal covers the work, what’s included, and the price. If it looks right, approve it on the same page and we’ll reach out to get you on the schedule.`;
  // Never the "attached" wording on an email without the attachment.
  const pdfNote = hasLink
    ? attachesPdf(p, true)
      ? 'A PDF copy is attached to this email.'
      : 'Want a copy to keep? You can download a PDF from your proposal page.'
    : `To accept, reply “APPROVED” to this email and we’ll be in touch to schedule.`;

  const text = [
    heading,
    ...emailNoteParas,
    body,
    ...(hasLink ? [`View your proposal:\n${acceptLink}`] : []),
    pdfNote,
    EMAIL_QUESTIONS_TEXT,
    EMAIL_CONTACT_TEXT,
  ].join('\n\n');

  // The look (header, card, button, footer) lives in _emailLayout.ts.
  const rows = `${hasLink ? emailButtonRow(acceptLink) : ''}
        <tr><td class="sc-row" align="center" style="padding:${hasLink ? 8 : 24}px 32px 30px 32px;font-family:${EMAIL_FONT};font-size:13px;line-height:1.6;color:#5b6676;">${escapeHtml(pdfNote)}</td></tr>`;
  const html = renderEmail({
    preheader: 'Your proposal from Suncoast Pool Pros is ready to view.',
    number: proposalNumber,
    heading,
    intro: [...emailNoteParas, body],
    rows,
  });

  return { html, text, defaultGreeting };
};

const sanitizeFilename = (name: unknown): string =>
  typeof name === 'string' ? name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80) : '';

const safe = (s: string, max: number): string => s.slice(0, max);

