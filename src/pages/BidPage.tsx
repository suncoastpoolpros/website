import { useCallback, useEffect, useState, type Key, type ReactNode } from 'react';
import { AlertCircle, Download, LoaderCircle, Phone } from 'lucide-react';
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
import { classificationFor, CLASSIFICATION_DISCLAIMER } from '@/components/admin/commercialClassification';
import {
  COMMERCIAL_CONTINUITY,
  COMMERCIAL_EXCLUSIONS,
  COMMERCIAL_REPORTING,
  COMMERCIAL_SCOPE,
  LOG_MODELS,
} from '@/components/admin/commercialScope';
import {
  COMMERCIAL_DIFFERENCE,
  INSURANCE_OFFER,
  RESPONSE_TERMS,
  afterHoursTerm,
  bidValidityTerm,
  chemicalTerm,
  paymentTerm,
  repairThresholdTerm,
  termAndRenewalTerm,
} from '@/components/admin/commercialTerms';
import {
  ACCEPTANCE_TEXT,
  BETWEEN_VISITS_BODY,
  BETWEEN_VISITS_HEAD,
  BODIES_INTRO,
  CLASSIFICATION_INTRO,
  EXCLUDED_INTRO,
  RECEIVE_INTRO,
  SUMMARY_NOTE,
  bidTotals,
  bodyMetaParts,
  contactLine,
  dailyServiceNote,
  insuranceLines,
  isPriced,
  moneyOrBlank,
  num,
  readStoredBid,
} from '@/components/admin/commercialBid';

/*
 * /bid-1015-k7m2p9x: a commercial bid's VIEW-ONLY link (public/_redirects
 * rewrites every /bid-* to the prerendered /bid/ page, which reads the token
 * out of the path).
 *
 * Made for the way a commercial bid is bought: the manager forwards it to the
 * board, the board reads it on whatever screen they have, and whoever holds
 * the authority prints the full PDF, signs it and sends it back. So the page
 * shows the bid in the PDF's own order (the facts first, the price after) and
 * offers that PDF, rebuilt from the same stored bid, at the top and at the
 * end. NOTHING HERE ACCEPTS: there is no plan to pick and no signature.
 *
 * The same letterhead, column and type as the residential quote page. Every
 * line of wording comes from the modules the PDF prints from, through
 * plainDashes (no em or en dashes reach a customer).
 */

type Loaded = { number: number | null; dateLabel: string; data: CommercialData; business: BusinessProfile };
type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; retry: boolean }
  | { kind: 'ready'; bid: Loaded };

const INK = 'text-quote-ink';
const MUTED = 'text-quote-muted';
const H2 = `text-quote-heading font-semibold leading-tight tracking-[-0.02em] ${INK} sm:text-quote-heading-desktop`;
const t = (s: string) => plainDashes(s);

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
      'A commercial pool service proposal from Suncoast Pool Pros: the scope, the price at each service frequency, and the full proposal to download, print and sign.',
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
      {bid && <BidBody bid={bid} pdfState={pdfState} onDownload={downloadPdf} />}
    </div>
  );
};

