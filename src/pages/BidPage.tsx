import { useCallback, useEffect, useRef, useState, type Key, type ReactNode } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Download, LoaderCircle, Phone } from 'lucide-react';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { parseBidLink } from '@/lib/quoteLinks';
import { plainDashes } from '@/lib/quotePage';
import { EMAIL, EMAIL_HREF, PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import type { BusinessProfile, CommercialData } from '@/lib/adminApi';
import { commercialDateLabel, commercialFilename, renderCommercialPdf } from '@/lib/commercialPdf';
import { downloadBlob } from '@/lib/proposalPdf';
import {
  DownloadProposalButton,
  QUOTE_COLUMN,
  QUOTE_FOCUS,
  QUOTE_PAGE,
  QuoteHeader,
  QuoteSkeleton,
} from '@/components/quote/QuoteHeader';
import { StartDatePicker } from '@/components/quote/StartDatePicker';
import {
  classificationFor,
  CLASSIFICATION_DISCLAIMER,
  tierFor,
  unitsProblem,
} from '@/components/admin/commercialClassification';
import {
  COMMERCIAL_CONTINUITY,
  exclusionsFor,
  logModelsFor,
  reportingFor,
  scopeFor,
} from '@/components/admin/commercialScope';
import {
  TERM_DEFAULTS,
  differenceFor,
  responseTermsFor,
  afterHoursTerm,
  bidValidityTerm,
  chemicalTerm,
  paymentTerm,
  repairThresholdTerm,
  termAndNoticeTerm,
} from '@/components/admin/commercialTerms';
import {
  ACCEPTANCE_TEXT,
  addressLines,
  betweenVisitsHead,
  betweenVisitsBody,
  offeredLogModels,
  BID_OPTIONS,
  BODIES_INTRO,
  CLASSIFICATION_INTRO,
  EXCLUDED_INTRO,
  SUMMARY_NOTE,
  betweenVisitsLine,
  notCoveredLine,
  bidTotals,
  bodyEquipmentParts,
  bodyMetaParts,
  contactLine,
  dailyServiceNote,
  credentialLines,
  isPriced,
  moneyOrBlank,
  num,
  readStoredBid,
  receiveIntro,
  type BidOptionKey,
} from '@/components/admin/commercialBid';

/*
 * /bid-1015-k7m2p9x: a commercial bid's link (public/_redirects rewrites
 * every /bid-* to the prerendered /bid/ page, which reads the token out of
 * the path).
 *
 * Made for the way a commercial bid is bought: the manager forwards it to the
 * board, the board reads it on whatever screen they have, and whoever holds
 * the authority accepts it. The page shows the bid in the PDF's own order (the
 * facts first, the price after), then, since Dec 17 2026, lets them ACCEPT IT
 * HERE the way a residential customer signs a quote (owner's call): pick one
 * of the frequencies it prices, then a sign step (start date, access, who is
 * signing and their title, one box naming the authority to sign, the proposal
 * and the privacy policy, and a typed signature) posted to /api/bid/accept.
 * The full PDF is still offered to print and sign on paper.
 *
 * A bid that was accepted shows as accepted (no options), and one past its
 * "valid for N days" sends them to a phone call, as a stale residential quote
 * does. The server decides both (functions/api/bid/[token].ts).
 *
 * The same letterhead, column and type as the residential quote page. Every
 * line of the bid's wording comes from the modules the PDF prints from,
 * through plainDashes (no em or en dashes reach a customer).
 */

type Loaded = {
  number: number | null;
  dateLabel: string;
  data: CommercialData;
  business: BusinessProfile;
  acceptedAt: string | null;
  acceptedPlan: string | null;
  /** YYYY-MM-DD: the last day it can be accepted. */
  validThrough: string;
  expired: boolean;
  /** The server's fingerprint of the bid shown, sent back on accept (see _bids.ts bidVersion). */
  version: string;
};
type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; retry: boolean }
  | { kind: 'ready'; bid: Loaded };

/** What the sign step collects. Kept here, so Back to the bid loses nothing. */
type SignForm = {
  title: string;
  email: string;
  phone: string;
  preferredStart: string;
  accessNotes: string;
  agree: boolean;
  signature: string;
};
const EMPTY_FORM: SignForm = {
  title: '',
  email: '',
  phone: '',
  preferredStart: '',
  accessNotes: '',
  agree: false,
  signature: '',
};

type Done = { plan: string; total: number; email: string; already: boolean };

const INK = 'text-quote-ink';
const MUTED = 'text-quote-muted';
const H2 = `text-quote-heading font-semibold leading-tight tracking-[-0.02em] ${INK} sm:text-quote-heading-desktop`;
const t = (s: string) => plainDashes(s);
const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** "Three times weekly" → "three times weekly service"; "Daily service" → "daily service". */
const serviceWords = (name: string) => `${name.toLowerCase().replace(/ service$/, '')} service`;
/** "2027-01-12" → "January 12, 2027", read as a calendar date (not UTC midnight). */
const dayLabel = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m
    ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
};

const NOT_FOUND =
  'We couldn’t find this proposal. The link may have been cut short when it was copied: check it came through in full, or call us and we’ll send it again.';

// ── Pieces ───────────────────────────────────────────────────────────────

const Dot = () => <span aria-hidden="true" className="mt-[0.62em] h-[5px] w-[5px] shrink-0 rounded-full bg-[#9aa4b2]" />;

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items
      .filter((x) => x.trim())
      .map((x, i) => (
        // Index, not the text: two identical lines (an edited exclusion list)
        // must not share a key.
        <li key={i} className="flex gap-3">
          <Dot />
          <span className="min-w-0">{t(x)}</span>
        </li>
      ))}
  </ul>
);

