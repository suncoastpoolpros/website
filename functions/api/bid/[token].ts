/**
 * GET /api/bid/:token — a commercial bid, for its view-only link (/bid-1015-…).
 *
 * PUBLIC, like /api/quote/:token: a manager forwards the link to the board,
 * and nobody on it has a login, so the token is the credential (7 characters,
 * guessing limited by the same throttle). Everything returned is in the PDF
 * the property was given, and the bid's private email note never is.
 *
 * COMMERCIAL ROWS ONLY. A residential quote is a different document with a
 * signature on it; its token gets the same 404 here as an unknown one, and
 * /api/quote/:token refuses bids in turn, so neither page can show the other.
 *
 * Accepting happens at POST /api/bid/accept (since Dec 17 2026), or on paper
 * with the PDF the page still offers. This says whether it has been accepted,
 * and until when it can be: the bid's own "valid for N days".
 */
import { getQuote, isThrottled, recordLookupFailure, recordQuoteOpen } from '../_quotes';
import { bidValidThrough, bidVersion, isBidExpired } from '../_bids';
import { hasAdminSession } from '../admin/_shared';

type Ctx = {
  request: Request;
  env: { DB?: unknown; ADMIN_SESSION_SECRET?: string };
  params: { token?: string | string[] };
  /** Pages keeps the worker alive for this after the response is sent. */
  waitUntil?: (p: Promise<unknown>) => void;
};

const json = (body: unknown, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const onRequestGet = async (ctx: Ctx): Promise<Response> => {
  const raw = ctx.params?.token;
  const token = (Array.isArray(raw) ? raw[0] : raw) ?? '';
  if (!token) return json({ ok: false, error: 'not_found' }, 404);

  // Only misses count, and the whole thing degrades open (see isThrottled).
  const ip = ctx.request.headers.get('cf-connecting-ip') ?? '';
  if (await isThrottled(ctx.env.DB, ip)) return json({ ok: false, error: 'not_found' }, 429);

  const row = await getQuote(ctx.env.DB, token);
  // Parsed once: docKind and everything returned come from the same object.
  let proposal: Record<string, unknown> | null = null;
  try {
    proposal = row ? (JSON.parse(row.proposal_json) as Record<string, unknown>) : null;
  } catch {
    proposal = null;
  }
  // A residential quote is a miss here, exactly like an unknown token.
  if (!row || !proposal || proposal.docKind !== 'commercial') {
    ctx.waitUntil?.(recordLookupFailure(ctx.env.DB, ip));
    return json({ ok: false, error: 'not_found' }, 404);
  }
  /**
   * A bid saved before links existed has no business snapshot (the insurance,
   * licence and certification lines live in the admin's browser) and no
   * printed date, so a page and PDF rebuilt from it would differ from the
   * copy the property was sent. Sent Quotes offers no link for these; one
   * reached anyway gets the same not-found, not a different document.
   */
  if (!proposal.business || typeof proposal.business !== 'object') {
    return json({ ok: false, error: 'not_found' }, 404);
  }

  // The same open record as a quote (first and last opened, how often), and
  // the owner's own previews kept out of it. Entirely off the response path,
  // the session check included: the board's page loads first.
  const db = ctx.env.DB;
  ctx.waitUntil?.(
    hasAdminSession(ctx.request, ctx.env)
      .catch(() => false)
      .then((isOwner) => recordQuoteOpen(db, row.id, isOwner)),
  );

  const validThrough = bidValidThrough(proposal, row.created_at);
  const bid = { ...((proposal.bid as Record<string, unknown>) ?? {}) };
  const property = bid.property ?? {};
  delete bid.property;
  // Written for the covering email, never for the document.
  delete bid.emailNote;

  return json(
    {
      ok: true,
      bid: {
        number: row.number ?? null,
        createdAt: row.created_at,
        // The date printed on the PDF the property was sent, so the copy
        // downloaded here says the same. Older rows have none: the page then
        // dates it from createdAt.
        dateLabel: typeof proposal.dateLabel === 'string' ? proposal.dateLabel : '',
        property,
        bodies: Array.isArray(proposal.bodies) ? proposal.bodies : [],
        bid,
        // Insurance limits, licence and certification as they were printed.
        business: proposal.business ?? {},
        // Signed online: when, and which frequency (the record's plan name).
        // The signer's own details stay private to the office.
        acceptedAt: row.accepted_at ?? null,
        acceptedPlan: row.accepted_at ? (row.accepted_plan ?? null) : null,
        // The last day it can be signed, and whether that has passed.
        validThrough,
        expired: isBidExpired(validThrough),
        // Sent back on accept, which refuses it if the bid was re-saved since.
        version: await bidVersion(row.proposal_json),
      },
    },
    200,
  );
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