const BidBody = ({
  bid,
  pdfState,
  onDownload,
}: {
  bid: Loaded;
  pdfState: 'idle' | 'working' | 'error';
  onDownload: () => void;
}) => {
  const { property, bodies, bid: terms } = bid.data;
  const classification = classificationFor(property.classification);
  const exclusions = terms.exclusions.length ? terms.exclusions : COMMERCIAL_EXCLUSIONS;
  const totals = bidTotals(bodies);
  const anyPriced = bodies.some(isPriced);
  const recommended = terms.logModel === 'daily' ? 'daily' : 'audited';
  // As the PDF: the audited log has no price of its own (it is whichever
  // frequency the board picks), so it shows the middle option and says so.
  const auditedHeadline = totals.thrice || totals.fivex || totals.twice;
  const insurance = insuranceLines(bid.business);
  const name = property.name.trim();
  const preparedFor = [
    contactLine(property),
    property.managementCompany.trim() ? `c/o ${property.managementCompany.trim()}` : '',
    property.address.trim(),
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
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            {FREQUENCIES.map((f) => (
              <div key={f.field} className="rounded-[10px] bg-white px-4 py-3.5 shadow-[0_0_0_1px_rgba(16,24,40,0.06)]">
                <dt className={`text-quote-small ${MUTED}`}>{f.label}</dt>
                <dd className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-quote-ink">
                  {moneyOrBlank(totals[f.total]) ? (
                    <>
                      {moneyOrBlank(totals[f.total])}{' '}
                      <span className={`text-quote-small font-normal ${MUTED}`}>per month</span>
                    </>
                  ) : (
                    <span className={`text-quote-body font-normal ${MUTED}`}>Not offered</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className={`mt-4 text-quote-small ${MUTED}`}>{t(SUMMARY_NOTE)} The breakdown by body of water is under Pricing.</p>
        </section>
      )}

      {/* 3. The facts, in the PDF's order. */}
      {classification && (
        <Section id="bid-law" title="Your pool under Florida law" intro={CLASSIFICATION_INTRO}>
          <p className="font-semibold">{t(classification.status)}</p>
          <p className={`mt-2 ${MUTED}`}>
            {t(classification.label)}
            {property.unitCount.trim() ? `, ${property.unitCount.trim()} units` : ''}. {t(classification.test)}.
          </p>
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
              {bodyMetaParts(b).length > 0 && <p className={`text-quote-small ${MUTED}`}>{bodyMetaParts(b).join(' · ')}</p>}
              {(b.filter.trim() || b.feeders.trim()) && (
                <p className={`text-quote-small ${MUTED}`}>{[b.filter.trim(), b.feeders.trim()].filter(Boolean).join(' · ')}</p>
              )}
              {b.notes.trim() && <p className={`text-quote-small ${MUTED}`}>{t(b.notes.trim())}</p>}
            </li>
          ))}
        </ul>
      </Section>

      {COMMERCIAL_SCOPE.map((g, i) => (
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
          <p className="font-semibold">{t(BETWEEN_VISITS_HEAD)}</p>
          <p className="mt-2">{t(BETWEEN_VISITS_BODY)}</p>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {LOG_MODELS.map((m) => {
            const isRec = m.key === recommended;
            const price = m.key === 'daily' ? totals.daily : auditedHeadline;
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
                      {m.key === 'daily' ? ' per month' : ' per month at three visits weekly'}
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

      <Section id="bid-receive" title="What you receive" intro={RECEIVE_INTRO}>
        <Bullets items={COMMERCIAL_REPORTING} />
      </Section>

      <Section id="bid-different" title="Why this proposal is different">
        <Bullets items={COMMERCIAL_DIFFERENCE} />
        <p className="mt-4">{t(COMMERCIAL_CONTINUITY)}</p>
      </Section>

      <Section id="bid-response" title="Response and escalation">
        <Bullets items={RESPONSE_TERMS} />
        {repairThresholdTerm(terms.repairThreshold) && <p className="mt-4">{t(repairThresholdTerm(terms.repairThreshold))}</p>}
      </Section>

      <Section id="bid-excluded" title="Not included" intro={EXCLUDED_INTRO}>
        <Bullets items={exclusions} />
      </Section>

      <Section id="bid-pricing" title="Pricing">
        <div className="overflow-hidden rounded-[12px] border border-[#e3e8ef]">
          <table className="w-full table-fixed text-left">
            <colgroup>
              <col />
              <col className="w-[22%] sm:w-[17%]" />
              <col className="w-[22%] sm:w-[17%]" />
              <col className="w-[22%] sm:w-[17%]" />
            </colgroup>
            <thead className={`bg-[#f6f8fb] text-quote-caption font-semibold ${MUTED}`}>
              <tr>
                <th scope="col" className="px-3 py-2.5 sm:px-4">
                  Body of water
                </th>
                {FREQUENCIES.map((f) => (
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
                    {bodyMetaParts(b).length > 0 && (
                      <span className={`hidden text-quote-caption sm:block ${MUTED}`}>{bodyMetaParts(b).join(' · ')}</span>
                    )}
                  </th>
                  {FREQUENCIES.map((f) => (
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
                {FREQUENCIES.map((f) => (
                  <td key={f.field} className="px-1.5 py-3 text-right sm:px-4">
                    <Price n={totals[f.total]} strong />
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        {totals.daily > 0 && (
          <p className={`mt-3 text-quote-small ${MUTED}`}>{t(dailyServiceNote(moneyOrBlank(totals.daily)))}</p>
        )}
        <div className="mt-5 space-y-3">
          <p>{t(chemicalTerm(terms.chemicalBandPct))}</p>
          {afterHoursTerm(terms.afterHoursMultiplier) && <p>{t(afterHoursTerm(terms.afterHoursMultiplier))}</p>}
          <p>{t(paymentTerm(terms.paymentTerms))}</p>
        </div>
      </Section>

      <Section id="bid-insurance" title="Insurance, licensing and certification">
        {insurance.length > 0 && (
          <div className="mb-4">
            <Bullets items={insurance} />
          </div>
        )}
        <p>{t(INSURANCE_OFFER)}</p>
      </Section>

      <Section id="bid-terms" title="Terms">
        <div className="space-y-3">
          <p>{t(termAndRenewalTerm(terms.termMonths, terms.noticeDays, terms.escalatorPct))}</p>
          <p>{t(bidValidityTerm(terms.bidValidDays))}</p>
        </div>
      </Section>

      {/* 4. How to accept: the signed PDF, never a tap on this page. */}
      <section aria-labelledby="bid-accept" className="mt-12 rounded-[12px] border border-[#d4e6f4] bg-[#f1f7fc] p-5 sm:mt-14 sm:p-7">
        <h2 id="bid-accept" className={H2}>
          To accept this proposal
        </h2>
        <p className="mt-3">Download the full proposal and print it. {t(ACCEPTANCE_TEXT)}</p>
        <button
          type="button"
          onClick={onDownload}
          disabled={pdfState === 'working'}
          className="btn-primary btn-primary-lg mt-5 w-full gap-2.5 disabled:cursor-wait sm:w-auto sm:px-7"
        >
          {/* shrink-0: on a phone the label fills the button, and flex would
              otherwise squeeze the icon to a dot. */}
          {pdfState === 'working' ? (
            <LoaderCircle aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin" />
          ) : (
            <Download aria-hidden="true" className="h-5 w-5 shrink-0" />
          )}
          {pdfState === 'working' ? 'Preparing the PDF…' : 'Download the full proposal (PDF)'}
        </button>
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
