/**
 * /admin → Quotes. Every proposal sent, and what happened to it.
 *
 * NEWEST SENT FIRST by default, grouped under month headings, with a Sort
 * control beside the search: newest sent, oldest sent, recent activity (the
 * latest of sent, opened, approved and declined), or by status (the old
 * grouping, approved first). The tabs and the search filter; the sort applies
 * to whatever is left, and the choice is remembered between visits.
 *
 * A quote the customer has never opened carries a red "Unopened" marker after
 * its sent date (awaiting and expired quotes only): that is the one to resend
 * or text.
 *
 * Reads /api/admin/quotes, behind the same PIN session as everything else here.
 */
import { useCallback, useEffect, useMemo, useState, type Key } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Link2,
  LoaderCircle,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';
import { approveUrl, bidUrl, quoteUrl } from '@/lib/quoteLinks';
import { copyText } from '@/lib/clipboard';
import { formatPrice } from '@/lib/adminApi';
import { QuoteDetail } from './QuoteDetail';
import { STATUS_META, ago, isUnopened, onDate, openSummary, statusOf, type Status } from './quoteFormat';
import { declineMeta } from './declineReasons';
import { ADMIN_BUTTON_OUTLINE, ADMIN_BUTTON_PRIMARY, ADMIN_COLUMN, ADMIN_CONTROL, ADMIN_FOCUS, CONTAINER } from './adminTheme';

type Quote = {
  id: string;
  number?: number | null;
  /** 'commercial' for a bid. Absent on every row written before bids existed. */
  docKind?: string;
  /** A bid saved with what its view-only link needs; false on bids from before links. */
  bidLinkReady?: boolean;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  acceptedPlan: string | null;
  declinedAt?: string | null;
  declinedReason?: string | null;
  declinedNote?: string | null;
  /** Activity: see openSummary. Absent on older rows, which read as unopened. */
  firstOpenedAt?: string | null;
  lastOpenedAt?: string | null;
  openCount?: number | null;
  adminOpenCount?: number | null;
  price: string;
  planNames: string[];
};

type Load =
  | { kind: 'loading' }
  | { kind: 'ready'; quotes: Quote[]; storage: boolean }
  | { kind: 'error' };

// ── Sorting ────────────────────────────────────────────────────────────────

type SortKey = 'newest' | 'oldest' | 'activity' | 'status';
const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'newest', label: 'Newest sent' },
  { key: 'oldest', label: 'Oldest sent' },
  { key: 'activity', label: 'Recent activity' },
  { key: 'status', label: 'Status' },
];
const SORT_STORAGE_KEY = 'scpp_quotes_sort';

const readSort = (): SortKey => {
  try {
    const v = window.localStorage.getItem(SORT_STORAGE_KEY);
    return SORTS.some((s) => s.key === v) ? (v as SortKey) : 'newest';
  } catch {
    return 'newest';
  }
};

const time = (iso: string | null | undefined): number => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isFinite(t) ? t : 0;
};
/** The latest thing that happened to a quote: sent, opened, approved or declined. */
const lastActivity = (q: Quote): number =>
  Math.max(time(q.createdAt), time(q.lastOpenedAt), time(q.acceptedAt), time(q.declinedAt));

// Ties (same moment) fall back to the quote number, highest first.
const byNumber = (a: Quote, b: Quote) => Number(b.number ?? 0) - Number(a.number ?? 0);
const STATUS_RANK: Record<Status, number> = { accepted: 0, awaiting: 1, declined: 2, expired: 3 };
const COMPARE: Record<SortKey, (a: Quote, b: Quote) => number> = {
  newest: (a, b) => time(b.createdAt) - time(a.createdAt) || byNumber(a, b),
  oldest: (a, b) => time(a.createdAt) - time(b.createdAt) || byNumber(b, a),
  activity: (a, b) => lastActivity(b) - lastActivity(a) || byNumber(a, b),
  status: (a, b) =>
    STATUS_RANK[statusOf(a)] - STATUS_RANK[statusOf(b)] || time(b.createdAt) - time(a.createdAt) || byNumber(a, b),
};

/** "NOVEMBER 2026", in the owner's own time zone. */
const monthOf = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();

