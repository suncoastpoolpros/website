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
    const attachments =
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
        bcc: bcc || undefined,
        subject: proposalSubject(payload),
        html,
        text,
        attachments,
        tags: [{ name: 'source', value: 'admin_proposal' }],
      });
    } catch (err) {
      console.log('[admin/send-proposal] delivery_failed:', String(err).slice(0, 300));
      return json({ ok: false, error: 'delivery_failed', detail: String(err).slice(0, 300) }, 502);
    }

    /**
     * `stored` is the honest half of this response. A storage failure
     * deliberately does NOT fail the send — the customer still gets their
     * proposal and PDF — but it means the email went out WITHOUT an accept
     * link and the quote is in no list anywhere. Reporting only `ok: true`
     * made that indistinguishable from a clean send, so the one case that
     * needs the operator's attention was the one case they never saw.
     */
    return json({ ok: true, stored: !!token, url: acceptLink || null }, 200);
  } catch (err) {
    console.log('[admin/send-proposal] server_error:', String(err).slice(0, 300));
    return json({ ok: false, error: 'server_error' }, 500);
  }
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);

// ----- email body -------------------------------------------------------

// Business NAP — kept in sync with src/lib/contact.ts (functions can't import
// from the client src tree, so these are duplicated here intentionally).
const BIZ = {
  name: 'Suncoast Pool Pros',
  phoneDisplay: '(727) 295-3621',
  phoneHref: 'tel:+17272953621',
  websiteDisplay: 'suncoastpoolpros.com',
  websiteHref: 'https://suncoastpoolpros.com',
  email: 'service@suncoastpoolpros.com',
  // The wave mark as a PNG (mail apps do not show SVG), 88x56 for a 44x28 slot.
  // Images in public/ are cached for a year: a new logo is a NEW file name.
  mark: 'https://suncoastpoolpros.com/email-mark-v1.png',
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
   * A COMPANY NAME IS NOT SPLIT FOR A FIRST NAME. "Sunset Cove HOA" would greet
   * "Hello Sunset," which reads like a mail-merge misfire, and commercial
   * accounts are a real part of the book. Anything carrying a company marker
   * gets the plain greeting instead — the cost of being wrong is a slightly
   * formal opening, against addressing a condo association by its first word.
   */
  const COMPANY_MARKER =
    /\b(llc|inc|incorporated|corp|corporation|company|ltd|limited|lp|llp|hoa|coa|condo|condominium|association|properties|property|management|apartments|realty|resort|trust|group|holdings|rentals|villas|estates)\b/i;
  const firstNameOf = (full: string): string => {
    const t = full.trim();
    if (!t || COMPANY_MARKER.test(t)) return '';
    // "Timms, Jonathan" is surname-first, so the given name is after the comma.
    // Splitting on whitespace alone would greet the customer by their surname.
    const source = t.includes(',') ? t.slice(t.indexOf(',') + 1).trim() : t;
    const first = source.split(/\s+/)[0].replace(/[,.]+$/, '');
    // A single initial ("J Timms") is not a name to greet someone by.
    if (first.length < 2) return '';
    // Capitalise the first letter only. Lower-casing the rest would turn
    // McDonald into Mcdonald, and a name typed in a hurry shouldn't reach the
    // customer as "Hello maria,".
    return first.charAt(0).toUpperCase() + first.slice(1);
  };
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
  const numberLabel = proposalNumber ? `Proposal #${proposalNumber}` : '';
  /**
   * Without a link there is no way in but the attachment, so the email has to
   * fall back to the reply-to-accept route it always had. Storage being down
   * must never cost the customer a way to say yes.
   */
  const hasLink = acceptLink !== '';

  // No price anywhere in this email: the price lives in the proposal.
  const body = hasLink
    ? `Thanks for the chance to quote your pool service. Your proposal covers the scope of work, what’s included in your rate, and the price. When you’re ready, you can approve it from the same page and we’ll be in touch to schedule.`
    : `Thanks for the chance to quote your pool service. Your proposal is attached to this email as a PDF. It covers the scope of work, what’s included in your rate, and the price.`;
  const pdfNote = hasLink
    ? 'A PDF copy is attached to this email.'
    : `To accept, reply “APPROVED” to this email and we’ll be in touch to schedule.`;
  const questions = `Questions? Reply to this email or text ${BIZ.phoneDisplay}.`;

  const text = [
    heading,
    ...emailNoteParas,
    body,
    ...(hasLink ? [`View your proposal:\n${acceptLink}`] : []),
    pdfNote,
    questions,
    `${BIZ.name}\n${BIZ.phoneDisplay}  |  ${BIZ.email}\n${BIZ.websiteDisplay}`,
  ].join('\n\n');

  /*
   * THE HTML. Tables and inline styles throughout, because that is what mail
   * apps honour; the one <style> block holds only the phone rules, and the
   * email still fits and reads properly where a mail app throws that block
   * away (the Gmail app does for non-Gmail accounts).
   *
   * FLUID, NOT 560px FIXED. The card is 100% wide up to 560px. Outlook on
   * Windows ignores max-width, so it gets a 560px table of its own: the
   * [if mso] wrapper.
   *
   * THE HEADER NEVER FORCES THE CARD WIDER THAN THE SCREEN. At normal widths
   * it is one line. Squeezed (a 320px phone in a mail app that ignores the
   * phone rules, or a six-digit proposal number), the business name and the
   * word "Proposal" may fold onto a second line rather than push the card
   * sideways; "#1017" itself never breaks. With the phone rules applied, the
   * word "Proposal" drops below 380px and the number alone remains.
   *
   * THE LOGO is a PNG at a permanent address (mail apps do not show SVG, and
   * images in public/ are cached for a year, so a new logo means a new file
   * name, never a changed file). The name beside it is live text, so it still
   * shows when a mail app is holding images back.
   *
   * THE BUTTON is solid brand blue #1669AE, the quote page's own. Outlook on
   * Windows draws its own rounded button from the VML block, since it ignores
   * the padding and radius of a link.
   *
   * NO HTML COMMENTS except those Outlook wrappers: anything else is sent to
   * the customer in the message source. Notes belong in this comment.
   */
  const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`;
  const para = (t: string, last = false): string =>
    `<p style="margin:0 0 ${last ? 0 : 16}px 0;font-family:${FONT};font-size:16px;line-height:1.6;color:#374151;">${escapeHtml(t)}</p>`;
  const link = escapeHtml(acceptLink);
  const button = hasLink
    ? `<tr><td class="sc-row" align="center" style="padding:24px 32px 0 32px;">
          <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${link}" style="height:48px;v-text-anchor:middle;width:230px;" arcsize="21%" stroke="f" fillcolor="#1669AE"><w:anchorlock/><center style="color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:16px;font-weight:600;">View your proposal</center></v:roundrect><![endif]-->
          <!--[if !mso]><!-- --><table role="presentation" class="sc-btn-wrap" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr><td align="center" bgcolor="#1669AE" style="border-radius:10px;background:#1669AE;">
            <a href="${link}" class="sc-btn" style="display:inline-block;height:48px;line-height:48px;padding:0 28px;border-radius:10px;background:#1669AE;font-family:${FONT};font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;white-space:nowrap;">View your proposal</a>
          </td></tr></table><!--<![endif]-->
        </td></tr>`
    : '';
  const quiet = 'color:#8a95a3;text-decoration:none;';
  const html = `
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<style>
@media only screen and (max-width:480px){
.sc-outer{padding:16px 12px 24px 12px !important}
.sc-row{padding-left:22px !important;padding-right:22px !important}
.sc-head{padding-top:18px !important;padding-bottom:18px !important}
.sc-top{padding-top:26px !important}
.sc-h1{font-size:22px !important}
.sc-name{font-size:15px !important}
.sc-num{font-size:11px !important;padding-left:8px !important}
.sc-btn-wrap{width:100% !important}
.sc-btn{display:block !important;height:50px !important;line-height:50px !important;padding:0 !important;text-align:center !important}
}
@media only screen and (max-width:379px){
.sc-word{display:none !important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f4f6f9;">Your proposal from Suncoast Pool Pros is ready to view.${'&nbsp;&zwnj;'.repeat(60)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f6f9" style="background:#f4f6f9;">
    <tr><td class="sc-outer" align="center" style="padding:32px 12px;">
      <!--[if mso]><table role="presentation" width="560" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e6e9ee;border-radius:12px;border-collapse:separate;">
        <tr><td class="sc-row sc-head" style="padding:22px 32px;border-bottom:1px solid #e6e9ee;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="left" valign="middle">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td valign="middle" style="padding-right:10px;"><a href="${BIZ.websiteHref}" style="color:#0a1628;text-decoration:none;"><img src="${BIZ.mark}" width="44" height="28" alt="Suncoast Pool Pros" style="display:block;border:0;width:44px;height:28px;font-family:${FONT};font-size:10px;line-height:14px;font-weight:700;color:#0a1628;"></a></td>
                <td valign="middle" class="sc-name" style="font-family:${FONT};font-size:16px;line-height:1.2;font-weight:700;color:#0a1628;"><a href="${BIZ.websiteHref}" style="color:#0a1628;text-decoration:none;">Suncoast Pool Pros</a></td>
              </tr></table>
            </td>
            ${
              numberLabel
                ? `<td align="right" valign="middle" class="sc-num" style="padding-left:12px;font-family:${FONT};font-size:12px;line-height:1.2;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#5b6676;"><span class="sc-word">Proposal </span><span style="white-space:nowrap;">#${proposalNumber}</span></td>`
                : ''
            }
          </tr></table>
        </td></tr>
        <tr><td class="sc-row sc-top" style="padding:32px 32px 0 32px;">
          <h1 class="sc-h1" style="margin:0 0 16px 0;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:700;color:#0a1628;">${escapeHtml(heading)}</h1>
          ${emailNoteParas.map((t) => para(t)).join('')}
          ${para(body, true)}
        </td></tr>
        ${button}
        <tr><td class="sc-row" align="center" style="padding:${hasLink ? 8 : 24}px 32px 30px 32px;font-family:${FONT};font-size:13px;line-height:1.6;color:#5b6676;">${escapeHtml(pdfNote)}</td></tr>
        <tr><td class="sc-row" align="center" bgcolor="#fafbfc" style="padding:18px 32px;border-top:1px solid #e6e9ee;background:#fafbfc;border-radius:0 0 11px 11px;font-family:${FONT};font-size:14px;line-height:1.6;color:#374151;">Questions? Reply to this email or text <a href="${BIZ.phoneHref}" style="color:#0a1628;font-weight:600;text-decoration:none;white-space:nowrap;">${escapeHtml(BIZ.phoneDisplay)}</a>.</td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
        <tr><td align="center" style="padding:18px 12px 0 12px;font-family:${FONT};font-size:12px;line-height:1.7;color:#8a95a3;">
          Suncoast Pool Pros<br>
          <a href="${BIZ.phoneHref}" style="${quiet}white-space:nowrap;">${escapeHtml(BIZ.phoneDisplay)}</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="mailto:${BIZ.email}" style="${quiet}">${BIZ.email}</a><br>
          <a href="${BIZ.websiteHref}" style="${quiet}">${BIZ.websiteDisplay}</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`.trim();

  return { html, text, defaultGreeting };
};

const sanitizeFilename = (name: unknown): string =>
  typeof name === 'string' ? name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80) : '';

const safe = (s: string, max: number): string => s.slice(0, max);
const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
