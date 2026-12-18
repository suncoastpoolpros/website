/**
 * POST /api/bid/accept — a property accepts a commercial bid on its link.
 *
 * The commercial twin of /api/quote/accept (owner's call, Dec 17 2026: "they
 * can agree on page just like residential"). Until then a bid was accepted
 * only by returning a signed copy of the PDF, which the page still offers.
 *
 * What is agreed to is the BID ITSELF: its scope, exclusions and terms are
 * written into it, so it is the agreement, where a residential quote points to
 * the Service Agreement. The signer picks one of the frequencies it prices,
 * confirms they may sign for the property, and types their name; that, the
 * time and the IP address are the record. A signed bid can no longer be edited
 * (save-commercial refuses it), so the stored bid stays what was signed.
 *
 * Then, exactly once: a billed customer in PoolLogic at that frequency's
 * monthly total, on the bid's payment terms (the owner's choice, Dec 17 2026),
 * the ACCEPTED email to the owner, and a confirmation to the signer (and to
 * the property's email on file, when that is someone else).
 */
import { acceptQuote, findSignedSibling, getQuote, isThrottled, recordLookupFailure } from '../_quotes';
import {
  BID_OPTIONS,
  bidOptionOf,
  bidOptionTotal,
  bidValidThrough,
  bidVersion,
  isBidExpired,
  paymentTermsDays,
} from '../_bids';
import { sendViaResend } from '../admin/_shared';
import { onboardInPoolLogic } from '../_poollogic';
import { composeConfirmationEmail, money, startLabel } from '../_confirmEmail';
import { EMAIL_BIZ as BIZ, firstNameOf } from '../_emailLayout';

type Ctx = {
  request: Request;
  env: {
    DB?: unknown;
    RESEND_API_KEY?: string;
    PROPOSAL_FROM_EMAIL?: string;
    PROPOSAL_REPLY_TO?: string;
    CONTACT_TO_EMAIL?: string;
    POOLLOGIC_API_KEY?: string;
  };
  waitUntil?: (p: Promise<unknown>) => void;
};

type Body = {
  token?: string;
  /** A BID_OPTIONS key: 'twice' | 'thrice' | 'fivex' | 'daily'. */
  option?: string;
  signer?: { title?: string; email?: string; phone?: string };
  preferredStart?: string;
  accessNotes?: string;
  /** The typed full name: the signature. */
  signature?: string;
  /** "I am authorized to sign for <property> and agree to this proposal and the Privacy Policy." */
  agree?: boolean;
  /** The bidVersion the page was showing (from the bid's GET). */
  version?: string;
};