// `key` declared so the scope list can pass it (custom components reject it otherwise).
const Section = ({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
  key?: Key;
}) => (
  <section aria-labelledby={id} className="mt-12 border-t border-[#e6e9ee] pt-10 sm:mt-14 sm:pt-12">
    <h2 id={id} className={H2}>
      {t(title)}
    </h2>
    {intro && <p className={`mt-2 ${MUTED}`}>{t(intro)}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

/** A price, or a quiet "Not offered" for a frequency left blank. */
const Price = ({ n, strong = false }: { n: number; strong?: boolean }) =>
  moneyOrBlank(n) ? (
    <span className={`tabular-nums ${strong ? 'font-semibold' : ''}`}>{moneyOrBlank(n)}</span>
  ) : (
    <span className={`text-quote-caption ${MUTED}`}>Not offered</span>
  );

const FREQUENCIES = [
  { field: 'price2x', total: 'twice', label: 'Twice weekly', short: '2× / week' },
  { field: 'price3x', total: 'thrice', label: 'Three times weekly', short: '3× / week' },
  { field: 'price5x', total: 'fivex', label: 'Five times weekly', short: '5× / week' },
] as const;

// ── Page ─────────────────────────────────────────────────────────────────

export const BidPage = () => {
  usePageMeta({
    title: 'Your Commercial Pool Service Proposal | Suncoast Pool Pros',
    description:
      'A commercial pool service proposal from Suncoast Pool Pros: the scope, the price at each service frequency, and how to accept it online or on paper.',
    // Every bid link rewrites here; it stays out of search (noindex, and
    // robots.txt keeps crawlers off /bid altogether: each link is one
    // property's bid).
    canonicalPath: '/bid/',
    ogImage: 'https://suncoastpoolpros.com/og-quote-v1.jpg',
    ogImageAlt: 'Your pool service proposal from Suncoast Pool Pros',
    noindex: true,
    fontPreload: [FONTS.geist],
  });

  const [state, setState] = useState<State>({ kind: 'loading' });
  const [pdfState, setPdfState] = useState<'idle' | 'working' | 'error'>('idle');
  const [attempt, setAttempt] = useState(0);
  // The bid, or its sign step (its own history entry, as on a quote).
  const [view, setView] = useState<'bid' | 'sign'>('bid');
  const [choice, setChoice] = useState<BidOptionKey | null>(null);
  const [form, setForm] = useState<SignForm>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<ReactNode>('');
  const [done, setDone] = useState<Done | null>(null);
  // A ref, not state: two taps inside one render must not both post.
  const submitLock = useRef(false);
  const token = typeof window === 'undefined' ? '' : (parseBidLink(window.location.pathname)?.token ?? '');

  // A white page on a dark site: see the same effect on the approve page.
  useEffect(() => {
    const { style } = document.documentElement;
    const body = document.body.style;
    const prevHtml = style.background;
    const prevBody = body.background;
    style.background = '#ffffff';
    body.background = '#ffffff';
    return () => {
      style.background = prevHtml;
      body.background = prevBody;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setState({ kind: 'error', message: NOT_FOUND, retry: false });
      return;
    }
    let live = true;
    (async () => {
      try {
        const res = await fetch(`/api/bid/${encodeURIComponent(token)}`, { headers: { Accept: 'application/json' } });
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          bid?: {
            number?: number | null;
            createdAt?: string;
            dateLabel?: string;
            property?: unknown;
            bodies?: unknown;
            bid?: unknown;
            business?: unknown;
            acceptedAt?: string | null;
            acceptedPlan?: string | null;
            validThrough?: string;
            expired?: boolean;
            version?: string;
          };
        };
        if (!live) return;
        if (!res.ok || !body.ok || !body.bid) {
          // 404 and 429 alike: a wrong link, not something to retry.
          setState({ kind: 'error', message: NOT_FOUND, retry: res.status >= 500 });
          return;
        }
        const raw = body.bid;
        const { data, business } = readStoredBid(raw);
        setState({
          kind: 'ready',
          bid: {
            number: typeof raw.number === 'number' ? raw.number : null,
            dateLabel: raw.dateLabel?.trim() || commercialDateLabel(raw.createdAt),
            data,
            business,
            acceptedAt: typeof raw.acceptedAt === 'string' ? raw.acceptedAt : null,
            acceptedPlan: typeof raw.acceptedPlan === 'string' ? raw.acceptedPlan : null,
            validThrough: typeof raw.validThrough === 'string' ? raw.validThrough : '',
            expired: raw.expired === true,
            version: typeof raw.version === 'string' ? raw.version : '',
          },
        });
      } catch {
        if (live)
          setState({
            kind: 'error',
            message: 'We couldn’t load this proposal. Check your connection and try again, or call us.',
            retry: true,
          });
      }
    })();
    return () => {
      live = false;
    };
  }, [token, attempt]);

  const bid = state.kind === 'ready' ? state.bid : null;

  /** The full proposal, rebuilt from the stored bid: the copy to print and sign. */
  const downloadPdf = useCallback(async () => {
    if (!bid || pdfState === 'working') return;
    setPdfState('working');
    try {
      const blob = await renderCommercialPdf({
        data: bid.data,
        business: bid.business,
        dateLabel: bid.dateLabel,
        proposalNumber: bid.number,
      });
      downloadBlob(blob, commercialFilename(bid.data.property.name, bid.number));
      setPdfState('idle');
    } catch {
      setPdfState('error');
    }
  }, [bid, pdfState]);

  // The frequencies this bid prices, and the one picked to start with: daily
  // when the bid recommends it, else three times weekly (the middle option
  // the bid headlines), else the first priced.
  const offered = bid ? BID_OPTIONS.filter((o) => bidTotals(bid.data.bodies)[o.total] > 0) : [];
  const fallbackChoice =
    (bid?.data.bid.logModel === 'daily' ? offered.find((o) => o.key === 'daily') : undefined) ??
    offered.find((o) => o.key === 'thrice') ??
    offered[0];
  const chosen = offered.find((o) => o.key === choice) ?? fallbackChoice ?? null;
  const chosenTotal = bid && chosen ? bidTotals(bid.data.bodies)[chosen.total] : 0;

  /** To the sign step, as its own history entry (see ApprovePage's goToConfirm). */
  const goToSign = useCallback(() => {
    setView('sign');
    try {
      window.history.pushState({ ...(window.history.state ?? {}), scppBidStep: 2 }, '');
    } catch {
      /* no history entry: the Back link still works */
    }
    window.scrollTo({ top: 0 });
  }, []);
  const backToBid = useCallback(() => {
    if (window.history.state?.scppBidStep === 2) window.history.back();
    else setView('bid');
  }, []);
  useEffect(() => {
    // A reload starts on the bid: drop the marker so Back leaves it.
    if (window.history.state?.scppBidStep === 2) {
      try {
        window.history.replaceState({ ...window.history.state, scppBidStep: undefined }, '');
      } catch {
        /* nothing to tidy */
      }
    }
    const onPop = () => setView(window.history.state?.scppBidStep === 2 ? 'sign' : 'bid');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const phoneDigits = form.phone.replace(/[^0-9]/g, '');
  const missing = [
    form.title.trim().length < 2 ? 'your title' : '',
    !EMAIL_OK.test(form.email.trim()) ? 'your email' : '',
    phoneDigits.length > 0 && phoneDigits.length < 10 ? 'a full phone number' : '',
  ].filter(Boolean);
  const canSubmit = !!chosen && missing.length === 0 && form.agree && form.signature.trim().length >= 2;

  const submit = useCallback(async () => {
    if (!canSubmit || !chosen || busy || submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    setFormError('');
    try {
      const res = await fetch('/api/bid/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          option: chosen.key,
          signer: { title: form.title.trim(), email: form.email.trim(), phone: form.phone.trim() },
          preferredStart: form.preferredStart,
          accessNotes: form.accessNotes.trim(),
          agree: form.agree,
          signature: form.signature.trim(),
          version: bid?.version ?? '',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        plan?: string;
        total?: number;
        alreadyAccepted?: boolean;
      };
      if (res.ok && data.ok) {
        // Already signed (maybe by someone else, for another frequency): only
        // what the server reports, never this screen's pick or its price.
        const already = !!data.alreadyAccepted;
        setDone({
          plan: data.plan ?? (already ? '' : chosen.name),
          total: typeof data.total === 'number' ? data.total : already ? 0 : chosenTotal,
          email: form.email.trim(),
          already,
        });
        window.scrollTo({ top: 0 });
        return;
      }
      submitLock.current = false;
      if (res.status === 409 && data.error === 'changed') {
        setFormError(
          <span>
            This proposal was updated after you opened it, so its prices or terms may have changed.{' '}
            <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">
              Reload it
            </button>{' '}
            to see the current version, then sign.
          </span>,
        );
      } else if (res.status === 410) {
        setFormError(
          `This proposal’s pricing has expired, so it can’t be accepted online. Call us at ${PHONE_DISPLAY} and we’ll confirm it or send a fresh one.`,
        );
      } else if (data.error === 'title_required') setFormError('Add your title or role.');
      else if (data.error === 'email_required') setFormError('Check your email address.');
      else setFormError(`We couldn’t record that. Please try again, or call us at ${PHONE_DISPLAY}.`);
    } catch {
      submitLock.current = false;
      setFormError(`Something went wrong. Please try again, or call us at ${PHONE_DISPLAY}.`);
    } finally {
      setBusy(false);
    }
  }, [canSubmit, chosen, chosenTotal, busy, token, form, bid?.version]);

  return (
    <div className={QUOTE_PAGE}>
      <QuoteHeader />
      {state.kind === 'loading' && <QuoteSkeleton />}
      {state.kind === 'error' && (
        <main className={QUOTE_COLUMN}>
          <h1 className="sr-only">Your proposal</h1>
          <div role="alert" className="rounded-[12px] border border-[#f0c8c8] bg-[#fdf1f0] p-6 text-center">
            <AlertCircle aria-hidden="true" className="mx-auto mb-3 h-7 w-7 text-[#c0392b]" />
            <p className="text-[#1f2937]">{state.message}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {state.retry && (
                <button
                  type="button"
                  onClick={() => {
                    setState({ kind: 'loading' });
                    setAttempt((n) => n + 1);
                  }}
                  className="btn-primary h-12 px-6"
                >
                  Try again
                </button>
              )}
              <a
                href={PHONE_HREF}
                className={`inline-flex h-12 items-center gap-2 rounded-[10px] border border-[#dce7f2] bg-white px-5 font-semibold text-[#0a1628] transition-colors hover:bg-[#f3f6fb] ${QUOTE_FOCUS}`}
              >
                <Phone aria-hidden="true" className="h-4 w-4 text-[#1669AE]" /> {PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </main>
      )}
      {bid && done && <BidDone bid={bid} done={done} />}
      {bid && !done && view === 'sign' && chosen && !bid.acceptedAt && !bid.expired && (
        <SignStep
          bid={bid}
          optionName={chosen.name}
          optionKey={chosen.key}
          total={chosenTotal}
          form={form}
          setForm={setForm}
          missing={missing}
          canSubmit={canSubmit}
          busy={busy}
          error={formError}
          onBack={backToBid}
          onSubmit={submit}
          pdfState={pdfState}
          onDownload={downloadPdf}
        />
      )}
      {bid && !done && (view === 'bid' || !chosen || !!bid.acceptedAt || bid.expired) && (
        <BidBody
          bid={bid}
          pdfState={pdfState}
          onDownload={downloadPdf}
          offered={offered.map((o) => o.key)}
          chosen={chosen?.key ?? null}
          onChoose={setChoice}
          onSign={goToSign}
        />
      )}
    </div>
  );
};

const BidBody = ({
  bid,
  pdfState,
  onDownload,
  offered,
  chosen,
  onChoose,
  onSign,
}: {
  bid: Loaded;
  pdfState: 'idle' | 'working' | 'error';
  onDownload: () => void;
  /** The frequencies this bid prices (BID_OPTIONS keys), in order. */
  offered: BidOptionKey[];
  chosen: BidOptionKey | null;
  onChoose: (k: BidOptionKey) => void;
  onSign: () => void;
}) => {
  const { property, bodies, bid: terms } = bid.data;
  // Accepting online: only while it is open, and only for a priced frequency.
  const canAccept = !bid.acceptedAt && !bid.expired && offered.length > 0;
  const acceptedOn = bid.acceptedAt
    ? new Date(bid.acceptedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
  const toAccept = () => {
    document.getElementById('bid-accept')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const classification = classificationFor(property.classification);
  // The wording branches on this: exempt (32 or fewer), exempt (over 32), or
  // regulated. See ClassTier in commercialClassification.ts.
  const tier = tierFor(property.classification);
  const exclusions = exclusionsFor(terms.exclusions, tier);
  const totals = bidTotals(bodies);
  const anyPriced = bodies.some(isPriced);
  const recommended = terms.logModel === 'daily' ? 'daily' : 'audited';
  // Only the arrangements this bid prices (no daily card without a 7× price),
  // and the audited card's price names the frequency it shows. As the PDF.
  const logModels = offeredLogModels(totals);
  // A unit count that contradicts the class (a ZIP saved in Units) is never printed.
  const units = unitsProblem(property.classification, property.unitCount) ? '' : property.unitCount.trim();
  const credentials = credentialLines(bid.business, tier);
  // Only the frequencies this bid prices: an unpriced one is left out of the
  // summary and the pricing table, not shown as a "Not offered" column.
  const pricedFreqs = FREQUENCIES.filter((f) => totals[f.total] > 0);
  const tableFreqs = pricedFreqs.length ? pricedFreqs : FREQUENCIES;
  const name = property.name.trim();
  const preparedFor = [
    contactLine(property),
    property.managementCompany.trim() ? `c/o ${property.managementCompany.trim()}` : '',
    // Street, then "City, ST ZIP" (older one-line addresses are split).
    ...addressLines(property),
    property.email.trim(),
    property.phone.trim(),
  ].filter(Boolean);

  return (
    <main className={`${QUOTE_COLUMN} text-quote-body leading-[1.55]`}>
      {/* 1. Masthead: what this is, for whom, and the PDF. */}
      <section aria-labelledby="bid-title">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:items-start">
          {bid.number && (
            <p className="col-start-1 row-start-1 text-quote-caption font-semibold uppercase tracking-[0.1em] text-quote-muted">
              Proposal #{bid.number}
            </p>
          )}
          <h1
            id="bid-title"
            className={`min-w-0 break-words text-quote-title font-semibold leading-[1.15] tracking-[-0.03em] ${INK} sm:text-quote-title-desktop ${
              bid.number ? 'col-span-2 row-start-2 mt-6 sm:col-span-1 sm:mt-2' : 'col-start-1 row-start-1'
            }`}
          >
            Commercial pool service proposal
          </h1>
          <DownloadProposalButton
            onDownload={onDownload}
            pdfState={pdfState}
            className={`col-start-2 row-start-1 -my-[5px] justify-self-end ${bid.number ? 'sm:row-span-2' : ''} sm:my-0 sm:self-start`}
          />
        </div>
        <p className={`mt-6 ${MUTED} sm:mt-2`}>
          {name ? `Prepared for ${name}. ` : ''}
          {bid.dateLabel}.
        </p>
        {pdfState === 'error' && (
          <p role="alert" className="mt-2 text-quote-caption text-[#b42318]">
            Couldn’t build the PDF. Please call us and we’ll email it.
          </p>
        )}
        {bid.acceptedAt && (
          <p className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-[#bfe7c6] bg-[#f3fbf5] px-4 py-3 text-[#14532d]">
            <Check aria-hidden="true" className="mt-[3px] h-[18px] w-[18px] shrink-0 text-[#1d7a33]" strokeWidth={3} />
            <span>
              <span className="font-semibold">Accepted online on {acceptedOn}</span>
              {bid.acceptedPlan ? `: ${serviceWords(bid.acceptedPlan)}.` : '.'}
            </span>
          </p>
        )}

        <div className="mt-8 grid gap-6 sm:mt-12 sm:grid-cols-2 sm:gap-10">
          <div className="min-w-0">
            <p className={`text-quote-caption font-semibold uppercase tracking-[0.1em] ${MUTED}`}>Prepared for</p>
            <address className="mt-2 not-italic">
              {name && <span className="block break-words font-semibold">{name}</span>}
              {preparedFor.map((l, i) => (
                <span key={i} className="block break-words">
                  {l}
                </span>
              ))}
            </address>
          </div>
          <div className="min-w-0">
            <p className={`text-quote-caption font-semibold uppercase tracking-[0.1em] ${MUTED}`}>Prepared by</p>
            <address className="mt-2 not-italic">
              <span className="block font-semibold">Suncoast Pool Pros</span>
              <span className="block">St. Petersburg, Florida</span>
              <a href={PHONE_HREF} className={`block w-fit underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}>
                {PHONE_DISPLAY}
              </a>
              <a href={EMAIL_HREF} className={`block w-fit break-all underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}>
                {EMAIL}
              </a>
            </address>
          </div>
        </div>
      </section>

      {/* 2. The prices at a glance: what the board compares first. */}
      {anyPriced && (
        <section aria-labelledby="bid-summary" className="mt-10 rounded-[12px] border border-[#d4e6f4] bg-[#f1f7fc] p-5 sm:mt-12 sm:p-6">
          <h2 id="bid-summary" className="text-quote-body font-semibold text-quote-ink">
            Monthly service, all bodies of water
          </h2>
          <dl
            className={`mt-4 grid gap-4 ${
              pricedFreqs.length >= 3 ? 'sm:grid-cols-3' : pricedFreqs.length === 2 ? 'sm:grid-cols-2' : ''
            }`}
          >
            {pricedFreqs.map((f) => (
              <div key={f.field} className="rounded-[10px] bg-white px-4 py-3.5 shadow-[0_0_0_1px_rgba(16,24,40,0.06)]">
                <dt className={`text-quote-small ${MUTED}`}>{f.label}</dt>
                <dd className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-quote-ink">
                  {moneyOrBlank(totals[f.total])}{' '}
                  <span className={`text-quote-small font-normal ${MUTED}`}>per month</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className={`mt-4 text-quote-small ${MUTED}`}>{t(SUMMARY_NOTE)} The breakdown by body of water is under Pricing.</p>
          {canAccept && (
            <button type="button" onClick={toAccept} className="btn-primary mt-5 h-12 w-full gap-2 px-6 sm:w-auto">
              Accept online
              <ArrowRight aria-hidden="true" className="h-[18px] w-[18px] shrink-0" strokeWidth={2.25} />
            </button>
          )}
        </section>
      )}

      {/* 3. The facts, in the PDF's order. */}
      {classification && (
        <Section id="bid-law" title="Your pool under Florida law" intro={CLASSIFICATION_INTRO}>
          <p className="font-semibold">{t(classification.status)}</p>
          <p className={`mt-2 ${MUTED}`}>
            {t(classification.label)}
            {units ? ` (${units} units)` : ''}. {t(classification.test)}.
          </p>
          {classification.filing && <p className="mt-2">{t(classification.filing)}</p>}
          <div className="mt-4">
            <Bullets items={classification.obligations} />
          </div>
          <p className={`mt-4 text-quote-caption ${MUTED}`}>{t(CLASSIFICATION_DISCLAIMER)}</p>
        </Section>
      )}

      <Section id="bid-bodies" title="Bodies of water covered" intro={BODIES_INTRO}>
        <ul className="divide-y divide-[#e6e9ee] border-y border-[#e6e9ee]">
          {bodies.map((b) => (
            <li key={b.id} className="py-4">
              <p className="font-semibold">{b.label.trim() || 'Body of water'}</p>
              {bodyMetaParts(b, tier).length > 0 && (
                <p className={`text-quote-small ${MUTED}`}>{bodyMetaParts(b, tier).join(' · ')}</p>
              )}
              {bodyEquipmentParts(b).length > 0 && (
                <p className={`text-quote-small ${MUTED}`}>{bodyEquipmentParts(b).join(' · ')}</p>
              )}
              {b.notes.trim() && <p className={`text-quote-small ${MUTED}`}>{t(b.notes.trim())}</p>}
            </li>
          ))}
        </ul>
      </Section>

      {scopeFor(bodies, tier, terms).map((g, i) => (
        <Section key={g.title} id={`bid-scope-${i}`} title={g.title} intro={g.rationale}>
          <Bullets items={g.items} />
        </Section>
      ))}

      {terms.scopeNotes.trim() && (
        <Section id="bid-specific" title="Specific to this property">
          <p className="whitespace-pre-line">{t(terms.scopeNotes.trim())}</p>
        </Section>
      )}

      <Section id="bid-between" title="Who covers the days between visits">
        <div className="rounded-[12px] border border-[#efdcae] bg-[#fdf6e7] p-5 text-[#5c3d04]">
          <p className="font-semibold">{t(betweenVisitsHead(tier))}</p>
          <p className="mt-2">{t(betweenVisitsBody(logModels, tier))}</p>
        </div>
        <div className={`mt-5 grid gap-4 ${logModels.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {logModelsFor(tier).filter((m) => logModels.includes(m.key)).map((m) => {
            // "Recommended" only when there is a choice to recommend between.
            const isRec = logModels.length > 1 && m.key === recommended;
            // Only daily has one price; the audited log is whichever frequency
            // they pick, so its card carries none (prices are in the summary).
            const price = m.key === 'daily' ? totals.daily : 0;
            return (
              <div
                key={m.key}
                className={`rounded-[12px] border p-5 ${isRec ? 'border-[#1669AE] shadow-[0_0_0_1px_#1669AE]' : 'border-[#e3e8ef]'}`}
              >
                {isRec && (
                  <p className="mb-2 w-fit rounded-full bg-[#1669AE] px-2.5 py-0.5 text-quote-caption font-semibold uppercase tracking-[0.08em] text-white">
                    Recommended
                  </p>
                )}
                <h3 className="font-semibold text-quote-ink">{t(m.title)}</h3>
                {price > 0 && (
                  <p className="mt-1 font-semibold tabular-nums">
                    {moneyOrBlank(price)}
                    <span className={`font-normal ${MUTED}`}>
                      {' per month'}
                    </span>
                  </p>
                )}
                <p className={`mt-2 text-quote-small ${MUTED}`}>{t(m.summary)}</p>
                <dl className="mt-4 space-y-3 border-t border-[#e6e9ee] pt-4 text-quote-small">
                  {m.split.map((s) => (
                    <div key={s.who}>
                      <dt className="font-semibold">{t(s.who)}</dt>
                      <dd className={MUTED}>{t(s.does)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </Section>

      <Section id="bid-receive" title="What you receive" intro={receiveIntro(tier)}>
        <Bullets items={reportingFor(tier)} />
      </Section>

      <Section id="bid-different" title="Why this proposal is different">
        <Bullets items={differenceFor(tier)} />
        <p className="mt-4">{t(COMMERCIAL_CONTINUITY)}</p>
      </Section>

      <Section id="bid-response" title="Response and escalation">
        <Bullets items={responseTermsFor(tier)} />
        {repairThresholdTerm(terms.repairThreshold, terms.smallRepairsIncluded === true) && (
          <p className="mt-4">{t(repairThresholdTerm(terms.repairThreshold, terms.smallRepairsIncluded === true))}</p>
        )}
      </Section>

      <Section id="bid-excluded" title="Not included" intro={EXCLUDED_INTRO}>
        <Bullets items={exclusions} />
      </Section>

      <Section id="bid-pricing" title="Pricing">
        <div className="overflow-hidden rounded-[12px] border border-[#e3e8ef]">
          <table className="w-full table-fixed text-left">
            <colgroup>
              <col />
              {tableFreqs.map((f) => (
                <col key={f.field} className="w-[22%] sm:w-[17%]" />
              ))}
            </colgroup>
            <thead className={`bg-[#f6f8fb] text-quote-caption font-semibold ${MUTED}`}>
              <tr>
                <th scope="col" className="px-3 py-2.5 sm:px-4">
                  Body of water
                </th>
                {tableFreqs.map((f) => (
                  <th key={f.field} scope="col" className="whitespace-nowrap px-1.5 py-2.5 text-right sm:px-4">
                    <span aria-hidden="true">{f.short}</span>
                    <span className="sr-only">{f.label}, per month</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodies.map((b) => (
                <tr key={b.id} className="border-t border-[#e6e9ee] align-top">
                  <th scope="row" className="px-3 py-3 font-normal sm:px-4">
                    <span className="block break-words font-semibold">{b.label.trim() || 'Body of water'}</span>
                    {/* From 640px only: in a phone's narrow column the details
                        wrapped a word at a time and split the permit number.
                        They are listed in full under Bodies of water covered. */}
                    {bodyMetaParts(b, tier).length > 0 && (
                      <span className={`hidden text-quote-caption sm:block ${MUTED}`}>{bodyMetaParts(b, tier).join(' · ')}</span>
                    )}
                  </th>
                  {tableFreqs.map((f) => (
                    <td key={f.field} className="px-1.5 py-3 text-right sm:px-4">
                      <Price n={num(b[f.field])} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#cfd7e0] bg-[#f6f8fb]">
                <th scope="row" className="px-3 py-3 text-left font-semibold sm:px-4">
                  Total per month
                </th>
                {tableFreqs.map((f) => (
                  <td key={f.field} className="px-1.5 py-3 text-right sm:px-4">
                    <Price n={totals[f.total]} strong />
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        {BID_OPTIONS.filter((o) => totals[o.total] > 0)
          .map((o) => notCoveredLine(bodies, o))
          .filter(Boolean)
          .map((line) => (
            <p key={line} className="mt-3 text-quote-small font-semibold text-[#374151]">
              {t(line)}
            </p>
          ))}
        {totals.daily > 0 && (
          <p className={`mt-3 text-quote-small ${MUTED}`}>{t(dailyServiceNote(moneyOrBlank(totals.daily)))}</p>
        )}
        <div className="mt-5 space-y-3">
          <p>{t(chemicalTerm(terms.chemicalBandPct))}</p>
          {afterHoursTerm(terms.afterHoursMultiplier) && <p>{t(afterHoursTerm(terms.afterHoursMultiplier))}</p>}
          <p>{t(paymentTerm(terms.paymentTerms))}</p>
        </div>
      </Section>

      {credentials.length > 0 && (
        <Section
          id="bid-credentials"
          title={bid.business.licenseNumber.trim() ? 'Licensing and certification' : 'Certification'}
        >
          <Bullets items={credentials} />
        </Section>
      )}

      <Section id="bid-terms" title="Terms">
        <div className="space-y-3">
          <p>{t(termAndNoticeTerm(terms.noticeDays, terms.escalatorPct))}</p>
          <p>{t(bidValidityTerm(terms.bidValidDays))}</p>
        </div>
      </Section>

      {/* 4. Accept: online (pick a frequency, then the sign step), or on
          paper with the PDF. Accepted or expired, it says so instead. */}
      <section
        aria-labelledby="bid-accept"
        className="mt-12 scroll-mt-6 rounded-[12px] border border-[#d4e6f4] bg-[#f1f7fc] p-5 sm:mt-14 sm:p-7"
      >
        <h2 id="bid-accept" className={H2}>
          {bid.acceptedAt ? 'Accepted' : 'Accept this proposal'}
        </h2>
        {bid.acceptedAt ? (
          <p className="mt-3">
            This proposal was accepted online on {acceptedOn}
            {bid.acceptedPlan ? ` for ${serviceWords(bid.acceptedPlan)}` : ''}. We’ll be in touch to confirm the start
            date, if we haven’t been already.
          </p>
        ) : bid.expired ? (
          <div className="mt-4 rounded-[12px] border border-[#e0c9a0] bg-[#fdf6e9] p-5">
            <p className="font-semibold text-[#0a1628]">
              This proposal’s pricing was valid until {dayLabel(bid.validThrough) || 'its validity date'}.
            </p>
            <p className="mt-1.5 text-quote-small leading-relaxed text-[#6b5836]">
              Give us a call and we’ll confirm it still stands, or send you a fresh proposal. It only takes a minute.
            </p>
            <a href={PHONE_HREF} className="btn-primary mt-4 h-12 gap-2 px-6">
              <Phone aria-hidden="true" className="h-5 w-5 shrink-0" /> {PHONE_DISPLAY}
            </a>
          </div>
        ) : canAccept ? (
          <>
            <p className="mt-3">
              Choose the service frequency, then sign on the next screen. It takes about a minute.
              {bid.validThrough ? ` Pricing is held until ${dayLabel(bid.validThrough)}.` : ''}
            </p>
            <fieldset className="mt-5 divide-y-[1.5px] divide-[#d5e3f0] overflow-hidden rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc]">
              <legend className="sr-only">Choose the service frequency</legend>
              {BID_OPTIONS.filter((o) => offered.includes(o.key)).map((o) => {
                const on = chosen === o.key;
                const isRec = o.key === 'daily' && recommended === 'daily';
                return (
                  <label
                    key={o.key}
                    className={`flex cursor-pointer items-start gap-3.5 px-4 py-4 transition-colors sm:gap-4 sm:px-6 sm:py-5 ${
                      on ? 'bg-white' : 'hover:bg-[#eef4fa]'
                    } has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[#1669AE]`}
                  >
                    <input
                      type="radio"
                      name="bid-frequency"
                      value={o.key}
                      checked={on}
                      onChange={() => onChoose(o.key)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                        on ? 'border-[#1669AE]' : 'border-[#9fb3c8]'
                      }`}
                    >
                      {on && <span className="h-2.5 w-2.5 rounded-full bg-[#1669AE]" />}
                    </span>
                    {/* The name and the price share the top line, and the
                        line about the days between runs the full width under
                        both: beside a price column, a phone squeezed it to
                        three words a line. */}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 font-semibold">
                          {o.name}
                          {isRec && (
                            <span className="ml-2 inline-block rounded-full bg-[#1669AE] px-2 py-px align-[2px] text-quote-caption font-semibold uppercase tracking-[0.08em] text-white">
                              Recommended
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-right tabular-nums">
                          <span className="text-quote-heading font-semibold tracking-[-0.02em] sm:text-quote-heading-desktop">
                            {moneyOrBlank(totals[o.total])}
                          </span>
                          <span className={`text-quote-small ${MUTED}`}>/month</span>
                        </span>
                      </span>
                      <span className={`mt-0.5 block text-quote-small ${MUTED}`}>{t(betweenVisitsLine(o.key, true, tier))}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <div className="mt-5 flex sm:justify-end">
              <button type="button" onClick={onSign} disabled={!chosen} className="btn-primary h-12 w-full gap-2 px-6 sm:w-auto">
                Continue to sign
                <ArrowRight aria-hidden="true" className="h-[18px] w-[18px] shrink-0" strokeWidth={2.25} />
              </button>
            </div>
          </>
        ) : null}

        {/* Paper: the full PDF to print and sign, as before (and the copy
            to keep, once it is accepted). */}
        <div className={`${bid.acceptedAt || bid.expired || canAccept ? 'mt-6 border-t border-[#d4e6f4] pt-5' : 'mt-3'}`}>
          {bid.acceptedAt ? (
            <p className="font-semibold">Your copy</p>
          ) : (
            <p className="font-semibold">{canAccept ? 'Prefer to sign on paper?' : 'To accept this proposal'}</p>
          )}
          <p className="mt-1">
            {bid.acceptedAt
              ? 'Download the full proposal for your records.'
              : `Download the full proposal and print it. ${t(ACCEPTANCE_TEXT)}`}
          </p>
          <button
            type="button"
            onClick={onDownload}
            disabled={pdfState === 'working'}
            className={`mt-4 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] border border-[#cfdbe8] bg-white px-5 font-semibold text-[#0a1628] transition-colors hover:bg-[#f3f6fb] disabled:cursor-wait sm:w-auto ${QUOTE_FOCUS}`}
          >
            {/* shrink-0: on a phone the label fills the button, and flex would
                otherwise squeeze the icon to a dot. */}
            {pdfState === 'working' ? (
              <LoaderCircle aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="h-5 w-5 shrink-0 text-[#1669AE]" />
            )}
            {pdfState === 'working' ? 'Preparing the PDF…' : 'Download the full proposal (PDF)'}
          </button>
        </div>
        <p className={`mt-4 text-quote-small ${MUTED}`}>
          Questions about this proposal? Call or text{' '}
          <a href={PHONE_HREF} className={`font-semibold ${INK} underline underline-offset-[3px] ${QUOTE_FOCUS}`}>
            {PHONE_DISPLAY}
          </a>{' '}
          or email{' '}
          <a href={EMAIL_HREF} className={`font-semibold ${INK} underline underline-offset-[3px] ${QUOTE_FOCUS}`}>
            {EMAIL}
          </a>
          .
        </p>
      </section>
    </main>
  );
};

// ── Sign step ────────────────────────────────────────────────────────────

const field =
  'h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 text-[16px] text-[#0a1628] placeholder-[#9aa4b2] focus:border-[#1669AE] focus:outline-none';
const CARD = 'mb-5 rounded-[12px] border border-[#e6e9ee] bg-white p-5 sm:p-6';
const LABEL = 'block text-sm text-[#6b7280]';

/** Today, for the start date's earliest choice (local, not UTC). */
const todayIso = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Confirm and sign: the residential sign screen's order and look (ApprovePage
 * step 2), for a property. The optional details first, then who is signing,
 * then the terms they agree to and one box, then the signature, right above
 * the button that sends it.
 */
const SignStep = ({
  bid,
  optionName,
  optionKey,
  total,
  form,
  setForm,
  missing,
  canSubmit,
  busy,
  error,
  onBack,
  onSubmit,
  pdfState,
  onDownload,
}: {
  bid: Loaded;
  optionName: string;
  optionKey: BidOptionKey;
  total: number;
  form: SignForm;
  setForm: (f: (prev: SignForm) => SignForm) => void;
  missing: string[];
  canSubmit: boolean;
  busy: boolean;
  error: ReactNode;
  onBack: () => void;
  onSubmit: () => void;
  pdfState: 'idle' | 'working' | 'error';
  onDownload: () => void;
}) => {
  const { property, bid: terms } = bid.data;
  const propertyName = property.name.trim() || 'the property';
  const chosenOption = BID_OPTIONS.find((o) => o.key === optionKey);
  const notCovered = chosenOption ? notCoveredLine(bid.data.bodies, chosenOption) : '';
  const set = <K extends keyof SignForm>(k: K, v: SignForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const [today] = useState(todayIso);
  const emailTyped = form.email.trim() !== '';
  const emailOk = EMAIL_OK.test(form.email.trim());
  const phoneDigits = form.phone.replace(/[^0-9]/g, '');
  // What is still needed, said once under the button: "Add your title, tick
  // the box and type your name to continue."
  const todo = [
    ...missing.map((m) => `add ${m}`),
    ...(form.agree ? [] : ['tick the box']),
    ...(form.signature.trim().length >= 2 ? [] : ['type your name']),
  ];
  const todoLine = todo.length > 1 ? `${todo.slice(0, -1).join(', ')} and ${todo.at(-1)}` : (todo[0] ?? '');

  return (
    <main className="mx-auto w-full max-w-[880px] px-4 pb-[calc(48px+env(safe-area-inset-bottom))] pt-7 sm:px-6 sm:pb-[calc(64px+env(safe-area-inset-bottom))] sm:pt-10">
      <h1 className="sr-only">Confirm and sign</h1>
      <div className="mb-8 flex items-start justify-between gap-4 sm:gap-8">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className={`-my-1.5 mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-[15px] font-medium text-[#0a1628] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back
          </button>
          {bid.number ? (
            <p className="text-[13px] font-[550] uppercase tracking-[0.1em] text-[#4b5563]">Proposal #{bid.number}</p>
          ) : null}
          <p className="mt-1 text-[18px] font-semibold tracking-[-0.01em] text-[#0a1628] sm:text-[19px]">
            {optionName}
            <span className="font-normal text-[#9aa4b2]"> · </span>
            <span className="text-[#1669AE]">{moneyOrBlank(total)}</span>
            <span className="text-[14px] font-normal text-[#5b6676]">/month</span>
          </p>
          <p className="mt-0.5 break-words text-[14px] text-[#5b6676]">{propertyName}</p>
        </div>
        <DownloadProposalButton onDownload={onDownload} pdfState={pdfState} />
      </div>
      {pdfState === 'error' && (
        <p role="alert" className="-mt-5 mb-6 text-[13.5px] text-[#b42318]">
          Couldn’t build the PDF. Please call us and we’ll email it.
        </p>
      )}

      <section className={CARD}>
        <h2 className="mb-3 font-display text-base font-bold">
          Getting started <span className="text-sm font-normal text-[#6b7280]">(optional)</span>
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="bid-start" className={LABEL}>
              When would you like service to start?
            </label>
            <StartDatePicker
              id="bid-start"
              value={form.preferredStart}
              min={today}
              onChange={(v) => set('preferredStart', v)}
            />
          </div>
          <label className={LABEL}>
            Gate, pool or equipment room access
            <input
              className={`${field} mt-1`}
              value={form.accessNotes}
              onChange={(e) => set('accessNotes', e.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <p className="mt-3 text-xs text-[#6b7280]">We’ll call to confirm the start date and set up the visit schedule.</p>
      </section>

      <section className={CARD}>
        <h2 className="mb-3 font-display text-base font-bold">Who is signing</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={`${LABEL} sm:col-span-2`}>
            Your title or role
            <input
              className={`${field} mt-1`}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Board president, community manager…"
              autoComplete="organization-title"
            />
          </label>
          <label className={LABEL}>
            Your email
            <input
              className={`${field} mt-1`}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder="you@example.com"
            />
            {emailTyped && !emailOk && (
              <span className="mt-1.5 block text-xs text-[#c0392b]">That doesn’t look like an email address.</span>
            )}
          </label>
          <label className={LABEL}>
            Your phone <span className="text-[#9aa4b2]">(optional)</span>
            <input
              className={`${field} mt-1`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
            />
            {phoneDigits.length > 0 && phoneDigits.length < 10 && (
              <span className="mt-1.5 block text-xs text-[#c0392b]">That doesn’t look like a phone number.</span>
            )}
          </label>
        </div>
        <p className="mt-3 text-xs text-[#6b7280]">Your signed confirmation goes to this email.</p>
      </section>

      <section className={CARD}>
        <h2 className="font-display text-base font-bold">Agreement</h2>
        <div className="mt-5 border-t border-[#eef1f5] pt-5">
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">Before we start</h3>
          {notCovered && <p className="mb-2 text-sm font-semibold leading-relaxed text-[#374151]">{t(notCovered)}</p>}
          <p className="text-sm leading-relaxed text-[#374151]">
            <span className="font-semibold">Days between visits.</span> {t(betweenVisitsLine(optionKey, false, tierFor(property.classification)))}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#374151]">
            {t(termAndNoticeTerm(terms.noticeDays, terms.escalatorPct))}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#374151]">{t(paymentTerm(terms.paymentTerms))}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#374151]">
            {t(bidValidityTerm(terms.bidValidDays, dayLabel(bid.validThrough)))}
          </p>
          <p className="mt-2 text-xs text-[#6b7280]">The full scope, exclusions and terms are in this proposal.</p>
        </div>

        <div className="mt-5 border-t border-[#eef1f5] pt-5">
          <label className="flex cursor-pointer items-start gap-3.5 text-sm leading-relaxed text-[#1f2937]">
            <span className="relative mt-px flex h-6 w-6 shrink-0">
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(e) => set('agree', e.target.checked)}
                className={`peer h-6 w-6 cursor-pointer appearance-none rounded-[6px] border-2 border-[#9aa4b2] bg-white transition-colors checked:border-[#1669AE] checked:bg-[#1669AE] hover:border-[#1669AE] ${QUOTE_FOCUS}`}
              />
              <Check
                aria-hidden="true"
                strokeWidth={3}
                className="pointer-events-none absolute left-1 top-1 h-4 w-4 text-white opacity-0 peer-checked:opacity-100"
              />
            </span>
            <span>
              I’m authorized to sign on behalf of {propertyName}, and I’ve read and agree to this proposal, including its
              scope, exclusions and terms, and to the{' '}
              <a href="/privacy-policy/" target="_blank" rel="noreferrer" className="text-[#0f4d80] underline">
                Privacy Policy
              </a>
              .
            </span>
          </label>
        </div>

        <div className="mt-5 border-t border-[#eef1f5] pt-5">
          <label htmlFor="bid-signature" className="block text-sm font-semibold text-[#1f2937]">
            Sign to accept
          </label>
          <div className="mt-4 border-b-2 border-[#9fb3c8] transition-colors focus-within:border-[#1669AE]">
            {/* As the residential sign screen: plain type until the first
                keystroke, then the script face (Caveat, declared globally). */}
            <input
              id="bid-signature"
              className={`h-12 w-full bg-transparent pb-1 text-[#0a1628] placeholder-[#9aa4b2] focus:outline-none ${
                form.signature ? 'text-3xl' : 'text-base'
              }`}
              style={form.signature ? { fontFamily: '"Caveat", cursive', fontWeight: 700 } : undefined}
              value={form.signature}
              onChange={(e) => set('signature', e.target.value)}
              placeholder="Type your full name to sign"
              autoComplete="name"
            />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">Signature</span>
            <span className="text-[11px] uppercase tracking-wider text-[#9aa4b2]">{commercialDateLabel()}</span>
          </div>
          <p className="mt-4 max-w-3xl text-xs leading-relaxed text-[#6b7280]">
            Typing your name is your electronic signature. We record it with the date, time and IP address as proof of
            acceptance.
          </p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-3 rounded-xl border border-[#f0c8c8] bg-[#fdf1f0] px-4 py-3 text-sm text-[#8c2f22]"
        >
          <AlertCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-[#c0392b]" />
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={!canSubmit || busy}
        className="btn-primary flex h-[52px] w-full gap-3 px-6 text-[16px] disabled:cursor-not-allowed sm:ml-auto sm:h-12 sm:w-fit"
      >
        {busy ? <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" /> : null}
        {busy ? 'Confirming…' : 'Sign and accept'}
      </button>
      {!canSubmit && todoLine && (
        <p className="mt-2 text-center text-xs text-[#6b7280] sm:text-right">
          {todoLine.charAt(0).toUpperCase() + todoLine.slice(1)} to continue.
        </p>
      )}
    </main>
  );
};

/** Signed: the residential "You're all set", for a property. */
const BidDone = ({ bid, done }: { bid: Loaded; done: Done }) => {
  const propertyName = bid.data.property.name.trim() || 'The property';
  const paymentTerms = bid.data.bid.paymentTerms.trim() || TERM_DEFAULTS.paymentTerms;
  return (
    <main className={QUOTE_COLUMN}>
      <div className="rounded-[12px] border border-[#bfe7c6] bg-[#f3fbf5] px-6 py-9 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#bfe7c6] bg-white">
          <Check aria-hidden="true" className="h-7 w-7 text-[#1d7a33]" strokeWidth={3} />
        </div>
        <h1 className="text-[26px] font-[550] leading-tight tracking-[-0.02em] sm:text-[28px]">
          {done.already ? 'Already accepted' : 'You’re all set'}
        </h1>
        {done.plan && (
          <p className="mt-2 text-lg font-semibold">
            {propertyName} is signed up for <span className="text-[#0f4d80]">{serviceWords(done.plan)}</span>
            {done.total > 0 ? `, ${moneyOrBlank(done.total)}/month` : ''}.
          </p>
        )}
        {done.already ? (
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-[#374151]">
            This proposal was already accepted, so nothing new was recorded. Questions? Call or text {PHONE_DISPLAY}.
          </p>
        ) : (
          <>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[#374151]">
              We’ll call to confirm your start date and set up the visit schedule. You’re invoiced monthly in arrears,{' '}
              {t(paymentTerms)}.
            </p>
            <p className="mt-5 text-sm text-[#6b7280]">A copy is on its way to {done.email}.</p>
          </>
        )}
      </div>
    </main>
  );
};
