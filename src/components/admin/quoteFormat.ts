/**
 * Status and date formatting shared by the Quotes list and the single-quote view.
 *
 * Lives on its own so the two screens can't drift: a quote that reads "Awaiting"
 * in the list must not read "Expired" once you open it.
 */
import { Check, Clock, CircleSlash, ThumbsDown } from 'lucide-react';

export type Status = 'accepted' | 'declined' | 'awaiting' | 'expired';

/** Everything the status depends on — deliberately narrow so both screens fit. */
export type Statusable = {
  acceptedAt: string | null;
  expiresAt: string;
  /** Set when the customer told us why they went another way. */
  declinedAt?: string | null;
};

export const statusOf = (q: Statusable): Status => {
  // Accepted OUTRANKS declined, deliberately. Declining is not destructive and
  // the link keeps working, so someone can decline in March and accept in June
  // — and when they do, what the quote IS is accepted.
  if (q.acceptedAt) return 'accepted';
  if (q.declinedAt) return 'declined';
  return new Date(q.expiresAt).getTime() < Date.now() ? 'expired' : 'awaiting';
};

/** "3 days ago" reads faster than a date when you're scanning for stale ones. */
export const ago = (iso: string): string => {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.round(ms / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  if (days < 31) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
};

export const onDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Date AND time, in Florida time. The acceptance record is evidence, so it gets
 * the precise moment and an explicit zone — "Aug 16" isn't a timestamp, and a
 * timestamp without a zone is an argument waiting to happen.
 */
export const onDateTime = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    dateStyle: 'medium',
    timeStyle: 'short',
  })} ET`;
};

/**
 * How each status is labelled. "Approved" is the label for the 'accepted'
 * status (the stored value keeps its name). Approved reads as a green word and
 * tick with no pill; the others are a quiet white pill, so the one status with
 * work attached is the one that stands out.
 */
export const STATUS_META: Record<Status, { label: string; className: string; Icon: typeof Check }> = {
  accepted: {
    label: 'Approved',
    className: 'inline-flex items-center gap-1.5 font-semibold text-[#10b981]',
    Icon: Check,
  },
  declined: {
    label: 'Declined',
    className:
      'inline-flex items-center gap-1.5 rounded-full border border-[#e0e5eb] bg-white px-2.5 py-1 font-semibold text-[#5b6676]',
    Icon: ThumbsDown,
  },
  awaiting: {
    label: 'Awaiting',
    className:
      'inline-flex items-center gap-1.5 rounded-full border border-[#e0e5eb] bg-white px-2.5 py-1 font-semibold text-[#5b6676]',
    Icon: Clock,
  },
  expired: {
    label: 'Expired',
    className:
      'inline-flex items-center gap-1.5 rounded-full border border-[#e0e5eb] bg-white px-2.5 py-1 font-semibold text-[#5b6676]',
    Icon: CircleSlash,
  },
};

/**
 * Never opened by the customer. Shown on awaiting and expired quotes only:
 * an approved or declined quote was evidently seen. Opens are counted from
 * the customer's quote page loading in a browser; the owner's own previews are
 * counted separately (adminOpenCount) and never here, and the link previews
 * messaging apps fetch never run the page, so they cannot count either.
 */
export const isUnopened = (q: {
  acceptedAt: string | null;
  expiresAt: string;
  declinedAt?: string | null;
  openCount?: number | null;
  docKind?: string;
}): boolean => {
  if (q.docKind === 'commercial') return false;
  const status = statusOf(q);
  return (status === 'awaiting' || status === 'expired') && !Number(q.openCount ?? 0);
};

/**
 * How a quote's open activity reads in one line.
 *
 * The three cases want three different actions, which is the whole point of
 * tracking it: never opened means resend or text them; opened once, a while
 * ago, means it went cold; opened several times recently means they are
 * circling it and it is worth a call.
 *
 * A quote sent before opens were tracked has count 0 and reads as "not opened
 * yet" — we genuinely don't know, and inventing a softer phrase for it would
 * just make the real never-openeds harder to spot.
 */
export const openSummary = (q: {
  openCount?: number | null;
  lastOpenedAt?: string | null;
  adminOpenCount?: number | null;
}): { text: string; opened: boolean } => {
  const count = Number(q.openCount ?? 0);
  if (!count || !q.lastOpenedAt) {
    // Your own previews are excluded from the count on purpose, and saying so
    // HERE is the point: "Not opened yet" on a link you just opened yourself
    // reads as broken, and that is the first thing anyone tries.
    const mine = Number(q.adminOpenCount ?? 0);
    return {
      text: mine ? `Not opened yet · ${mine} preview${mine === 1 ? '' : 's'} by you` : 'Not opened yet',
      opened: false,
    };
  }
  const times = count === 1 ? 'Opened once' : `Opened ${count} times`;
  return { text: `${times} · last ${ago(q.lastOpenedAt)}`, opened: true };
};