/** What a signed bid is agreed against: the bid as stored, which can no longer change. */
const BID_TERMS_VERSION = 'commercial-bid';
const MAX_BODY_BYTES = 16 * 1024;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const json = (body: unknown, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const clean = (v: unknown, max = 200): string => String(v ?? '').trim().slice(0, max);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/**
 * Already signed: the original decision, with ITS monthly total (from the
 * signed row's own bodies of water), never the total of the frequency this
 * request picked. No bodies (a signed sibling row): no total.
 */
const alreadyAccepted = (plan: string | null, at: string | null, bodies?: unknown): Response => {
  const signedFor = BID_OPTIONS.find((o) => o.name === plan);
  const total = signedFor && bodies !== undefined ? bidOptionTotal(bodies, signedFor) : 0;
  return json({ ok: true, alreadyAccepted: true, plan, at, ...(total > 0 ? { total } : {}) }, 200);
};

/**
 * Who covers the days between visits, by frequency and class. An exempt pool
 * (condo-small or condo-large: MIRRORS tierFor in
 * src/components/admin/commercialClassification.ts) is never handed the days
 * between as a duty, as on the bid (betweenVisitsLine).
 */
const isExemptClass = (classification: string): boolean =>
  classification === 'condo-small' || classification === 'hoa-small' || classification === 'condo-large';
const betweenVisits = (daily: boolean, forOffice: boolean, exempt: boolean): string =>
  daily
    ? 'We test and log every day, seven days a week. Nothing for your staff to log.'
    : exempt
      ? forOffice
        ? 'We test and log on every visit. Logging the days between is up to them (we recommended it).'
        : 'We test and log on every visit. Logging the days between is up to you. We recommend it.'
      : forOffice
        ? 'We test and log on every visit. Their on-site staff test and log on the days we are not scheduled.'
        : 'We test and log on every visit. Your on-site staff test and log on the days we are not scheduled.';

export const onRequestPost = async (ctx: Ctx): Promise<Response> => {
  const { request, env } = ctx;
  let body: Body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: 'bad_request' }, 400);
    body = JSON.parse(raw) as Body;
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  const token = clean(body.token, 80);
  const option = bidOptionOf(body.option);
  if (!token || !option) return json({ ok: false, error: 'bad_request' }, 400);
  // The one box names the authority to sign, the proposal and the privacy
  // policy. Required here too: the page's checks are a convenience, not evidence.
  if (body.agree !== true) return json({ ok: false, error: 'consent_required' }, 400);
  const signature = clean(body.signature, 120);
  if (signature.length < 2) return json({ ok: false, error: 'signature_required' }, 400);
  const title = clean(body.signer?.title, 80);
  if (title.length < 2) return json({ ok: false, error: 'title_required' }, 400);
  const signerEmail = clean(body.signer?.email, 160);
  if (!EMAIL_RE.test(signerEmail)) return json({ ok: false, error: 'email_required' }, 400);
  const signerPhone = clean(body.signer?.phone, 40);

  // The same throttle as the bid's GET and the residential accept: only a
  // token that misses counts, so a real link never touches it.
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (await isThrottled(env.DB, ip)) return json({ ok: false, error: 'not_found' }, 429);

  const row = await getQuote(env.DB, token);
  let proposal: Record<string, unknown> | null = null;
  try {
    proposal = row ? (JSON.parse(row.proposal_json) as Record<string, unknown>) : null;
  } catch {
    proposal = null;
  }
  // Bids only, and only ones whose link works (see functions/api/bid/[token].ts).
  if (!row || !proposal || proposal.docKind !== 'commercial' || !proposal.business) {
    ctx.waitUntil?.(recordLookupFailure(env.DB, ip));
    return json({ ok: false, error: 'not_found' }, 404);
  }
  // Already signed: report the original decision, record nothing new.
  if (row.accepted_at) return alreadyAccepted(row.accepted_plan, row.accepted_at, proposal.bodies);
  const sibling = await findSignedSibling(env.DB, row);
  if (sibling) return alreadyAccepted(sibling.accepted_plan, sibling.accepted_at);

  // Past the bid's "valid for N days": reading it is fine, signing it is not.
  const validThrough = bidValidThrough(proposal, row.created_at);
  if (isBidExpired(validThrough)) return json({ ok: false, error: 'expired' }, 410);

  // Re-saved since their page loaded (the bid edited and "Update the link"
  // pressed while their tab was open): they would be signing prices or terms
  // they never saw. The page asks them to reload and look again.
  if (clean(body.version, 40) !== (await bidVersion(row.proposal_json))) {
    return json({ ok: false, error: 'changed' }, 409);
  }

  // Only a frequency this bid prices: a crafted request can't sign for one it doesn't.
  const total = bidOptionTotal(proposal.bodies, option);
  if (!(total > 0)) return json({ ok: false, error: 'unknown_option' }, 400);

  const terms = obj(proposal.bid);
  const property = obj(terms.property);
  const propertyName = row.customer_name.trim() || clean(property.name, 160);
  const daily = option.key === 'daily';
  const exempt = isExemptClass(clean(property.classification, 40));
  const paymentTerms = clean(terms.paymentTerms, 40) || 'Net 30';
  const termDays = paymentTermsDays(paymentTerms) ?? 30;
  // Filter deep cleans in the rate, and what extras cost. The '2' MIRRORS
  // TERM_DEFAULTS.deepCleansPerYear (src/components/admin/commercialTerms.ts).
  const deepCleans = clean(terms.deepCleansPerYear, 6).replace(/[^0-9]/g, '') || '2';
  const extraClean = Number(clean(terms.extraDeepCleanPrice, 12).replace(/[^0-9.]/g, ''));
  const filterLine = `Filter deep cleans: ${deepCleans} a year per filter included, extras ${extraClean > 0 ? `${money(extraClean)} each` : 'quoted first'}`;
  const preferredStart = clean(body.preferredStart, 40);
  const accessNotes = clean(body.accessNotes, 1000);
  const priceLabel = `${money(total)}/month`;
  const digits = (s: unknown) => String(s ?? '').replace(/[^0-9]/g, '');

  const onboarding = {
    kind: 'commercial',
    option: option.key,
    plan: option.name,
    monthlyTotal: total,
    logModel: daily ? 'daily' : 'audited',
    signer: { name: signature, title, email: signerEmail, phone: signerPhone },
    preferredStart,
    accessNotes,
    // The terms as they read when signed, beside the stored bid they come from.
    agreedTerms: {
      // Month to month from day one (owner, Dec 17 2026); no fixed term.
      term: 'month to month',
      noticeDays: clean(terms.noticeDays, 10) || '30',
      escalatorPct: clean(terms.escalatorPct, 10),
      deepCleansPerYear: deepCleans,
      extraDeepCleanPrice: extraClean > 0 ? String(extraClean) : 'quoted',
      paymentTerms,
      bidDate: clean(proposal.dateLabel, 40),
      validThrough,
    },
    signature,
    signedAt: new Date().toISOString(),
    signedIp: clean(ip, 60),
    // Stored as given: consent is evidence. One box, three things named.
    agreeAuthority: true,
    agreeProposal: true,
    agreePrivacy: true,
    termsVersion: BID_TERMS_VERSION,
  };

  const ua = request.headers.get('User-Agent') ?? '';
  const recorded = await acceptQuote(
    env.DB,
    token,
    option.name,
    ip,
    ua,
    onboarding,
    // Fills a blank property email only, never overwrites the one on file.
    signerEmail,
    signature,
    BID_TERMS_VERSION,
  );
  if (recorded === 'failed') return json({ ok: false, error: 'accept_failed' }, 500);
  // A simultaneous request won the race and is sending everything. Report
  // what IT recorded (a second signer may have picked another frequency).
  if (recorded === 'already') {
    const now = await getQuote(env.DB, token);
    return alreadyAccepted(now?.accepted_plan ?? null, now?.accepted_at ?? null, proposal.bodies);
  }

  const when = new Date().toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'full', timeStyle: 'short' });
  const contactOnFile = [clean(property.contactName, 120), clean(property.contactTitle, 80)].filter(Boolean).join(', ');
  // Only the bodies the signed frequency prices. One priced elsewhere but blank
  // here is NOT covered, and is said so (MIRRORS notCoveredLine in
  // src/components/admin/commercialBid.ts).
  const allBodies = (Array.isArray(proposal.bodies) ? proposal.bodies : []).map(obj);
  const bodyLabel = (w: Record<string, unknown>) => clean(w.label, 80) || 'Body of water';
  const bodiesLine = allBodies
    .filter((w) => bidOptionTotal([w], option) > 0)
    .map((w) => {
      const gal = clean(w.gallons, 20);
      return gal ? `${bodyLabel(w)} (${gal} gal)` : bodyLabel(w);
    })
    .join(', ');
  const notIncluded = allBodies
    .filter((w) => !(bidOptionTotal([w], option) > 0) && BID_OPTIONS.some((o) => bidOptionTotal([w], o) > 0))
    .map(bodyLabel)
    .join(', ');
  const visitsLine = daily ? 'Daily, seven days a week' : option.name;

  /*
   * The billed customer in PoolLogic, awaited before the emails because its
   * outcome is a line in the owner's: a failure is a property nobody invoices.
   * Invoices go to the property's email on file (the manager the bid was
   * prepared for), else the signer's. The signer rides along as the second
   * contact, with their title.
   */
  const primaryEmail = EMAIL_RE.test(row.customer_email.trim()) ? row.customer_email.trim() : signerEmail;
  const poolLogicResult = env.POOLLOGIC_API_KEY
    ? await onboardInPoolLogic(env.POOLLOGIC_API_KEY, {
        name: propertyName,
        business: true,
        email: primaryEmail,
        phone: row.customer_phone?.trim() || signerPhone || null,
        address: row.customer_address,
        monthlyRate: total,
        cycle: 'Monthly',
        paymentTermsDays: termDays,
        startDate: /^\d{4}-\d{2}-\d{2}$/.test(preferredStart) ? preferredStart : undefined,
        second: { name: signature, phone: digits(signerPhone).length >= 10 ? signerPhone : '', relationship: title },
        notes: [
          `Commercial bid${row.number ? ` #${row.number}` : ''}, signed online`,
          `Visits: ${visitsLine}`,
          filterLine,
          `Days between visits: ${daily ? 'all testing ours' : exempt ? 'we log our visits, the days between are up to them' : 'we log our visits, their staff log the days between'}`,
          bodiesLine ? `Bodies of water: ${bodiesLine}` : '',
          notIncluded ? `NOT included at this frequency: ${notIncluded}` : '',
          `Signed by: ${[signature, title, signerEmail, signerPhone].filter(Boolean).join(', ')}`,
          contactOnFile ? `Property contact: ${contactOnFile}` : '',
          accessNotes ? `Access notes: ${accessNotes}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      })
    : '';

  const apiKey = env.RESEND_API_KEY;
  if (apiKey) {
    const fromEmail = env.PROPOSAL_FROM_EMAIL || 'service@suncoastpoolpros.com';
    const from = fromEmail.includes('<') ? fromEmail : `${BIZ.name} <${fromEmail}>`;
    const replyTo = env.PROPOSAL_REPLY_TO || 'service@suncoastpoolpros.com';
    const owner = env.CONTACT_TO_EMAIL;
    const escalator = clean(terms.escalatorPct, 10);

    const detail = [
      `Property: ${propertyName}${row.number ? ` (bid #${row.number})` : ''}`,
      row.customer_address ? `Service address: ${row.customer_address}` : '',
      contactOnFile || row.customer_email || row.customer_phone
        ? `Contact on file: ${[contactOnFile, row.customer_email, row.customer_phone].filter(Boolean).join(' · ')}`
        : '',
      ``,
      `Accepted: ${option.name}, ${priceLabel}`,
      notIncluded ? `Not included at this frequency: ${notIncluded}` : '',
      `Days between visits: ${betweenVisits(daily, true, exempt)}`,
      filterLine,
      `When: ${when} (ET)`,
      ip ? `IP: ${ip}` : '',
      ``,
      `SIGNED: "${signature}" (typed), ${title}`,
      `Signer: ${[signerEmail, signerPhone].filter(Boolean).join(' · ')}`,
      `Consents: authorized to sign for the property; the proposal as written (scope, exclusions and terms); privacy policy`,
      `Terms: month to month, ${onboarding.agreedTerms.noticeDays} days' notice${escalator ? `, increases capped at ${escalator}% a year` : ''}; invoiced monthly in arrears, ${paymentTerms}`,
      ``,
      preferredStart ? `Preferred start: ${startLabel(preferredStart) || preferredStart}` : '',
      accessNotes ? `Access notes: ${accessNotes}` : '',
      ``,
      `Bid dated: ${onboarding.agreedTerms.bidDate || new Date(row.created_at).toLocaleDateString('en-US')} (valid through ${new Date(`${validThrough}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'long' })})`,
      poolLogicResult,
    ]
      // Optional lines are '' when empty: collapse the gaps they leave.
      .filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== ''))
      .join('\n')
      .trim();

    if (owner) {
      await sendViaResend(apiKey, {
        from,
        to: owner,
        replyTo: signerEmail,
        subject: `ACCEPTED: ${propertyName}, ${option.name}`,
        text: `${detail}\n\nSet them up in the service app.`,
        html: `<pre style="font:14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;white-space:pre-wrap;margin:0;">${esc(detail)}</pre><p style="font:14px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">Set them up in the service app.</p>`,
        tags: [{ name: 'source', value: 'bid_accepted' }],
      }).catch((err) => console.log('[bid/accept] owner_notify_failed:', String(err).slice(0, 200)));
    }

    const start = startLabel(preferredStart);
    const service = `${option.name.toLowerCase().replace(/ service$/, '')} service`;
    const confirmation = composeConfirmationEmail({
      customerName: signature,
      addressTo: firstNameOf(signature),
      number: row.number ?? null,
      plan: option.name,
      recurring: true,
      proposal: {},
      preferredStart,
      signedAt: new Date(),
      override: {
        body: `Thanks for choosing Suncoast Pool Pros. ${propertyName} is signed up for ${service}.`,
        summary: [
          ['Property', propertyName],
          ['Service', option.name],
          ['Price', priceLabel],
          ...(notIncluded ? ([['Not included', notIncluded]] as Array<[string, string]>) : []),
          ['Days between visits', daily ? 'All testing ours' : exempt ? 'Up to you' : 'Logged by your staff'],
          ...(start ? ([['Start requested', start]] as Array<[string, string]>) : []),
          ['Signed by', `${signature}, ${title}`],
        ],
        steps: [
          'We’ll call to confirm your start date and set up the visit schedule.' +
            (start ? ` You asked to start around ${start}.` : ''),
          `You’re invoiced monthly in arrears, ${paymentTerms}.`,
        ],
      },
    });
    // The signer, and the property's own address when the bid was prepared
    // for someone else (the manager, when a board member signs).
    const onFile = row.customer_email.trim();
    const recipients = [signerEmail, ...(EMAIL_RE.test(onFile) && onFile.toLowerCase() !== signerEmail.toLowerCase() ? [onFile] : [])];
    for (const to of recipients) {
      await sendViaResend(apiKey, {
        from,
        to,
        replyTo,
        subject: confirmation.subject,
        text: confirmation.text,
        html: confirmation.html,
        tags: [{ name: 'source', value: 'bid_accepted_customer' }],
      }).catch((err) => console.log('[bid/accept] customer_notify_failed:', String(err).slice(0, 200)));
    }
  }

  return json({ ok: true, plan: option.name, total, at: when }, 200);
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
