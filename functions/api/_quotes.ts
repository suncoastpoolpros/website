/**
 * Storage for sent quotes, so a customer can accept one from a link.
 *
 * Deliberately NOT a customer database. Live customers, routes and filter
 * tracking belong to the technicians' service app; this records what was quoted
 * and what was accepted, and the acceptance email is the handoff to that system.
 *
 * DEGRADES BY DESIGN. Every function here treats a missing D1 binding as "not
 * available" rather than an error. Until the database is bound in the Cloudflare
 * dashboard, proposals send exactly as they do today — they just don't carry an
 * approve link. Sending a customer their quote is the job; storing it is an
 * enhancement, and an enhancement must never be able to break the job.
 *
 * Setup:
 *   1. D1 database `suncoast` — DONE (id 7c157f23-9a53-46c5-b2cf-9c76284f826a)
 *   2. Binding DB → suncoast on Production — DONE
 *   3. Schema: npx wrangler d1 execute suncoast --remote --file=migrations/0001_quotes.sql
 *   4. Redeploy — bindings only take effect on the next deployment
 *
 * Only Production is bound. Preview deployments need no binding to be SAFE
 * (they degrade like anything else here); bind Preview only if you want the
 * feature there, and point it at a SEPARATE database so test acceptances can't
 * write into real quotes or email real customers.
 *
 * Local development against the real schema:
 *   npx wrangler pages dev dist --d1 DB=7c157f23-9a53-46c5-b2cf-9c76284f826a
 *
 * Note there is deliberately no wrangler.toml: this Pages project is configured
 * in the dashboard, and adding one would take over that configuration.
 */

/** Minimal shape of the D1 binding we use — avoids depending on CF types. */
export type D1Like = {
  prepare: (sql: string) => {
    bind: (...values: unknown[]) => {
      run: () => Promise<unknown>;
      first: <T = Record<string, unknown>>() => Promise<T | null>;
      all: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
    };
    all: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
  };
};

export type QuoteRow = {
  id: string;
  created_at: string;
  expires_at: string;
  customer_name: string;
  customer_email: string;
  customer_address: string | null;
  customer_phone: string | null;
  pool_json: string;
  proposal_json: string;
  accepted_at: string | null;
  accepted_plan: string | null;
  accepted_ip: string | null;
  accepted_ua: string | null;
  /** Why it was lost. Null on every quote nobody told us about — most of them. */
  declined_at?: string | null;
  declined_reason?: string | null;
  declined_note?: string | null;
  onboarding_json?: string | null;
  terms_version?: string | null;
  /** Human-readable proposal number. Null on quotes sent before numbering. */
  number?: number | null;
  /** Activity. Null / 0 until the customer opens the link — see recordQuoteOpen. */
  first_opened_at?: string | null;
  last_opened_at?: string | null;
  open_count?: number | null;
  /** The owner's own previews, kept out of open_count. See recordQuoteOpen. */
  admin_open_count?: number | null;
  admin_last_opened_at?: string | null;
};

/**
 * The service agreement version a customer is agreeing to. Mirrors LAST_UPDATED
 * in src/pages/ServiceAgreementPage.tsx — "they agreed" is worth little without
 * "to what", so the accepted record names the version.
 */
export const TERMS_VERSION = '10-27-2026';

/** How long an emailed approve link stays live. */
export const QUOTE_TTL_DAYS = 30;

/**
 * How often to visit, by the cadence stored on a quote, for whoever books the
 * route (the office email and the PoolLogic notes on signing: PoolLogic has no
 * frequency field). Mirrors CADENCES' builder labels in
 * src/components/admin/serviceCadence.ts; scripts/check-mirrors.mjs fails the
 * build if the two disagree.
 */
export const VISIT_LABELS: Readonly<Record<string, string>> = {
  weekly: 'Weekly',
  biweekly: 'Every other week',
  twice: 'Twice a week',
};

/** The visit frequency for a stored cadence, or '' when unknown (never a guess). */
export const visitsOf = (cadence: unknown): string =>
  typeof cadence === 'string' && Object.hasOwn(VISIT_LABELS, cadence) ? VISIT_LABELS[cadence] : '';

/**
 * Crockford base32, lowercase: the digits and letters minus i, l, o and u.
 * Excluding those means no 0/O or 1/l ambiguity when a link is read aloud or
 * retyped, and dropping u makes an accidental word in a customer-facing URL
 * far less likely.
 */
const TOKEN_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

/** Kept short deliberately — these links are texted, and a 75-character URL
 *  wraps onto three lines in a message. See the entropy note on newQuoteToken. */
export const TOKEN_LENGTH = 7;

/** Whether a string is one of our short tokens (vs. a legacy 43-char one). */
export const isShortToken = (s: string): boolean =>
  s.length === TOKEN_LENGTH && [...s].every((c) => TOKEN_ALPHABET.includes(c));

/**
 * The secret in a quote link.
 *
 * 7 characters of Crockford base32 — 32^7, about 34 billion. That is a
 * DELIBERATE step down from the 256-bit base64 token this replaced, traded for
 * a URL short enough to text, and it only holds up because failed lookups are
 * rate limited (see functions/api/quote/[token].ts). Without that limit, 34
 * billion is roughly 200 days of sustained guessing against one known quote —
 * with it, the same attack needs thousands of IP-years.
 *
 * So: if the rate limiting is ever removed, this MUST get longer. The two
 * decisions are load-bearing for each other and neither is safe alone.
 *
 * Note the proposal number travels in the URL beside this (/quote-1001-k7m2p9x)
 * and is NOT a secret — it's printed on the PDF. It also tells an attacker the
 * quote exists, which is exactly why the random part carries the whole lock.
 *
 * Legacy 43-character base64url tokens stay valid forever; they are simply
 * longer strings in the same column, and their links keep working.
 */
