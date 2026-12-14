import { useState, type Key, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Info } from "lucide-react";
import { DownloadProposalButton, QUOTE_COLUMN, QUOTE_FOCUS } from "@/components/quote/QuoteHeader";
import { AskQuestion, type AskResult, type ReplyMethod } from "@/components/quote/AskQuestion";
import { jobAssurances, jobKindOf, showsExtrasTable } from "@/components/admin/jobKinds";
import { benefitsFootnote, GUARANTEE_BENEFIT, includedBenefits } from "@/components/admin/proposalBenefits";
import {
  EXTRAS_COL_THEIRS,
  EXTRAS_COL_YOURS,
  EXTRAS_INCLUDED_LABEL,
  EXTRAS_NOTE,
  extrasIntroFor,
  includedExtras,
} from "@/components/admin/includedExtras";
import { sanitizationLabel } from "@/components/admin/sanitization";
import { filterTypeLabel } from "@/components/admin/filterService";
import { scopeHeading, serviceLineOf } from "@/components/admin/scopeTemplates";
import { currentTagline } from "@/components/admin/tierPresets";
import {
  annualSaving,
  billedOnceTotal,
  firstMonthLine,
  firstMonthOfferOf,
  firstMonthPrice,
  firstMonthYearlyNote,
  formatMoney,
  monthlyEquivalent,
  parseDisplayPrice,
  parseScope,
  plainDashes,
  planRowName,
  readAddOn,
  type ScopeBlock,
  type ScopeBullet,
} from "@/lib/quotePage";

/*
 * The customer's quote, on one page: who it is for, the guarantee, what they
 * get, the price with Accept and Decline, then the detail behind two
 * disclosures.
 *
 * This is the page's <main> only. The white page and the letterhead belong to
 * ApprovePage, which keeps them mounted through every screen of a quote.
 *
 * Accepting here still accepts nothing: it carries the chosen option to the
 * start-date and signature screen (ApprovePage step 2). Every word of
 * customer data comes from the stored quote; the copy that is not data comes
 * from the same modules the PDF uses. No em or en dashes reach the customer:
 * everything printed passes through plainDashes.
 */

type Tier = {
  name: string;
  price: string;
  priceNote?: string;
  billingNote?: string;
  tagline: string;
  recommended?: boolean;
  /** The plan's own terms, shown on the sign screen. */
  finePrint?: string;
  /** The plan's list; items from `sharedCount` on are what this plan adds. */
  includes?: string[];
  sharedCount?: number;
};

export type QuoteView = {
  number?: number | null;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string | null;
  customerAddress?: string | null;
  expiresAt: string;
  pricingStale?: boolean;
  pool: Record<string, unknown>;
  proposal: {
    tiers?: Tier[];
    price?: string;
    scope?: string;
    includeBenefits?: boolean;
    jobKind?: string;
    cadence?: string;
    pricingMode?: string;
    addOns?: Array<{ label?: string; price?: string }>;
    priceConditions?: string;
    addressTo?: string;
    scopeTitle?: string;
    serviceLine?: string;
    /** The door hanger's first-month offer ({ percentOff, code }); read through firstMonthOfferOf. */
    firstMonthOffer?: unknown;
  };
};

type Props = {
  quote: QuoteView;
  /** "Weekly service", "One-time cleanup": the pricing heading and the plan
   *  recorded for a single-price acceptance. */
  serviceName: string;
  /** "December 31, 2026". */
  heldUntil: string;
  /** The plan chosen on a previous visit to the sign screen, if any. */
  initialPlan: string;
  onAccept: (plan: string) => void;
  onDecline: () => void;
  /** "December 1, 2026" when they have declined: a note above the buttons
   *  says so and Decline is hidden. Accepting still works. */
  declinedOn: string | null;
  onDownload: () => void;
  pdfState: "idle" | "working" | "error";
  /** Send a question from the box at the foot of the page. */
  onAsk: (question: string, method: ReplyMethod, contact: string) => Promise<AskResult>;
};

const str = (v: unknown): string => (v === null || v === undefined ? "" : plainDashes(String(v).trim()));

/** A list line ends like a sentence. */
const sentence = (s: string): string => (/[.!?]$/.test(s) ? s : `${s}.`);