// ── Pieces ─────────────────────────────────────────────────────────────────

const TABS: Array<[('all' | Status), string]> = [
  ['all', 'All sent'],
  ['accepted', 'Approved'],
  ['awaiting', 'Awaiting'],
  ['declined', 'Declined'],
  ['expired', 'Expired'],
];

/** Refresh: an outlined button the height of the search box beside it. */
const REFRESH_BUTTON = `${ADMIN_BUTTON_OUTLINE} h-11 shrink-0 px-3.5 text-[14px]`;

/** `onNewProposal` opens the Service Proposal builder (the admin home's button). */
export const QuotesList = ({ onNewProposal }: { onNewProposal: () => void }) => {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [copied, setCopied] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // The open quote. Kept here rather than in a route so the list's filter,
  // search, sort and scroll survive the round trip.
  const [openId, setOpenId] = useState<string | null>(null);

  // The remembered sort, read after mount (this page is prerendered empty).
  useEffect(() => setSort(readSort()), []);
  const chooseSort = (next: SortKey) => {
    setSort(next);
    try {
      window.localStorage.setItem(SORT_STORAGE_KEY, next);
    } catch {
      /* the choice just isn't remembered */
    }
  };

  const fetchQuotes = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/quotes');
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; storage?: boolean; quotes?: Quote[] };
      if (res.ok && data.ok) {
        setLoad({ kind: 'ready', quotes: data.quotes ?? [], storage: data.storage !== false });
      } else {
        setLoad({ kind: 'error' });
      }
    } catch {
      setLoad({ kind: 'error' });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const quotes = load.kind === 'ready' ? load.quotes : [];

  const counts = useMemo(() => {
    const c = { all: quotes.length, accepted: 0, declined: 0, awaiting: 0, expired: 0 };
    for (const q of quotes) c[statusOf(q)] += 1;
    return c;
  }, [quotes]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return quotes
      .filter((q) => filter === 'all' || statusOf(q) === filter)
      .filter(
        (q) =>
          !needle ||
          (q.name ?? '').toLowerCase().includes(needle) ||
          String(q.number ?? '').includes(needle) ||
          q.email.toLowerCase().includes(needle) ||
          (q.address ?? '').toLowerCase().includes(needle),
      )
      .sort(COMPARE[sort]);
  }, [quotes, filter, query, sort]);

  // Month groups for the two date sorts; one ungrouped list otherwise.
  const groups = useMemo(() => {
    if (sort !== 'newest' && sort !== 'oldest') return [{ month: '', items: visible }];
    const out: Array<{ month: string; items: Quote[] }> = [];
    for (const q of visible) {
      const month = monthOf(q.createdAt);
      const last = out[out.length - 1];
      if (last?.month === month) last.items.push(q);
      else out.push({ month, items: [q] });
    }
    return out;
  }, [visible, sort]);

  /**
   * Two links to the same quote. Both carry the same secret and open the same
   * one-page quote; the text link is the shape that reads well in a message.
   */
  const copyLink = async (id: string, number: number | null | undefined, kind: 'text' | 'approve' | 'bid') => {
    const origin = window.location.origin;
    // A commercial bid's link is its view-only page, for forwarding again
    // after the builder was cleared.
    const url = kind === 'text' ? quoteUrl(origin, id, number) : kind === 'bid' ? bidUrl(origin, id, number) : approveUrl(origin, id, number);
    const key = kind === 'approve' ? id : `${id}:${kind}`;
    if (await copyText(url)) {
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
    }
  };

  // The detail view replaces the list rather than opening over it.
  if (openId) {
    return (
      <QuoteDetail
        id={openId}
        onBack={() => {
          setOpenId(null);
          // A customer could have accepted while it was open: cheap to re-check.
          fetchQuotes(true);
        }}
      />
    );
  }

  const refreshIcon = <RefreshCw className={`h-4 w-4 shrink-0 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />;

  return (
    <div className={`${ADMIN_COLUMN} pb-16 pt-6 sm:pt-10`}>
      {/* Title and New proposal, laid out as on the admin home: from 640px the
          button sits to the right of the title and its line; on a phone it runs
          full width under them. */}
      <div className="mb-6 sm:mb-8 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#0a1628]">Quotes</h1>
        <p className="mt-1 text-[14px] text-[#5b6676]">Everything sent, and what came back.</p>
        <button
          type="button"
          onClick={onNewProposal}
          className={`${ADMIN_BUTTON_PRIMARY} mt-[14px] h-12 w-full text-[16px] sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:h-11 sm:w-auto sm:self-center sm:px-[18px] sm:text-[15px]`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={2.25} />
          New proposal
        </button>
      </div>

      {load.kind === 'loading' && (
        <div className="flex justify-center py-20">
          <LoaderCircle className="h-8 w-8 animate-spin text-[#1669AE]" aria-label="Loading quotes" />
        </div>
      )}

      {load.kind === 'error' && (
        <div role="alert" className="rounded-[12px] border border-[#f0c8c8] bg-[#fdf1f0] p-6 text-center text-[14px] text-[#0a1628]">
          <AlertCircle className="mx-auto mb-3 h-7 w-7 text-[#d64545]" aria-hidden="true" />
          Couldn&apos;t load your quotes. Check the connection and try again.
          <div className="mt-4">
            <button type="button" onClick={() => fetchQuotes(true)} disabled={refreshing} className={REFRESH_BUTTON}>
              {refreshIcon} Try again
            </button>
          </div>
        </div>
      )}

      {load.kind === 'ready' && !load.storage && (
        <div className="rounded-[12px] border border-[#b9d3ea] bg-[#f4f8fc] p-6 text-[#0a1628]">
          <h2 className="text-[17px] font-bold">Quote storage isn&apos;t connected</h2>
          <p className="mt-2 text-[14px] leading-relaxed">
            Proposals still send normally; they just don&apos;t carry an accept link, and nothing is recorded here.
            Bind the D1 database <span className="font-mono">DB</span> to this Pages project and redeploy to switch it
            on.
          </p>
        </div>
      )}

      {load.kind === 'ready' && load.storage && quotes.length === 0 && (
        <div className={`${CONTAINER.default} p-10 text-center`}>
          <Mail className="mx-auto mb-4 h-8 w-8 text-[#8a95a3]" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-[#0a1628]">No quotes sent yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-[#5b6676]">
            Every proposal you send from here will appear on this page: who it went to, what you quoted, and which
            plan they chose.
          </p>
        </div>
      )}

      {load.kind === 'ready' && load.storage && quotes.length > 0 && (
        <>
          {/* Status tabs: one wide tab and a 2 x 2 grid on a phone, one row from 640px. */}
          <div className="grid grid-cols-2 gap-2 sm:flex">
            {TABS.map(([key, label]) => {
              const on = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  aria-pressed={on}
                  className={`flex items-baseline gap-2 rounded-[10px] border px-3.5 py-3 text-left transition-colors sm:flex-1 ${
                    key === 'all' ? 'col-span-2' : ''
                  } ${on ? 'border-[#1669AE] bg-[#edf5fc]' : 'border-[#e3e8ef] bg-white hover:border-[#cfd7e0]'} ${ADMIN_FOCUS}`}
                >
                  <span className="text-[20px] font-bold leading-none text-[#0a1628]">{counts[key]}</span>
                  <span className="text-[12px] uppercase tracking-[0.06em] text-[#5b6676]">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Search, then Sort and Refresh beside it. On a phone the search runs
              full width and Sort and Refresh share the row under it. */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:gap-3">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Search quotes</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a95a3]"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email or address"
                className={`${ADMIN_CONTROL} w-full pl-10 pr-3`}
              />
            </label>
            <div className="flex gap-2 sm:shrink-0 sm:gap-3">
              <label className="relative block min-w-0 flex-1 sm:w-[188px] sm:flex-none">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#5b6676]">
                  Sort
                </span>
                <select
                  value={sort}
                  onChange={(e) => chooseSort(e.target.value as SortKey)}
                  aria-label="Sort quotes"
                  className={`${ADMIN_CONTROL} w-full cursor-pointer appearance-none pl-[50px] pr-9 font-semibold`}
                >
                  {SORTS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b6676]"
                  aria-hidden="true"
                />
              </label>
              <button type="button" onClick={() => fetchQuotes(true)} disabled={refreshing} className={REFRESH_BUTTON}>
                {refreshIcon} Refresh
              </button>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className={`${CONTAINER.default} mt-4 p-8 text-center text-[14px] text-[#5b6676]`}>Nothing matches that.</p>
          ) : (
            groups.map((g, i) => (
              <section key={g.month || 'all'} aria-label={g.month ? g.month.toLowerCase() : undefined}>
                {g.month ? (
                  <h2 className={`${i === 0 ? 'mt-[14px]' : 'mt-5'} mb-3.5 sm:mb-4`}>
                    <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#3d4a5c]">{g.month}</span>
                    <span className="sr-only">, </span>
                    <span className="ml-2.5 text-[13px] font-normal normal-case tracking-normal text-[#8a95a3]">
                      {g.items.length} {g.items.length === 1 ? 'quote' : 'quotes'}
                    </span>
                  </h2>
                ) : (
                  <div className="h-4" />
                )}
                <ul className="space-y-3.5 sm:space-y-4">
                  {g.items.map((q) => (
                    <QuoteCard
                      key={q.id}
                      q={q}
                      onOpen={() => setOpenId(q.id)}
                      copied={copied}
                      onCopy={(forText) => copyLink(q.id, q.number, forText ? 'text' : 'approve')}
                      onCopyBid={() => copyLink(q.id, q.number, 'bid')}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
};

// ── One quote ──────────────────────────────────────────────────────────────

const QuoteCard = ({
  q,
  onOpen,
  copied,
  onCopy,
  onCopyBid,
}: {
  q: Quote;
  onOpen: () => void;
  copied: string | null;
  onCopy: (forText: boolean) => void;
  onCopyBid: () => void;
  key?: Key;
}) => {
  const bid = q.docKind === 'commercial';
  const status = statusOf(q);
  const meta = STATUS_META[status];
  const approved = status === 'accepted';
  const opened = openSummary(q);
  const unopened = isUnopened(q);
  const mine = Number(q.adminOpenCount ?? 0);
  return (
    <li
      className={`group relative rounded-[12px] border px-4 pb-3.5 pt-4 transition-[border-color,box-shadow] sm:pb-4 sm:pl-[22px] sm:pr-12 sm:pt-[18px] ${
        approved
          ? 'border-[#a7f3d0] bg-[#f6fefa] hover:shadow-[0_4px_14px_rgba(16,185,129,0.14)]'
          : 'border-[#e3e8ef] bg-white hover:border-[#cfd7e0] hover:shadow-[0_4px_14px_rgba(10,22,40,0.07)]'
      }`}
    >
      {/* A stretched button rather than a clickable <li>: the card holds a
          mailto, a tel and copy buttons, and nesting those inside a <button>
          is invalid HTML. This covers the card and sits UNDER them (they carry
          `relative z-10`). */}
      <button onClick={onOpen} className={`absolute inset-0 rounded-[12px] ${ADMIN_FOCUS}`}>
        <span className="sr-only">Open the quote for {q.name || 'this customer'}</span>
      </button>
      <ChevronRight
        aria-hidden="true"
        className="absolute right-4 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-[#aab4c0] transition-colors group-hover:text-[#0a1628] sm:block"
      />

      {/* Who, and on the right (at every width) status over price. */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[16.5px] font-semibold leading-snug text-[#0a1628]">
            {/* Nameless quotes are normal: a texted lead is quoted from the
                address alone, so the address stands in. */}
            {q.name?.trim() || q.address?.trim() || q.email?.trim() || 'Unnamed quote'}
            {q.number ? <span className="ml-2 text-[14.5px] font-medium text-[#5b6676]">#{q.number}</span> : null}
          </p>
          {q.email ? (
            <a
              href={`mailto:${q.email}`}
              className="relative z-10 mt-0.5 block break-all text-[14px] text-[#3d4a5c] hover:text-[#0a1628] hover:underline"
            >
              {q.email}
            </a>
          ) : (
            <span className="mt-0.5 block text-[14px] italic text-[#5b6676]">No email: sent as a link</span>
          )}
          {q.address && <p className="mt-0.5 break-words text-[13.5px] text-[#5b6676]">{q.address}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 text-[12.5px]">
          <span className="flex items-center gap-1.5">
            {/* A bid is downloaded, or shared as a view-only link the board
                opens: its opens show below, but it is never "Unopened" (it
                may have gone out as a PDF attachment we cannot see). */}
            {bid && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#e0e5eb] bg-white px-2 py-1 font-semibold text-[#5b6676]">
                <Building2 className="h-3 w-3" aria-hidden="true" />
                Bid
              </span>
            )}
            <span className={meta.className}>
              <meta.Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {meta.label}
            </span>
          </span>
          {q.price && (
            <span className="text-[16.5px] font-[650] tabular-nums text-[#0a1628]">{formatPrice(q.price)}</span>
          )}
        </div>
      </div>

      {/* Details */}
      <div
        className={`mt-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t pt-3 text-[13px] text-[#5b6676] sm:gap-x-[18px] sm:gap-y-3 ${
          approved ? 'border-[#d1fae5]' : 'border-[#eef1f5]'
        }`}
      >
        {approved ? (
          <span className="text-[#10b981]">
            Chose <span className="font-semibold">{q.acceptedPlan}</span> · {ago(q.acceptedAt!)}
          </span>
        ) : status === 'declined' ? (
          <span className="text-[#3d4a5c]">
            {declineMeta(q.declinedReason)?.adminLabel ?? 'Declined'}
            {declineMeta(q.declinedReason)?.recoverable ? ' · worth another go' : ''}
            {q.declinedAt ? ` · ${ago(q.declinedAt)}` : ''}
          </span>
        ) : bid ? (
          // Before the expiry check: a bid's link never expires (its own
          // validity is stated in the bid).
          <span>Downloaded or shared by you</span>
        ) : status === 'expired' ? (
          <span>Link expired {ago(q.expiresAt)}</span>
        ) : (
          <span>No answer yet</span>
        )}
        <span className="inline-flex items-center">
          Sent {onDate(q.createdAt)}
          {unopened && (
            <span className="ml-2.5 inline-flex items-center gap-1.5 font-semibold text-[#d64545]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#d64545]" />
              Unopened
            </span>
          )}
        </span>
        {/* Opened: replaces "Unopened" from the first real open. Awaiting only,
            the one status whose next step it informs. */}
        {(bid || status === 'awaiting') && opened.opened && (
          <span className="inline-flex items-center gap-1.5 text-[#10b981]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
            {opened.text}
          </span>
        )}
        {/* Your own previews never count as opens; saying so stops "Unopened"
            on a link you just opened yourself from reading as broken. */}
        {unopened && mine > 0 && (
          <span>
            {mine} preview{mine === 1 ? '' : 's'} by you
          </span>
        )}
        {q.phone && (
          <a
            href={`tel:${q.phone}`}
            className="relative z-10 inline-flex items-center gap-1 text-[#3d4a5c] hover:text-[#0a1628] hover:underline"
          >
            <Phone className="h-3 w-3" aria-hidden="true" /> {q.phone}
          </a>
        )}
      </div>

      {bid && !q.bidLinkReady && (
        <p className="mt-3 text-[13px] text-[#5b6676]">Saved before bid links existed: send the PDF.</p>
      )}
      {bid && q.bidLinkReady && (
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
          <button
            onClick={onCopyBid}
            title="The bid's link: read and sign it online, or download the PDF to sign on paper"
            className={`-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold text-[#0a1628] hover:underline ${ADMIN_FOCUS}`}
          >
            {copied === `${q.id}:bid` ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied === `${q.id}:bid` ? 'Copied' : 'Copy bid link'}
          </button>
        </div>
      )}

      {status === 'awaiting' && !bid && (
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
          <button
            onClick={() => onCopy(true)}
            title="The link to text: opens their proposal page"
            className={`-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold text-[#0a1628] hover:underline ${ADMIN_FOCUS}`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            {copied === `${q.id}:text` ? 'Copied' : 'Copy text link'}
          </button>
          <button
            onClick={() => onCopy(false)}
            title="The link that was emailed: opens their proposal page"
            className={`-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold text-[#0a1628] hover:underline ${ADMIN_FOCUS}`}
          >
            {copied === q.id ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied === q.id ? 'Copied' : 'Copy approve link'}
          </button>
        </div>
      )}
    </li>
  );
};