export const newQuoteToken = (): string => {
  const bytes = new Uint8Array(TOKEN_LENGTH);
  crypto.getRandomValues(bytes);
  let out = '';
  // 256 is an exact multiple of 32, so a plain modulo is unbiased here and
  // needs no rejection sampling.
  for (const b of bytes) out += TOKEN_ALPHABET[b % 32];
  return out;
};

export const isQuoteStorageAvailable = (db: unknown): db is D1Like =>
  !!db && typeof (db as D1Like).prepare === 'function';

/**
 * Reserve the next proposal number.
 *
 * Reserved rather than derived, because the number has to be ON the PDF, and
 * the PDF is rendered in the admin's browser before the quote row exists.
 * MAX(number)+1 over a table the row isn't in yet would hand the same number to
 * two overlapping sends; a single atomic increment can't.
 *
 * Returns null when storage isn't available or the counter is missing — the
 * proposal then sends exactly as it did before numbering, just without one. A
 * missing number must never block a send.
 */
/**
 * Coerce a proposal number for storage, or null.
 *
 * Number(null) and Number('') are both 0, and Number.isFinite(0) is true — so a
 * naive isFinite check stores 0 for "no number", which is neither null nor a
 * real proposal. A number is only real if it's a positive integer.
 */
export const proposalNumberOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export async function reserveProposalNumber(db: unknown): Promise<number | null> {
  if (!isQuoteStorageAvailable(db)) return null;
  try {
    const row = await db
      .prepare("UPDATE counters SET value = value + 1 WHERE name = 'proposal_number' RETURNING value")
      .bind()
      .first<{ value?: number }>();
    const n = Number(row?.value);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch (err) {
    console.log('[quotes] number_reserve_failed:', String(err).slice(0, 300));
    return null;
  }
}

/**
 * An email address as typed — or as PASTED. Copying a tapped address on a
 * phone yields "mailto:someone@example.com", which passes an @-and-a-dot check
 * and then goes nowhere: proposal #1011 was sent to one twice, leaving two dead
 * copies in the list beside the one that was signed.
 */
export const cleanEmail = (raw: unknown): string =>
  String(raw ?? '')
    .trim()
    .replace(/^mailto:/i, '')
    .replace(/\?.*$/, '')
    .trim();

/**
 * Another record under the same proposal number that has already been signed.
 *
 * Quotes saved before saveQuote reused a number's row can exist several times
 * over, each with its own live link. Signing ANY of them after one was signed
 * would send the confirmation emails and create the billed customer a second time.
 */
export async function findSignedSibling(
  db: unknown,
  row: QuoteRow,
): Promise<{ accepted_plan: string | null; accepted_at: string } | null> {
  if (!isQuoteStorageAvailable(db) || !row.number) return null;
  try {
    return (
      (await db
        .prepare(
          `SELECT accepted_plan, accepted_at FROM quotes
            WHERE number = ? AND id != ? AND accepted_at IS NOT NULL
            ORDER BY accepted_at LIMIT 1`,
        )
        .bind(row.number, row.id)
        .first<{ accepted_plan: string | null; accepted_at: string }>()) ?? null
    );
  } catch (err) {
    console.log('[quotes] sibling_read_failed:', String(err).slice(0, 300));
    return null;
  }
}

/**
 * Persist a sent quote. Returns the token, or null when storage isn't available
 * or the write failed — callers then simply omit the approve link.
 *
 * ONE PROPOSAL NUMBER, ONE RECORD. The builder keeps its reserved number until
 * a send succeeds, so a failed send and its retry arrive with the same number —
 * and each used to insert a new row with its own link, all but one of them
 * stuck on Awaiting forever (and still signable). A number that already has an
 * unsigned row now overwrites it in place: same link, fresh 30-day window. A
 * number whose row is already SIGNED still inserts, so a signed record is never
 * rewritten — findSignedSibling keeps that new row from being signed again.
 */
export async function saveQuote(
  db: unknown,
  quote: {
    customer: { name?: string; email?: string; address?: string; phone?: string };
    pool: unknown;
    proposal: unknown;
    /** The number already reserved and printed on the PDF, if any. */
    number?: number | null;
  },
): Promise<string | null> {
  if (!isQuoteStorageAvailable(db)) return null;
  const now = new Date();
  const expires = new Date(now.getTime() + QUOTE_TTL_DAYS * 24 * 60 * 60 * 1000);

  const number = proposalNumberOrNull(quote.number);
  if (number !== null) {
    try {
      const existing = await db
        .prepare(
          `SELECT id FROM quotes WHERE number = ? AND accepted_at IS NULL
            ORDER BY created_at DESC LIMIT 1`,
        )
        .bind(number)
        .first<{ id?: string }>();
      if (existing?.id && (await updateQuote(db, existing.id, quote))) {
        await db
          .prepare('UPDATE quotes SET expires_at = ? WHERE id = ?')
          .bind(expires.toISOString(), existing.id)
          .run();
        // The caller re-saves the photos under this id; clear the old set so a
        // shorter list doesn't leave the previous send's extras behind.
        await db.prepare('DELETE FROM quote_photos WHERE quote_id = ?').bind(existing.id).run().catch(() => {});
        return existing.id;
      }
    } catch (err) {
      // Falling through to an insert is the old behaviour: a duplicate row,
      // never a lost quote.
      console.log('[quotes] reuse_failed:', String(err).slice(0, 300));
    }
  }
  /**
   * Retried because the token is now 7 characters, not 43. A collision is still
   * vanishingly unlikely — but "unlikely" was ~1 in 10^70 before and is ~1 in
   * 10^8 per insert now, which is close enough to real that silently returning
   * "no link" for it would be the wrong call. A fresh token on the next attempt
   * costs nothing.
   */
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const id = newQuoteToken();
    try {
      await db
        .prepare(
          `INSERT INTO quotes
             (id, created_at, expires_at, customer_name, customer_email,
              customer_address, customer_phone, pool_json, proposal_json, number)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          now.toISOString(),
          expires.toISOString(),
          String(quote.customer?.name ?? '').trim(),
          cleanEmail(quote.customer?.email),
          String(quote.customer?.address ?? '').trim() || null,
          String(quote.customer?.phone ?? '').trim() || null,
          JSON.stringify(quote.pool ?? {}),
          JSON.stringify(quote.proposal ?? {}),
          number,
        )
        .run();
      return id;
    } catch (err) {
      const msg = String(err);
      // Only a primary-key clash is worth another go. Anything else (no table,
      // no binding, a constraint on a real column) will fail identically three
      // times, and retrying it just delays the send.
      if (!/UNIQUE|PRIMARY KEY|constraint/i.test(msg) || attempt === 2) {
        // A storage failure must not fail the send — the customer still gets the
        // proposal, just without a one-click accept.
        console.log('[quotes] save_failed:', msg.slice(0, 300));
        return null;
      }
      console.log('[quotes] token_collision, retrying');
    }
  }
  return null;
}

/**
 * Which document a stored row is.
 *
 * Kept INSIDE proposal_json rather than in a column of its own, deliberately:
 * every read path already selects proposal_json, so this needs no migration and
 * no console step, and it works the moment it deploys. A quote written before
 * commercial bids existed has no marker and is a proposal, which is what it is.
 */
export type StoredDocKind = 'proposal' | 'commercial';

export const docKindOf = (proposalJson: string | null | undefined): StoredDocKind => {
  try {
    const p = JSON.parse(proposalJson || '{}') as { docKind?: unknown };
    return p.docKind === 'commercial' ? 'commercial' : 'proposal';
  } catch {
    return 'proposal';
  }
};

/**
 * The plans a stored proposal actually OFFERS: its tiers when it was sent as
 * two plans, and none when it was sent as one price.
 *
 * pricingMode decides, not whether `tiers` is filled in. The builder keeps the
 * plan cards when the operator switches back to "One price" (so toggling to
 * compare never loses edited wording), and those cards are saved with the
 * quote. The customer page and the PDF already ignore them on a one-price
 * quote. Reading them anyway is what refused a real signature: accept checked
 * "Weekly service" against two plans the customer was never shown, and
 * answered unknown_plan.
 *
 * Every server reader of tiers goes through this. Blank names are dropped,
 * the same as the page does.
 */
export const offeredTiers = <T extends { name?: unknown }>(proposal: {
  pricingMode?: unknown;
  tiers?: T[] | null;
}): T[] =>
  proposal.pricingMode === 'tiers' && Array.isArray(proposal.tiers)
    ? proposal.tiers.filter((t) => String(t?.name ?? '').trim() !== '')
    : [];

/**
 * The up-front total on a yearly plan ("$1,815 billed once"), or null.
 *
 * Read from billingNote AND priceNote, as the quote page reads it
 * (billedOnceTotal in src/lib/quotePage.ts). Plans saved before the note was
 * split carry the total only in priceNote; reading billingNote alone sent such
 * a yearly signing to PoolLogic as a monthly plan at the effective rate.
 */
export const billedOnceOf = (tier: { billingNote?: unknown; priceNote?: unknown } | undefined): { total: number; text: string } | null => {
  if (!tier) return null;
  const m = /\$\s?([\d,]+(?:\.\d+)?) billed once/i.exec(`${String(tier.billingNote ?? '')} ${String(tier.priceNote ?? '')}`);
  if (!m) return null;
  const total = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(total) ? { total, text: m[0] } : null;
};

/**
 * MIRROR of planRowName in src/lib/quotePage.ts (functions can't import from
 * src/; scripts/check-mirrors.mjs compares the two). The customer-facing name
 * of a plan: the presets read "Pay monthly" / "Pay yearly" wherever the
 * customer sees them; anything the operator named stays as named.
 */
export const planRowName = (name: string, annual: boolean): string => {
  const n = name.trim();
  if (/^pay monthly$/i.test(n)) return 'Pay monthly';
  if (/^pay (annually|yearly)$/i.test(n) || (annual && /annual/i.test(n) && n.split(/\s+/).length <= 2))
    return 'Pay yearly';
  return n;
};

/** "Your yearly plan is confirmed", not "Your Pay yearly plan". MIRROR of planSentenceName. */
export const planSentenceName = (shown: string): string => /^Pay (monthly|yearly)$/.exec(shown)?.[1] ?? shown;

/**
 * MIRROR of firstMonthOfferOf in src/lib/quotePage.ts (check-mirrors compares
 * them): the door hanger's first-month offer on a stored proposal, or null.
 * Recurring work only, a whole percentage from 1 to 100.
 */
export const firstMonthOfferOf = (proposal: {
  firstMonthOffer?: unknown;
  jobKind?: unknown;
}): { percentOff: number; code: string } | null => {
  if (proposal.jobKind === 'recovery' || proposal.jobKind === 'repair') return null;
  const o = proposal.firstMonthOffer as { percentOff?: unknown; code?: unknown } | null | undefined;
  if (!o || typeof o !== 'object') return null;
  const pct = Number(o.percentOff);
  if (!Number.isInteger(pct) || pct < 1 || pct > 100) return null;
  return { percentOff: pct, code: String(o.code ?? '').trim() };
};

/** MIRROR of firstMonthOfferName in src/lib/quotePage.ts: "50% off the first month", or "First month free" at 100%. */
export const firstMonthOfferName = (offer: { percentOff: number }): string =>
  offer.percentOff >= 100 ? 'First month free' : `${offer.percentOff}% off the first month`;

/**
 * MIRROR of firstMonthPrice in src/lib/quotePage.ts: the first month's price
 * on a plan billed monthly, to the cent, or null (no offer, a yearly plan, or
 * a price that is not one monthly amount). Reads the price the way the page's
 * parseDisplayPrice does: one amount, "/mo"-type unit or none.
 */
export const firstMonthPrice = (
  offer: { percentOff: number } | null,
  price: string | undefined,
  billedOnce: boolean,
): number | null => {
  if (!offer || billedOnce) return null;
  const m = /^\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:(?:\/|per\s+|a\s+)\s*([a-z]+))?\.?$/i.exec(String(price ?? '').trim());
  if (!m) return null;
  const value = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(value)) return null;
  if (m[2] && !/^(mo|mth|month|monthly)$/i.test(m[2])) return null;
  return Math.round(value * (100 - offer.percentOff)) / 100;
};

/**
 * Overwrite an existing quote in place.
 *
 * Exists because a commercial bid is downloaded more than once — you spot a
 * typo, you fix a price, you send the corrected copy. Inserting each time would
 * leave the list full of near-identical rows with different tokens, and no way
 * to tell which one the board actually holds.
 *
 * Deliberately does NOT touch created_at, the proposal number, the open
 * counters or the acceptance columns. Re-saving a bid is an edit to what we
 * quoted, not a new quote and not a reason to lose the record of who looked at
 * it. Returns false when the row is gone, so the caller can insert instead.
 */
export async function updateQuote(
  db: unknown,
  id: string,
  quote: {
    customer?: { name?: string; email?: string; address?: string; phone?: string };
    pool?: unknown;
    proposal?: unknown;
  },
): Promise<boolean> {
  if (!isQuoteStorageAvailable(db)) return false;
  try {
    const res = await db
      .prepare(
        `UPDATE quotes
            SET customer_name = ?, customer_email = ?, customer_address = ?,
                customer_phone = ?, pool_json = ?, proposal_json = ?
          WHERE id = ?`,
      )
      .bind(
        String(quote.customer?.name ?? '').trim(),
        cleanEmail(quote.customer?.email),
        String(quote.customer?.address ?? '').trim() || null,
        String(quote.customer?.phone ?? '').trim() || null,
        JSON.stringify(quote.pool ?? {}),
        JSON.stringify(quote.proposal ?? {}),
        id,
      )
      .run();
    // D1 reports rows_written; a miss means the row was deleted underneath us.
    const changed = (res as { meta?: { changes?: number } })?.meta?.changes;
    return changed === undefined ? true : changed > 0;
  } catch (err) {
    console.log('[quotes] update_failed:', String(err).slice(0, 300));
    return false;
  }
}

/**
 * The fixed set of decline reasons.
 *
 * A TAPPED ANSWER, not a typed one. Almost nobody writes a paragraph explaining
 * why they went elsewhere; a great many will tap one of six words on their way
 * out. A fixed set is also the only version of this that can be counted across
 * quotes — "four of the last ten said price" is an instruction, where ten
 * paragraphs are an afternoon's reading.
 *
 * Chosen so that each one implies a DIFFERENT action, and two of them are
 * recoverable: 'timing' is a callback in six weeks, 'price' is a conversation
 * about a lower frequency. 'other' exists so nobody is forced to misreport
 * themselves into a category that does not fit — a wrong reason is worse than
 * no reason, because it is counted.
 *
 * Mirrored in src/components/admin/declineReasons.ts, which owns the labels the
 * customer reads. Only the KEYS have to agree; scripts/check-mirrors.mjs
 * enforces it.
 */
export const DECLINE_REASONS = [
  // The current list, as the customer sees it (Dec 2026).
  'lower_price',
  'too_expensive',
  'other_company',
  'diy',
  'different_service',
  'not_ready',
  'other',
  // The earlier list. Still accepted (a page open since before the change
  // may send one) and still read, because stored declines keep their key.
  'price',
  'competitor',
  'timing',
  'scope',
  'no_longer_needed',
] as const;

export type DeclineReason = (typeof DECLINE_REASONS)[number];

export const isDeclineReason = (v: unknown): v is DeclineReason =>
  typeof v === 'string' && (DECLINE_REASONS as readonly string[]).includes(v);

/**
 * Record why a quote was lost.
 *
 * NOT DESTRUCTIVE, on purpose. Nothing is deleted, the link keeps working, and
 * the quote can still be accepted afterwards — people change their minds, and a
 * customer who declined on price in March and calls back in June should not
 * find a dead link. Declining twice simply overwrites the reason, since the
 * later answer is the truer one.
 *
 * Returns false rather than throwing: losing the reason is a shame, but it must
 * never turn into an error page for a customer who was doing us a favour by
 * telling us.
 */
export async function recordDecline(
  db: unknown,
  id: string,
  /** Optional: declining needs no reason. */
  reason: DeclineReason | null,
  note: string,
): Promise<boolean> {
  if (!isQuoteStorageAvailable(db)) return false;
  try {
    await db
      .prepare(
        `UPDATE quotes
            SET declined_at = ?, declined_reason = ?, declined_note = ?
          WHERE id = ?`,
      )
      .bind(new Date().toISOString(), reason, note.slice(0, 2000) || null, id)
      .run();
    return true;
  } catch (err) {
    console.log('[quotes] decline_failed:', String(err).slice(0, 300));
    return false;
  }
}

/**
 * Questions a customer sends from the quote page (migrations/0010).
 *
 * Best-effort like everything else here: the question is EMAILED to the owner
 * whatever happens, so a missing table (the migration not yet applied) or a
 * write that fails costs the record, never the question.
 */
export type QuoteQuestion = { askedAt: string; question: string; replyTo: string | null };

export const QUESTION_LIMIT_PER_HOUR = 5;

/** Questions sent on this quote in the last hour; 0 when there is no table yet. */
export async function recentQuestionCount(db: unknown, quoteId: string): Promise<number> {
  if (!isQuoteStorageAvailable(db)) return 0;
  try {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const row = await db
      .prepare('SELECT COUNT(*) AS n FROM quote_questions WHERE quote_id = ? AND asked_at > ?')
      .bind(quoteId, since)
      .first<{ n?: number }>();
    return Number(row?.n ?? 0);
  } catch {
    return 0;
  }
}

export async function recordQuestion(
  db: unknown,
  quoteId: string,
  question: string,
  replyTo: string,
  ip: string,
): Promise<boolean> {
  if (!isQuoteStorageAvailable(db)) return false;
  try {
    await db
      .prepare('INSERT INTO quote_questions (quote_id, asked_at, question, reply_to, ip) VALUES (?, ?, ?, ?, ?)')
      .bind(quoteId, new Date().toISOString(), question.slice(0, 2000), replyTo.slice(0, 200) || null, ip.slice(0, 60) || null)
      .run();
    return true;
  } catch (err) {
    console.log('[quotes] question_record_failed:', String(err).slice(0, 300));
    return false;
  }
}

/** Every question on a quote, oldest first; [] when there is no table yet. */
export async function listQuestions(db: unknown, quoteId: string): Promise<QuoteQuestion[]> {
  if (!isQuoteStorageAvailable(db)) return [];
  try {
    const res = await db
      .prepare('SELECT asked_at, question, reply_to FROM quote_questions WHERE quote_id = ? ORDER BY asked_at')
      .bind(quoteId)
      .all<{ asked_at: string; question: string; reply_to: string | null }>();
    return (res.results ?? []).map((r) => ({ askedAt: r.asked_at, question: r.question, replyTo: r.reply_to }));
  } catch {
    return [];
  }
}

/**
 * Photos attached to a proposal.
 *
 * Written alongside the quote and read only when the customer presses
 * "Download full proposal" — never on page load. See migrations/0005 for why
 * they are not folded into proposal_json.
 *
 * Best-effort by the same rule as everything else here: a photo that fails to
 * store must not fail the send. The customer's emailed PDF already has them;
 * losing the archival copy costs a re-download some pictures, not the sale.
 */
export async function saveQuotePhotos(
  db: unknown,
  quoteId: string,
  photos: string[],
): Promise<void> {
  if (!isQuoteStorageAvailable(db) || !quoteId || photos.length === 0) return;
  try {
    for (let i = 0; i < photos.length; i += 1) {
      const src = photos[i];
      // Only ever our own downscaled JPEG data URLs. Anything else is either a
      // remote reference we should not be fetching or something malformed, and
      // storing it would put unvalidated content in front of a customer later.
      if (typeof src !== 'string' || !src.startsWith('data:image/')) continue;
      await db
        .prepare('INSERT OR REPLACE INTO quote_photos (quote_id, idx, data_url) VALUES (?, ?, ?)')
        .bind(quoteId, i, src)
        .run();
    }
  } catch (err) {
    console.log('[quotes] photo_save_failed:', String(err).slice(0, 300));
  }
}

/**
 * One photo, by position. Fetched one at a time rather than as an array: eight
 * of them is 2–3 MB, and a single response that large risks D1's result limit
 * and stalls on a phone. One request per photo keeps each one small and lets
 * the download show progress.
 */
export async function getQuotePhoto(
  db: unknown,
  quoteId: string,
  idx: number,
): Promise<string | null> {
  if (!isQuoteStorageAvailable(db) || !quoteId || !Number.isInteger(idx) || idx < 0) return null;
  try {
    const row = await db
      .prepare('SELECT data_url FROM quote_photos WHERE quote_id = ? AND idx = ?')
      .bind(quoteId, idx)
      .first<{ data_url?: string }>();
    return row?.data_url ?? null;
  } catch (err) {
    console.log('[quotes] photo_read_failed:', String(err).slice(0, 300));
    return null;
  }
}

export async function getQuote(db: unknown, id: string): Promise<QuoteRow | null> {
  if (!isQuoteStorageAvailable(db) || !id) return null;
  try {
    const sql = 'SELECT * FROM quotes WHERE id = ?';
    const hit = await db.prepare(sql).bind(id).first<QuoteRow>();
    if (hit) return hit;
    // Short tokens are generated lowercase, so a link that came back capitalised
    // — read over the phone, or mangled by a keyboard that autocapitalises —
    // should still resolve. Only retried for SHORT tokens: legacy 43-character
    // base64url tokens are genuinely case-sensitive, and lowercasing one would
    // turn a valid link into a miss.
    const lower = id.toLowerCase();
    if (lower !== id && isShortToken(lower)) {
      return await db.prepare(sql).bind(lower).first<QuoteRow>();
    }
    return null;
  } catch (err) {
    console.log('[quotes] read_failed:', String(err).slice(0, 300));
    return null;
  }
}

/**
 * Delete a quote outright.
 *
 * A hard DELETE, not a soft-delete flag. This table is a record of what was
 * quoted, not an audit log — the acceptance email is the permanent copy of any
 * decision, and a `deleted_at` column would mean every read path had to
 * remember to filter on it. One place to forget is one place to leak a deleted
 * quote back into the list.
 *
 * The caller is expected to have already read the row, so it can tell a real
 * 404 from a delete that silently matched nothing.
 */
export async function deleteQuote(db: unknown, id: string): Promise<boolean> {
  if (!isQuoteStorageAvailable(db) || !id) return false;
  try {
    // Photos first, and explicitly. The schema declares ON DELETE CASCADE, but
    // that only fires when `PRAGMA foreign_keys = ON` for the connection, which
    // is not something to assume per-request in D1. Deleting the parent and
    // trusting the cascade would silently leave photographs of a customer's
    // property in the database after the record they belong to is gone.
    await db.prepare('DELETE FROM quote_photos WHERE quote_id = ?').bind(id).run();
    await db.prepare('DELETE FROM quotes WHERE id = ?').bind(id).run();
    return true;
  } catch (err) {
    console.log('[quotes] delete_failed:', String(err).slice(0, 300));
    return false;
  }
}

/**
 * Failed-lookup throttle.
 *
 * The other half of the short-token decision. A 7-character token is ~34 billion
 * combinations, which is only safe because guesses are limited — see the note on
 * newQuoteToken. Remove this and the token must get longer.
 *
 * Deliberately counts FAILURES ONLY. A successful lookup is a customer opening
 * their own link; it writes nothing and the normal path stays a single read.
 * A row is written only when someone asks for a token that does not exist.
 *
 * DEGRADES OPEN, like everything else here: if the table is missing or the write
 * fails, the lookup proceeds. A throttle that 500s the page would turn a
 * database hiccup into "no customer can accept their quote", which is a worse
 * outcome than the thing it prevents. The token is still 34 billion wide.
 */
/**
 * Scopes keep separate budgets in one table.
 *
 * 'quote' — guessing quote tokens. 'login' — guessing the admin PIN, which is
 * far more valuable and far smaller (a 6-digit PIN is a million combinations),
 * so it gets a much tighter limit.
 *
 * They MUST NOT share a counter: a flood of quote-token guesses would otherwise
 * lock the owner out of their own admin, turning a nuisance into a denial of
 * service against the person running the business.
 */
export type ThrottleScope = 'quote' | 'login';

const THROTTLE: Record<ThrottleScope, { max: number; windowMs: number }> = {
  quote: { max: 30, windowMs: 10 * 60 * 1000 },
  // Ten wrong PINs in fifteen minutes is already far more than someone
  // mistyping their own. A million combinations at this rate is ~2,800 years.
  login: { max: 10, windowMs: 15 * 60 * 1000 },
};

const key = (scope: ThrottleScope, ip: string): string => `${scope}:${ip.slice(0, 60)}`;

/** True when this IP has burned through its failed attempts and should wait. */
export async function isThrottled(
  db: unknown,
  ip: string,
  scope: ThrottleScope = 'quote',
): Promise<boolean> {
  if (!isQuoteStorageAvailable(db) || !ip) return false;
  try {
    const limit = THROTTLE[scope];
    const row = await db
      .prepare('SELECT count, window_start FROM lookup_failures WHERE ip = ?')
      .bind(key(scope, ip))
      .first<{ count?: number; window_start?: string }>();
    if (!row) return false;
    const started = new Date(String(row.window_start)).getTime();
    // An unparseable or expired window is not a block: recordLookupFailure will
    // start a fresh one on the next miss.
    if (!Number.isFinite(started) || Date.now() - started > limit.windowMs) return false;
    return Number(row.count) >= limit.max;
  } catch (err) {
    console.log('[quotes] throttle_read_failed:', String(err).slice(0, 300));
    return false;
  }
}

/** Count one failed attempt against this IP, starting a new window when due. */
export async function recordLookupFailure(
  db: unknown,
  ip: string,
  scope: ThrottleScope = 'quote',
): Promise<void> {
  if (!isQuoteStorageAvailable(db) || !ip) return;
  const cutoff = new Date(Date.now() - THROTTLE[scope].windowMs).toISOString();
  try {
    // One statement, so two simultaneous misses can't each read 5 and write 6.
    // ON CONFLICT resets the window when the stored one has expired and
    // increments when it hasn't — the CASE is what makes it a fixed window
    // rather than a counter that only ever grows.
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO lookup_failures (ip, count, window_start)
         VALUES (?, 1, ?)
         ON CONFLICT(ip) DO UPDATE SET
           count = CASE WHEN lookup_failures.window_start < ? THEN 1 ELSE lookup_failures.count + 1 END,
           window_start = CASE WHEN lookup_failures.window_start < ? THEN ? ELSE lookup_failures.window_start END`,
      )
      .bind(key(scope, ip), now, cutoff, cutoff, now)
      .run();
    // Sweep expired windows. Without this the table only ever grows: an IP that
    // fails once is remembered forever, and a burst of guesses from a botnet
    // leaves a row per address for good. Run here rather than on a schedule
    // because this is the only code that writes the table — if nothing is
    // failing there is nothing to clean up. Uses idx_lookup_failures_window,
    // which migration 0004 creates for exactly this scan.
    // Swept with the LONGEST window of any scope, not this call's cutoff — the
    // login window is longer than the quote one, so sweeping on a quote miss
    // with the quote cutoff would delete live login counters and hand an
    // attacker a fresh budget by simply making a quote request.
    const longest = Math.max(...Object.values(THROTTLE).map((t) => t.windowMs));
    await db
      // 'lead:' rows are _leads.ts's counters, whose windows run to 30 days;
      // sweeping them on this minutes-long cutoff would reset the text limits.
      .prepare("DELETE FROM lookup_failures WHERE window_start < ? AND ip NOT LIKE 'lead:%'")
      .bind(new Date(Date.now() - longest).toISOString())
      .run();
  } catch (err) {
    console.log('[quotes] throttle_write_failed:', String(err).slice(0, 300));
  }
}

/**
 * Repeat hits inside this window are ONE visit.
 *
 * Without it, "opened 4 times" could be one person reloading, or coming back
 * from the PDF, or a flaky connection retrying — and the number that is supposed
 * to mean renewed interest would mean nothing at all. Thirty minutes is longer
 * than any single sitting with a quote and shorter than a considered return.
 */
const OPEN_DEDUPE_MS = 30 * 60 * 1000;

/**
 * Record that the customer looked at their quote.
 *
 * Called from the public GET, which the approve page hits exactly once per
 * load. Deliberately NOT hooked to the page itself: link preview bots fetch the
 * HTML to build their card and never run the JavaScript, so hooking the API
 * excludes them for free — otherwise every texted quote would show an open
 * seconds after it was sent.
 *
 * Best-effort, and never on the response path. A customer's quote must load
 * whether or not we manage to note that they loaded it.
 */
export async function recordQuoteOpen(db: unknown, id: string, isAdmin = false): Promise<void> {
  if (!isQuoteStorageAvailable(db) || !id) return;
  const now = new Date();
  const cutoff = new Date(now.getTime() - OPEN_DEDUPE_MS).toISOString();
  try {
    /**
     * The owner's own previews are counted, just SEPARATELY.
     *
     * They must not touch open_count — checking your own link is not customer
     * interest — but silently recording nothing was worse: opening your own
     * quote and seeing "Not opened yet" is indistinguishable from the feature
     * being broken, and testing it on yourself is the first thing anyone does.
     * Same dedupe window, so a preview and a refresh are one look.
     */
    if (isAdmin) {
      // Deliberately does NOT touch last_opened_at: that is the CUSTOMER's
      // freshness signal, and letting a preview advance it would make a quote
      // they read on Monday claim "last opened just now" because you glanced
      // at it — the exact thing this feature exists to get right.
      await db
        .prepare(
          `UPDATE quotes
              SET admin_open_count = admin_open_count
                    + CASE WHEN admin_last_opened_at IS NULL OR admin_last_opened_at < ?
                           THEN 1 ELSE 0 END,
                  admin_last_opened_at = ?
            WHERE id = ?`,
        )
        .bind(cutoff, now.toISOString(), id)
        .run();
      return;
    }
    // One statement, so two tabs opened together can't both read 2 and write 3.
    // COALESCE on first_opened_at makes it write-once; the count only advances
    // when the previous open is outside the dedupe window (or there wasn't one).
    await db
      .prepare(
        `UPDATE quotes
            SET first_opened_at = COALESCE(first_opened_at, ?),
                last_opened_at = ?,
                open_count = open_count
                  + CASE WHEN last_opened_at IS NULL OR last_opened_at < ? THEN 1 ELSE 0 END
          WHERE id = ?`,
      )
      .bind(now.toISOString(), now.toISOString(), cutoff, id)
      .run();
  } catch (err) {
    console.log('[quotes] open_record_failed:', String(err).slice(0, 300));
  }
}

/**
 * Whether the PRICE has passed its validity window. NOT whether the link works.
 *
 * These were one clock and are now two, deliberately. A link that dies is a bad
 * experience for no gain — a customer who saved it, or forwarded it to a
 * partner, hits a wall instead of the proposal they were sent. Stale PRICING is
 * the real risk, and it is a different problem with a different answer: show
 * them everything, and ask them to call before it is accepted at a figure that
 * may no longer hold.
 *
 * The column is still expires_at, so no migration was needed; what changed is
 * what it governs.
 */
export const isPricingStale = (row: QuoteRow): boolean =>
  new Date(row.expires_at).getTime() < Date.now();

/**
 * Record an acceptance. Returns false when the quote is already accepted, so a
 * second click can't overwrite the first — the original timestamp and plan are
 * the evidence.
 */
export async function acceptQuote(
  db: unknown,
  id: string,
  plan: string,
  ip: string,
  ua: string,
  onboarding: unknown = null,
  /**
   * An address supplied at signing, for a quote that was texted rather than
   * emailed and so has none on record. Only ever FILLS a blank — never
   * overwrites the address a proposal was actually sent to, which is part of
   * what the record says happened.
   */
  customerEmail = '',
  /**
   * The typed signature, used to FILL A BLANK NAME.
   *
   * A quote can now be saved with no name — a texted lead is quoted from the
   * address — and the moment they accept, they type their name as the
   * signature. That is the first time we actually learn it, so the record stops
   * being nameless exactly when it matters: at handoff to the route.
   *
   * Only ever fills a blank, never overwrites the name a proposal was addressed
   * to, on the same rule as customerEmail below.
   */
  signature = '',
  /**
   * What they agreed to. A residential quote is signed against the Service
   * Agreement (TERMS_VERSION); a commercial bid against the bid itself, whose
   * terms are written into it (see functions/api/bid/accept.ts).
   */
  termsVersion: string = TERMS_VERSION,
): Promise<'accepted' | 'already' | 'failed'> {
  if (!isQuoteStorageAvailable(db)) return 'failed';
  try {
    // Plan, consents and evidence land in ONE write. Acceptance is a single
    // fact; recording half of it would leave a row claiming agreement without
    // the terms version that says agreement to what.
    const res = await db
      .prepare(
        `UPDATE quotes
            SET accepted_at = ?, accepted_plan = ?, accepted_ip = ?, accepted_ua = ?,
                onboarding_json = ?, terms_version = ?,
                customer_email = COALESCE(NULLIF(customer_email, ''), ?),
                customer_name = COALESCE(NULLIF(customer_name, ''), ?),
                -- Accepting clears a decline (the reason and note stay as history).
                declined_at = NULL
          WHERE id = ? AND accepted_at IS NULL`,
      )
      .bind(
        new Date().toISOString(),
        plan.slice(0, 80),
        ip.slice(0, 60),
        ua.slice(0, 300),
        onboarding ? JSON.stringify(onboarding).slice(0, 8000) : null,
        termsVersion.slice(0, 60),
        // NULLIF/COALESCE rather than a conditional query: the column only takes
        // this value when it's currently blank, enforced by SQLite rather than
        // by remembering to check first.
        //
        // '' and NOT null when there's nothing to write. customer_email is NOT
        // NULL, so COALESCE(NULLIF('',''), NULL) resolves to NULL and the whole
        // UPDATE fails the constraint — which would reject a SIGNED ACCEPTANCE
        // because a contact field was missing. Exactly what this endpoint is
        // written to never do.
        customerEmail.trim().slice(0, 160),
        // '' and not null, for the same NOT NULL reason as the email above.
        signature.trim().slice(0, 120),
        id,
      )
      .run();
    /*
     * ZERO ROWS CHANGED MEANS ANOTHER REQUEST GOT THERE FIRST. The caller's
     * accepted_at check happens on a read before this write, so two requests
     * landing together (two tabs, a retried POST) both pass it — and only the
     * `accepted_at IS NULL` here decides which one actually accepted. The loser
     * must not send the emails or create the billed customer a second time.
     */
    const changed = (res as { meta?: { changes?: number } })?.meta?.changes;
    return changed === 0 ? 'already' : 'accepted';
  } catch (err) {
    console.log('[quotes] accept_failed:', String(err).slice(0, 300));
    return 'failed';
  }
}

/**
 * Recent quotes for the admin list, newest first.
 *
 * Returns null — not an empty array — when storage isn't available, so the UI
 * can say "storage isn't set up" instead of the much more alarming "you have no
 * quotes". Those are different facts and they deserve different screens.
 *
 * Capped rather than paginated: this is a solo operator's quote list, and a few
 * hundred rows is years of work. Revisit if that ever stops being true.
 */
export async function listQuotes(db: unknown, limit = 200): Promise<QuoteRow[] | null> {
  if (!isQuoteStorageAvailable(db)) return null;
  try {
    const cap = Math.max(1, Math.min(limit, 500));
    const cols = `id, number, created_at, expires_at, customer_name, customer_email,
                  customer_address, customer_phone, proposal_json,
                  accepted_at, accepted_plan,
                  first_opened_at, last_opened_at, open_count, admin_open_count`;
    /**
     * The decline columns are selected SEPARATELY, with a fallback.
     *
     * Migrations here are applied by hand in the D1 console, out of band from
     * the deploy, so the code and the schema are routinely out of step in one
     * direction or the other for a few minutes. Naming a column that does not
     * exist yet fails the whole query — and this query IS the Sent Quotes
     * screen, so a deploy that landed before the migration would black out the
     * one page that shows what is outstanding.
     *
     * Trying the richer query first and falling back means the order stops
     * mattering: before the migration the list works without decline reasons,
     * after it they simply appear. No coordination, nothing to remember.
     */
    try {
      const res = await db
        .prepare(
          `SELECT ${cols}, declined_at, declined_reason, declined_note
             FROM quotes ORDER BY created_at DESC LIMIT ${cap}`,
        )
        .all<QuoteRow>();
      return res.results ?? [];
    } catch {
      const res = await db
        .prepare(`SELECT ${cols} FROM quotes ORDER BY created_at DESC LIMIT ${cap}`)
        .all<QuoteRow>();
      return res.results ?? [];
    }
  } catch (err) {
    console.log('[quotes] list_failed:', String(err).slice(0, 300));
    return null;
  }
}

/**
 * The two shapes a quote link comes in.
 *
 *   /quote-1001-k7m2p9x    texted  — opens with the full breakdown, then pricing
 *   /approve-1001-k7m2p9x  emailed — opens straight on the plans
 *
 * SAME SECRET behind both. The leading word is a routing instruction, not a
 * credential, so there is no second token to store and nothing to keep in sync.
 * They differ by a WORD rather than by length or a marker character on purpose:
 * two URLs that differ by one character look identical at a glance, and pasting
 * the wrong one fails silently — the customer just lands on the wrong screen and
 * nobody ever finds out.
 *
 * The proposal number is included for the sender's benefit (you can tell which
 * quote a link is without opening it) and is omitted entirely when the quote
 * has none, rather than leaving an empty `--` in the URL.
 *
 * Legacy /approve/?t=<token> links are still honoured by the page and always
 * will be: they are sitting in customers' inboxes and cannot be reissued.
 */
const quoteLink = (origin: string, word: string, token: string, number?: number | null): string => {
  const n = proposalNumberOrNull(number);
  // Short tokens only — a legacy 43-character token can contain dashes and begin
  // with digits, which would make "1000-kQ7-vZ2x…" ambiguous to the parser. See
  // the note in src/lib/quoteLinks.ts.
  const prefix = n === null || !isShortToken(token) ? '' : `${n}-`;
  return `${origin.replace(/\/$/, '')}/${word}-${prefix}${encodeURIComponent(token)}`;
};

/** The texting link: leads with the breakdown, for a lead who has read nothing. */
export const quoteUrl = (origin: string, token: string, number?: number | null): string =>
  quoteLink(origin, 'quote', token, number);

/** The link that goes in the email, alongside the PDF that explains it. */
export const approveUrl = (origin: string, token: string, number?: number | null): string =>
  quoteLink(origin, 'approve', token, number);

/** A commercial bid's view-only link, for a manager to forward to the board. */
export const bidUrl = (origin: string, token: string, number?: number | null): string =>
  quoteLink(origin, 'bid', token, number);