// Design tokens, as classes.
const INK = "text-quote-ink";
const MUTED = "text-quote-muted";
const H2 = `text-quote-heading font-semibold leading-tight tracking-[-0.02em] ${INK} sm:text-quote-heading-desktop`;
const FOCUS = QUOTE_FOCUS;
// Inline links in a sentence: padding stretches the tap target to 44px and the
// negative margin keeps the line where it was.
const INLINE_LINK = `-my-3 inline-block rounded-sm py-3 font-semibold ${INK} underline decoration-[#c3cad4] decoration-1 underline-offset-[3px] hover:decoration-[#0a1628] ${FOCUS}`;

// ── Pieces ───────────────────────────────────────────────────────────────

const ShieldMark = () => (
  <svg viewBox="0 0 26 29" width={26} height={29} aria-hidden="true" className="h-[29px] w-[26px] shrink-0">
    <path d="M13 0 0 4.8v8.9C0 21.2 5.5 27 13 29c7.5-2 13-7.8 13-15.3V4.8L13 0Z" fill="#12a65a" />
    <path
      d="m8 14.6 3.4 3.4 6.8-7"
      fill="none"
      stroke="#fff"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Dot = () => (
  <span aria-hidden="true" className="mt-[0.62em] h-[5px] w-[5px] shrink-0 rounded-full bg-[#9aa4b2]" />
);

// `key` declared so the list can pass it (custom components reject it otherwise).
const ScopeItem = ({ item }: { item: ScopeBullet; key?: Key }) => (
  <li className="flex gap-3">
    <Dot />
    <span className="min-w-0">
      {item.kind === "strong" && <span className={`font-semibold ${INK}`}>{item.text}</span>}
      {item.kind === "plain" && item.text}
      {item.kind === "split" && (
        <>
          <span className={`font-semibold ${INK}`}>{item.lead}</span> <span className={MUTED}>{item.rest}</span>
        </>
      )}
    </span>
  </li>
);

/** The scope's paragraphs and lists, in the order written. */
const ScopeBody = ({ blocks }: { blocks: ScopeBlock[] }) => (
  <>
    {blocks.map((b, i) => {
      const prev = blocks[i - 1];
      // 24px before a paragraph that follows a list (the closing line), 16px
      // before a list, 12px between paragraphs.
      const gap = !prev ? "" : b.kind === "p" ? (prev.kind === "ul" ? "mt-6" : "mt-3") : "mt-4";
      // A short line ending in a colon, straight above a list, names that
      // list: the second template on a two-job quote ("Weekly pool cleaning
      // service:"). It is set as a sub-heading, without the colon.
      if (b.kind === "p" && blocks[i + 1]?.kind === "ul" && /:$/.test(b.text) && b.text.length <= 80)
        return (
          <h3 key={i} className={`${prev ? "mt-8" : ""} text-quote-body font-semibold tracking-[-0.01em] ${INK}`}>
            {b.text.replace(/:$/, "")}
          </h3>
        );
      return b.kind === "p" ? (
        <p key={i} className={gap}>
          {b.text}
        </p>
      ) : (
        <ul key={i} className={`${gap} space-y-3.5`}>
          {b.items.map((item, j) => (
            <ScopeItem key={j} item={item} />
          ))}
        </ul>
      );
    })}
  </>
);

const Disclosure = ({ summary, children }: { summary: string; children: ReactNode }) => (
  <details className="group border-b border-[#dde3ea] last:border-b-0">
    <summary
      className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-4 text-quote-body font-semibold ${INK} sm:px-6 [&::-webkit-details-marker]:hidden ${FOCUS}`}
    >
      {summary}
      <ChevronDown
        aria-hidden="true"
        className={`h-5 w-5 shrink-0 ${MUTED} transition-transform duration-200 group-open:rotate-180`}
      />
    </summary>
    <div className="px-[18px] pb-6 sm:px-6">{children}</div>
  </details>
);

// ── Page ─────────────────────────────────────────────────────────────────

export const QuoteProposalPage = ({
  quote,
  serviceName,
  heldUntil,
  initialPlan,
  onAccept,
  onDecline,
  declinedOn,
  onDownload,
  pdfState,
  onAsk,
}: Props) => {
  const { pool, proposal } = quote;
  const kind = jobKindOf(proposal.jobKind);
  const recurring = kind === "recurring";
  const filter = {
    type: String(pool.filterType ?? "").trim(),
    included: pool.filterServiceIncluded === "yes" || pool.filterServiceIncluded === true,
  };
  const sanitization = String(pool.sanitization ?? "").trim();
  const tiers = proposal.pricingMode === "tiers" ? (proposal.tiers ?? []).filter((t) => t.name?.trim()) : [];
  const [selected, setSelected] = useState(
    tiers.some((t) => t.name === initialPlan) ? initialPlan : (tiers[0]?.name ?? ""),
  );

  // Who it is for. "Address this proposal to" when the quote has it (blank
  // means the number alone); a quote from before the field, the first name.
  const name = quote.customerName.trim();
  const addressTo = str(proposal.addressTo ?? name.split(/\s+/)[0] ?? "");
  const number = quote.number ?? null;
  const title = addressTo ? `Proposal for ${addressTo}` : number ? `Proposal #${number}` : "Your proposal";
  // "Proposal #N" over the h1, when the h1 is the customer's name.
  const eyebrow = Boolean(addressTo && number);

  const address = str(quote.customerAddress);
  const contactLines = [name, address, str(quote.customerEmail), str(quote.customerPhone)].filter(Boolean);
  const dims = [
    str(pool.length) && `${str(pool.length)} ft L`,
    str(pool.width) && `${str(pool.width)} ft W`,
    str(pool.avgDepth) && `${str(pool.avgDepth)} ft avg`,
  ]
    .filter(Boolean)
    .join(" × ");
  const poolRows = (
    [
      ["Sanitization", sanitizationLabel(sanitization)],
      ["Filter", [filterTypeLabel(filter.type), str(pool.filter)].filter(Boolean).join(", ")],
      ["Volume", str(pool.gallons) && `${str(pool.gallons)} gallons`],
      ["Dimensions", dims],
      ["Shape", str(pool.shape)],
      ["Pump", str(pool.pump)],
      ["Heater", str(pool.heater)],
      ["Notes", str(pool.equipmentNotes)],
    ] as Array<[string, string]>
  ).filter(([, v]) => v !== "");

  const heading = scopeHeading(proposal);
  const scope = parseScope(heading.body);
  const note = str(proposal.priceConditions);

  // The disclosures. The Difference panel follows the admin toggle, which a
  // two-plan quote always has on (it defines what both plans include).
  const showsPanel = proposal.includeBenefits !== false || tiers.length > 0;
  const difference = (
    showsPanel
      ? recurring
        ? includedBenefits(filter, sanitization).filter((b) => b !== GUARANTEE_BENEFIT)
        : jobAssurances(kind)
      : []
  ).map((b) => sentence(plainDashes(b)));
  const extras = showsPanel && showsExtrasTable(kind) ? includedExtras(filter, sanitization) : [];
  const footnote = recurring && !filter.included ? plainDashes(benefitsFootnote(filter)) : "";

  // Prices.
  const regularMonthly =
    tiers
      .map((t) => (billedOnceTotal(t) === null ? parseDisplayPrice(t.price, true).value : null))
      .find((v) => v !== null) ?? null;
  const addOns = (proposal.addOns ?? [])
    .map(readAddOn)
    .map((a) => ({ name: plainDashes(a.name), price: plainDashes(a.price) }))
    .filter((a) => a.name || a.price);
  const single = parseDisplayPrice(proposal.price, recurring);
  // The door hanger offer: the first month on a monthly price (never a yearly plan).
  const offer = firstMonthOfferOf(proposal);
  const singleFirstMonth = firstMonthPrice(offer, proposal.price, false);
  // "$2,400 or $185/mo" is not one amount, so it is not "billed monthly" or
  // "one-time" either: it is shown as typed, under a neutral label.
  const singleLabel = single.value === null ? "Your price" : recurring ? "Billed monthly" : "One-time price";
  const commitment = recurring ? "No contract · cancel anytime" : "No ongoing commitment";

  const accept = () => onAccept(tiers.length ? selected : serviceName);

  return (
    <main className={`${QUOTE_COLUMN} text-quote-body leading-[1.55]`}>
      {/* 1. Who it is for */}
      <section aria-labelledby="qp-title">
        {/* Eyebrow and h1 on the left, the download button on the right.
            From 640px the button spans both rows, its top level with the
            eyebrow's. On a phone it is a small chip on the eyebrow line, so
            the h1 gets the full width, and the eyebrow sits as far above the
            h1 as the subtitle sits below it (24px). The chip's -5px margins
            keep its 30px from making the eyebrow line taller, so that 24px is
            measured from the eyebrow itself. With no eyebrow, the button
            stays beside the h1. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:items-start">
          {eyebrow && (
            <p className="col-start-1 row-start-1 text-quote-caption font-semibold uppercase tracking-[0.1em] text-quote-muted">
              Proposal #{number}
            </p>
          )}
          <h1
            id="qp-title"
            className={`min-w-0 break-words text-quote-title font-semibold leading-[1.15] tracking-[-0.03em] ${INK} sm:text-quote-title-desktop ${
              eyebrow ? "col-span-2 row-start-2 mt-6 sm:col-span-1 sm:mt-2" : "col-start-1 row-start-1"
            }`}
          >
            {title}
          </h1>
          <DownloadProposalButton
            onDownload={onDownload}
            pdfState={pdfState}
            className={`col-start-2 row-start-1 -my-[5px] justify-self-end ${eyebrow ? "sm:row-span-2" : ""} sm:my-0 sm:self-start`}
          />
        </div>
        <p className={`mt-6 text-quote-body ${MUTED} sm:mt-2`}>{plainDashes(serviceLineOf(proposal))}</p>
        {pdfState === "error" && (
          <p role="alert" className="mt-2 text-quote-caption text-[#b42318]">
            Couldn&rsquo;t build the PDF. It&rsquo;s also attached to the email we sent you.
          </p>
        )}

        {(contactLines.length > 0 || poolRows.length > 0) && (
          <div className="mt-6 flex flex-col gap-6 sm:mt-12 sm:flex-row sm:justify-between sm:gap-10">
            {contactLines.length > 0 && (
              <address className="min-w-0 not-italic">
                {contactLines.map((l, i) => (
                  <span key={i} className={`block break-words ${i === 0 && name ? "font-semibold" : ""}`}>
                    {l}
                  </span>
                ))}
              </address>
            )}
            {poolRows.length > 0 && (
              <dl className="grid shrink-0 grid-cols-[auto_1fr] gap-x-10 text-quote-body sm:max-w-[360px]">
                {poolRows.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className={MUTED}>{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </section>

      {/* 2. The guarantee: recurring service only. */}
      {recurring && (
        <section
          aria-labelledby="qp-guarantee"
          className="mt-12 rounded-[12px] border-[1.5px] border-[#8fd3ad] bg-[#fafdfb] px-5 pb-[22px] pt-6 sm:px-8 sm:py-7 sm:text-center"
        >
          {/* Phones: everything starts at one left edge, the checks in one
              column under a hairline, with green ticks. From 640px: centred,
              14px between the headline, the sentence and the row of checks. */}
          <div className="flex items-center gap-2.5 sm:justify-center">
            <ShieldMark />
            <h2 id="qp-guarantee" className={`text-quote-heading font-semibold leading-snug ${INK} sm:text-quote-heading-desktop`}>
              Our satisfaction guarantee
            </h2>
          </div>
          <p className="mt-2.5 text-quote-body sm:mt-[14px]">
            <span className={MUTED}>If you're not happy in your first two weeks,</span>{" "}
            <span className={`font-semibold ${INK}`}>we refund every penny.</span>
          </p>
          <ul
            className={`mt-[14px] grid gap-[9px] border-t border-[#e5e8ec] pt-[14px] text-quote-body ${MUTED} sm:flex sm:justify-center sm:gap-x-7 sm:border-0 sm:pt-0`}
          >
            {["All chemicals included", "No contract", "Photo reports"].map((c) => (
              <li key={c} className="flex items-center gap-1.5 sm:justify-center">
                <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[#12a65a] sm:text-quote-muted" strokeWidth={2.75} />
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* No guarantee box (one-time and repair work): a rule in its place, so
          the customer details do not run straight into the scope heading. */}
      {!recurring && (scope.length > 0 || note) && (
        <hr aria-hidden="true" className="mt-12 border-0 border-t border-[#e6e9ee]" />
      )}

      {/* 3. What is included, under the scope's Name */}
      {(scope.length > 0 || note) && (
        <section aria-labelledby="qp-scope" className="mt-12">
          <h2 id="qp-scope" className={`${H2} mb-6`}>
            {plainDashes(heading.title)}
          </h2>
          <ScopeBody blocks={scope} />
          {note && (
            <div
              className={`${scope.length ? "mt-6" : ""} flex gap-3 rounded-[12px] border border-[#e3e8ef] bg-[#f6f8fb] px-4 py-3.5 text-quote-body sm:px-5`}
            >
              <Info aria-hidden="true" className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${MUTED}`} />
              <p>
                <span className="font-semibold">Please note:</span> {note}
              </p>
            </div>
          )}
        </section>
      )}

      {/* 4. Pricing. No rule above it on a phone, the gap does that job. */}
      <section aria-labelledby="qp-price" className="mt-12 sm:border-t sm:border-[#e6e9ee] sm:pt-12">
        <h2 id="qp-price" className={H2}>
          {serviceName}
        </h2>
        {heldUntil && (
          <p className={`mt-2 text-quote-small ${MUTED}`}>Pricing held until {heldUntil}.</p>
        )}

        {tiers.length > 0 ? (
          <fieldset className="mt-6 divide-y-[1.5px] divide-[#d5e3f0] overflow-hidden rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc]">
            <legend className="sr-only">Choose how you&rsquo;d like to pay</legend>
            {tiers.map((t) => {
              const total = billedOnceTotal(t);
              const typed = parseDisplayPrice(t.price, recurring);
              // A yearly plan shows its monthly equivalent, worked out from
              // the total actually billed.
              const perMonth = total !== null ? monthlyEquivalent(total) : null;
              const amount = perMonth !== null ? formatMoney(perMonth) : plainDashes(typed.amount);
              const unit = perMonth !== null ? "/month" : typed.unit;
              const saving = total !== null ? annualSaving(total, regularMonthly) : null;
              const firstMonth = firstMonthPrice(offer, t.price, total !== null);
              const on = selected === t.name;
              const detail =
                total !== null
                  ? [saving, `${formatMoney(total)} billed once, up front`].filter(Boolean).join(" · ")
                  : recurring
                    ? commitment
                    : plainDashes(currentTagline(t.tagline));
              /*
               * What else the yearly plan promises, from its own list: the
               * PDF card prints "20% off equipment upgrade labor" and "Cancel
               * any time, unused months refunded", and the page was the one
               * place that left them out. The free month and the single
               * payment are already the line above, so they are not repeated.
               * Read from the quote, so an older quote shows what IT promised.
               */
              const extras =
                total !== null && Array.isArray(t.includes)
                  ? t.includes
                      .slice(Math.max(0, t.sharedCount ?? t.includes.length))
                      .filter((x) => x.trim() && !/month free|months? free|12th month|one payment|billed once/i.test(x))
                      .map((x) => plainDashes(x.trim()))
                  : [];
              return (
                <label
                  key={t.name}
                  className={`flex cursor-pointer items-center gap-3.5 px-4 py-4 transition-colors sm:gap-4 sm:px-6 sm:py-5 ${
                    on ? "bg-white" : "hover:bg-[#eef4fa]"
                  } has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[#1669AE]`}
                >
                  <input
                    type="radio"
                    name="qp-plan"
                    value={t.name}
                    checked={on}
                    onChange={() => setSelected(t.name)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                      on ? "border-[#1669AE]" : "border-[#9fb3c8]"
                    }`}
                  >
                    {on && <span className="h-2.5 w-2.5 rounded-full bg-[#1669AE]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{plainDashes(planRowName(t.name, total !== null))}</span>
                    {offer && firstMonth !== null && (
                      <span className="block text-quote-small font-semibold text-[#1669AE]">
                        {firstMonthLine(offer, firstMonth)}
                      </span>
                    )}
                    {detail && <span className={`block text-quote-small ${MUTED}`}>{detail}</span>}
                    {extras.length > 0 && (
                      <span className={`block text-quote-small ${MUTED}`}>{extras.join(" · ")}</span>
                    )}
                    {/* A yearly plan on an offer quote: the offer is for
                        monthly billing, said here so it isn't read as missing. */}
                    {offer && total !== null && (
                      <span className={`block text-quote-small ${MUTED}`}>{firstMonthYearlyNote(offer)}.</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    {perMonth !== null && regularMonthly !== null && perMonth < regularMonthly && (
                      <span className={`mr-2 hidden text-quote-body ${MUTED} line-through sm:inline`}>
                        {formatMoney(regularMonthly)}
                      </span>
                    )}
                    <span className="text-quote-heading font-semibold tracking-[-0.02em] sm:text-quote-heading-desktop">{amount}</span>
                    {unit && <span className={`${unit.startsWith("/") ? "" : "ml-1.5"} text-quote-small ${MUTED}`}>{unit}</span>}
                  </span>
                </label>
              );
            })}
          </fieldset>
        ) : (
          <div className="mt-6 rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc] px-[18px] pb-5 pt-[22px] text-center sm:flex sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-6 sm:px-7 sm:py-6 sm:text-left">
            {/* Phones: the price centred, the commitment under it. From 640px
                the sides swap: the commitment on the left, and the price block
                right-aligned on the right, so the price ends straight above
                "Choose my start date". */}
            {single.amount ? (
              <>
                <div className="min-w-0 sm:text-right">
                  <p className={`text-quote-small ${MUTED}`}>{singleLabel}</p>
                  <p className="mt-1 break-words tabular-nums">
                    <span
                      className={`font-semibold tracking-[-0.03em] ${
                        single.value === null
                          ? "text-quote-title leading-tight"
                          : "text-quote-price leading-none sm:text-quote-price-desktop"
                      }`}
                    >
                      {plainDashes(single.amount)}
                    </span>
                    {/* "One-time price" above it already says so: no second "one-time". */}
                    {single.unit && single.unit !== "one-time" && (
                      <span className={`${single.unit.startsWith("/") ? "ml-0.5" : "ml-2"} text-quote-body ${MUTED}`}>
                        {single.unit}
                      </span>
                    )}
                  </p>
                  {offer && singleFirstMonth !== null && (
                    <p className="mt-1.5 text-quote-small font-semibold text-[#1669AE]">
                      {firstMonthLine(offer, singleFirstMonth)}
                    </p>
                  )}
                </div>
                <p className={`mt-2.5 text-quote-small ${MUTED} sm:mt-0 sm:shrink-0`}>{commitment}</p>
              </>
            ) : (
              <p>Your price is in the proposal attached to your email.</p>
            )}
          </div>
        )}

        {addOns.length > 0 && (
          <div className="mt-6">
            <h3 className="text-quote-body font-semibold">Optional add-ons, priced separately</h3>
            <ul className="mt-2 divide-y divide-[#e6e9ee] border-y border-[#e6e9ee]">
              {addOns.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-4 py-2.5 text-quote-body">
                  <span className="min-w-0 break-words">{a.name}</span>
                  {a.price && <span className="shrink-0 font-semibold tabular-nums">{a.price}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Phones, top to bottom: Accept (full width), "Have a question
            first?", then Decline as a quiet text link. From 640px: Decline
            (outlined) beside Accept on the right, the question line under
            both. One Decline button styled per width, so its name is
            "Decline this proposal" once, and the decline sheet hands focus
            back to it ([data-decline-trigger]). Each visible label starts its
            button's accessible name, so a voice command for the words on
            screen still finds it. */}
        {declinedOn && (
          <p className={`mt-6 text-center text-quote-small ${MUTED} sm:text-right`}>
            You declined this proposal on {declinedOn}.
          </p>
        )}
        <div
          className={`${declinedOn ? "mt-3" : "mt-6"} flex flex-col gap-3 sm:grid sm:grid-cols-[auto_auto] sm:items-center sm:justify-end`}
        >
          <button
            type="button"
            onClick={accept}
            className="btn-primary order-1 h-12 w-full gap-2 px-6 sm:col-start-2 sm:row-start-1 sm:w-auto"
          >
            {recurring ? "Choose my start date" : "Get started"}
            <span className="sr-only"> and accept this proposal</span>
            <ArrowRight
              aria-hidden="true"
              className="h-[18px] w-[18px]"
              strokeWidth={2.25}
            />
          </button>
          {/* For the customer who is nearly there but has one question: straight
              to the box at the foot of the page. */}
          <p className={`order-2 text-center text-quote-small ${MUTED} sm:col-span-2 sm:row-start-2 sm:text-right`}>
            Have a question first?{" "}
            <a
              href="#qp-ask"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("qp-ask")?.scrollIntoView({ behavior: "smooth", block: "start" });
                window.setTimeout(() => document.querySelector<HTMLTextAreaElement>("#qp-ask textarea")?.focus({ preventScroll: true }), 450);
              }}
              className={INLINE_LINK}
            >
              Ask us here
            </a>
          </p>
          {!declinedOn && (
            <button
              type="button"
              onClick={onDecline}
              data-decline-trigger=""
              className={`order-3 mx-auto inline-flex min-h-11 items-center justify-center text-quote-small font-medium text-quote-muted underline decoration-[#c3ccd6] underline-offset-[3px] sm:col-start-1 sm:row-start-1 sm:mx-0 sm:h-12 sm:w-auto sm:rounded-[10px] sm:border sm:border-[#dfe4ea] sm:bg-white sm:px-[22px] sm:text-quote-body sm:font-semibold sm:text-quote-ink sm:no-underline sm:transition-colors sm:hover:border-[#c3ccd6] sm:hover:bg-[#f6f8fa] ${FOCUS}`}
            >
              Decline
              <span className="sr-only max-sm:not-sr-only max-sm:whitespace-pre"> this proposal</span>
            </button>
          )}
        </div>
      </section>

      {/* 5. The detail, behind two disclosures */}
      {(difference.length > 0 || extras.length > 0) && (
        <div className="mt-12 overflow-hidden rounded-[12px] border border-[#dde3ea]">
          {difference.length > 0 && (
            <Disclosure summary={recurring ? "See what makes us different" : "See how this quote works"}>
              <ul className="space-y-2.5">
                {difference.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <Dot />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              {footnote && <p className={`mt-4 text-quote-caption ${MUTED}`}>{footnote}</p>}
            </Disclosure>
          )}
          {extras.length > 0 && (
            <Disclosure summary="What others leave out of the price">
              <p>{plainDashes(extrasIntroFor(filter.included))}</p>
              <div
                aria-hidden="true"
                className={`mt-4 hidden justify-end gap-6 pb-2 text-quote-caption uppercase tracking-wider ${MUTED} sm:flex`}
              >
                {/* One line each: at 13px "Others charge" is a touch wider than its column. */}
                <span className="w-28 whitespace-nowrap text-right">{EXTRAS_COL_THEIRS}</span>
                <span className="w-24 whitespace-nowrap text-right">{EXTRAS_COL_YOURS}</span>
              </div>
              <ul className="mt-4 divide-y divide-[#e6e9ee] border-y border-[#e6e9ee] sm:mt-0">
                {extras.map((x) => (
                  <li key={x.label} className="py-3 sm:flex sm:items-center sm:gap-6">
                    <span className="block min-w-0 sm:flex-1">
                      <span className="block font-semibold">{plainDashes(x.label)}</span>
                      <span className={`block text-quote-caption ${MUTED}`}>{plainDashes(x.basis)}</span>
                    </span>
                    <span className="mt-1.5 flex items-center justify-between gap-4 text-quote-body sm:contents">
                      <span className={`${MUTED} sm:w-28 sm:shrink-0 sm:text-right`}>
                        <span className="sm:sr-only">{EXTRAS_COL_THEIRS} </span>
                        <span className="line-through">{plainDashes(x.typical)}</span>
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-[#12a65a] sm:w-24 sm:shrink-0 sm:justify-end">
                        <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={3} />
                        {EXTRAS_INCLUDED_LABEL}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className={`mt-3 text-quote-caption ${MUTED}`}>{plainDashes(EXTRAS_NOTE)}</p>
            </Disclosure>
          )}
        </div>
      )}

      {/* 6. A question, asked here; or a call, text or email (inside the panel) */}
      <AskQuestion defaultPhone={str(quote.customerPhone)} defaultEmail={str(quote.customerEmail)} onAsk={onAsk} />
    </main>
  );
};
