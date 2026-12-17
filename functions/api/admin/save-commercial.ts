/**
 * POST /api/admin/save-commercial — record a commercial bid.
 *
 * Auth-gated. Saves on download, because that is the moment the bid becomes a
 * real thing you handed to somebody.
 *
 * WHY THE SAME TABLE AS RESIDENTIAL QUOTES. The question the record has to
 * answer is identical whichever kind it is — "what did we quote this property,
 * for how much, and when" — and the answer belongs in one place. A second table
 * would mean a second list, a second numbering story, and two things to check
 * before saying what is outstanding. The document kind lives inside
 * proposal_json (see docKindOf), so this needed no migration.
 *
 * THE LINK (/bid-1015-…, see functions/api/bid/[token].ts) shows the bid, and
 * since Dec 17 2026 it can be signed there (functions/api/bid/accept.ts), or
 * printed and signed on paper. A manager forwards it to the board instead of
 * an attachment. The residential approve page still refuses these rows.
 *
 * A SIGNED BID IS NEVER REWRITTEN. What the property signed is the stored bid,
 * so a re-save of a signed one is refused (409 already_accepted); the builder
 * says so, and Clear starts a new bid.
 *
 * The PDF behind that link is rebuilt from this row, so the row carries what
 * the PDF needs beyond the bid itself: the business profile as it was (the
 * licence and certification numbers live in the admin's browser, not on the
 * server) and the date printed on it.
 */
import { bidUrl, getQuote, proposalNumberOrNull, saveQuote, updateQuote } from '../_quotes';
import {
  type AdminContext,
  json,
  isAllowedOrigin,
  readBoundedText,
  requireSession,
} from './_shared';

/** No PDF and no photos ride on this — it is the bid's data, not its rendering. */
const MAX_BODY_BYTES = 512 * 1024;

type Payload = {
  /** Present on a re-save: the row to overwrite rather than duplicate. */
  token?: string | null;
  property?: { name?: string; address?: string; email?: string; phone?: string };
  bodies?: unknown;
  bid?: unknown;
  proposalNumber?: number | null;
  /** The business profile printed on the PDF (licence, certification). */
  business?: Record<string, unknown>;
  /** The date printed under the masthead, e.g. "December 13, 2026". */
  dateLabel?: string;
};

/**
 * The profile's two fields, as short strings, and nothing else. Insurance
 * limits are no longer stored (the owner took insurance off the bid, Dec 16
 * 2026), even when an older admin tab still sends them.
 */
const BUSINESS_FIELDS = ['licenseNumber', 'certificationNumber'];
const cleanBusiness = (raw: unknown): Record<string, string> => {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(BUSINESS_FIELDS.map((k) => [k, String(src[k] ?? '').trim().slice(0, 80)]));
};

export const onRequestPost = async (ctx: AdminContext): Promise<Response> => {
  const { request, env } = ctx;
  try {
    if (!isAllowedOrigin(request, env)) return json({ ok: false, error: 'forbidden' }, 403);

    const denied = await requireSession(request, env);
    if (denied) return denied;

    let payload: Payload;
    try {
      payload = JSON.parse(await readBoundedText(request, MAX_BODY_BYTES)) as Payload;
    } catch {
      return json({ ok: false, error: 'bad_request' }, 400);
    }

    const property = payload.property ?? {};
    /**
     * The property name is what makes the row findable in a list of bids, and
     * unlike a residential quote there is no address-only case to accommodate:
     * you cannot survey an association's pools without learning what it is
     * called. An unnamed row would be indistinguishable from every other.
     */
    if (!String(property.name ?? '').trim()) {
      return json({ ok: false, error: 'property_name_required' }, 400);
    }

    const record = {
      customer: {
        name: String(property.name ?? '').trim(),
        email: String(property.email ?? '').trim(),
        address: String(property.address ?? '').trim(),
        phone: String(property.phone ?? '').trim(),
      },
      // The bodies of water go where a residential quote keeps its pool: it is
      // the same question, asked of a property with more than one answer.
      pool: { bodies: payload.bodies ?? [] },
      proposal: {
        docKind: 'commercial',
        bid: payload.bid ?? {},
        bodies: payload.bodies ?? [],
        business: cleanBusiness(payload.business),
        dateLabel: String(payload.dateLabel ?? '').trim().slice(0, 40),
      },
    };

    const db = (env as { DB?: unknown }).DB;
    const existing = String(payload.token ?? '').trim();
    const number = proposalNumberOrNull(payload.proposalNumber);
    const origin = new URL(request.url).origin;

    // Re-download after fixing a typo is the normal case, so an existing row is
    // edited rather than duplicated. If it has since been deleted, fall through
    // and insert — losing the record entirely would be the worse outcome. The
    // link stays the same either way, so one already forwarded shows the fix.
    const prior = existing ? await getQuote(db, existing) : null;
    if (prior) {
      /**
       * A save without the snapshot (an admin tab still running the bundle
       * from before links existed) must not wipe it from a bid whose link is
       * already out: the board's page would lose its licence lines.
       */
      let priorProposal: Record<string, unknown> = {};
      try {
        priorProposal = JSON.parse(prior.proposal_json) as Record<string, unknown>;
      } catch {
        /* nothing to keep */
      }
      // Signed: the stored bid is the agreement. Not edited, and not copied
      // into a second row under the same number either.
      if (prior.accepted_at && priorProposal.docKind === 'commercial') {
        return json({ ok: false, error: 'already_accepted', acceptedAt: prior.accepted_at }, 409);
      }
      if (payload.business === undefined && priorProposal.business) record.proposal.business = priorProposal.business as Record<string, string>;
      if (payload.dateLabel === undefined && typeof priorProposal.dateLabel === 'string') record.proposal.dateLabel = priorProposal.dateLabel;
      // Only ever a bid: a residential quote's token must never be overwritten
      // with a bid (it falls through to a new row instead).
      if (priorProposal.docKind === 'commercial' && (await updateQuote(db, prior.id, record))) {
        // The stored number, not the request's: the row's is what the page and
        // its PDF print, so it is what the link carries.
        return json({ ok: true, token: prior.id, url: bidUrl(origin, prior.id, prior.number ?? null), updated: true }, 200);
      }
    }

    const token = await saveQuote(db, { ...record, number });
    if (!token) return json({ ok: false, error: 'storage_unavailable' }, 503);

    return json({ ok: true, token, url: bidUrl(origin, token, number), updated: false }, 200);
  } catch (err) {
    console.log('[admin/save-commercial] server_error:', String(err).slice(0, 300));
    return json({ ok: false, error: 'server_error' }, 500);
  }
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
