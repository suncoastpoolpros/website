import { useState, type Key, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Info } from "lucide-react";
import { EMAIL_HREF, PHONE_DISPLAY, PHONE_HREF, SMS_HREF } from "@/lib/contact";
import { DownloadProposalButton, QUOTE_COLUMN, QUOTE_FOCUS } from "@/components/quote/QuoteHeader";
import { AskQuestion, type AskResult } from "@/components/quote/AskQuestion";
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
  /** The thank-you line once they have declined; replaces the Decline button. */
  declinedNote: ReactNode | null;
  onDownload: () => void;
  pdfState: "idle" | "working" | "error";
  /** Send a question from the box at the foot of the page. */
  onAsk: (question: string, replyTo: string) => Promise<AskResult>;
};

const str = (v: unknown): string => (v === null || v === undefined ? "" : plainDashes(String(v).trim()));

/** A list line ends like a sentence. */
const sentence = (s: string): string => (/[.!?]$/.test(s) ? s : `${s}.`);

// Design tokens, as classes.
const INK = "text-[#0a1628]";
const MUTED = "text-[#5b6472]";
const H2 = `text-[21px] font-[550] leading-tight tracking-[-0.02em] ${INK} sm:text-[23px]`;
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

const Tick = () => <Check aria-hidden="true" className={`h-4 w-4 shrink-0 ${INK}`} strokeWidth={2.75} />;

const Dot = () => (
  <span aria-hidden="true" className="mt-[0.62em] h-[5px] w-[5px] shrink-0 rounded-full bg-[#9aa4b2]" />
);

// `key` declared so the list can pass it (custom components reject it otherwise).
const ScopeItem = ({ item }: { item: ScopeBullet; key?: Key }) => (
  <li className="flex gap-3">
    <Dot />
    <span className="min-w-0">
      {item.kind === "strong" && <span className={`font-[550] ${INK}`}>{item.text}</span>}
      {item.kind === "plain" && item.text}
      {item.kind === "split" && (
        <>
          <span className={`font-[550] ${INK}`}>{item.lead}</span> <span className={MUTED}>{item.rest}</span>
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
      // 22px before a paragraph that follows a list (the closing line), 16px
      // before a list, 12px between paragraphs.
      const gap = !prev ? "" : b.kind === "p" ? (prev.kind === "ul" ? "mt-[22px]" : "mt-3") : "mt-4";
      // A short line ending in a colon, straight above a list, names that
      // list: the second template on a two-job quote ("Weekly pool cleaning
      // service:"). It is set as a sub-heading, without the colon.
      if (b.kind === "p" && blocks[i + 1]?.kind === "ul" && /:$/.test(b.text) && b.text.length <= 80)
        return (
          <h3 key={i} className={`${prev ? "mt-8" : ""} text-[17px] font-[550] tracking-[-0.01em] ${INK}`}>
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
      className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-4 text-[16px] font-[550] ${INK} sm:px-6 [&::-webkit-details-marker]:hidden ${FOCUS}`}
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
  declinedNote,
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
  // "$2,400 or $185/mo" is not one amount, so it is not "billed monthly" or
  // "one-time" either: it is shown as typed, under a neutral label.
  const singleLabel = single.value === null ? "Your price" : recurring ? "Billed monthly" : "One-time price";
  const commitment = recurring ? "No contract · cancel anytime" : "No ongoing commitment";

  const accept = () => onAccept(tiers.length ? selected : serviceName);

  return (
    <main className={`${QUOTE_COLUMN} text-[16px] leading-[1.55]`}>
      {/* 1. Who it is for */}
      <section aria-labelledby="qp-title">
        {addressTo && number && (
          <p className="mb-2 text-[13px] font-[550] uppercase tracking-[0.1em] text-[#4b5563] sm:text-[13.5px]">
            Proposal #{number}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <h1
            id="qp-title"
            className={`min-w-0 break-words text-[28px] font-[550] leading-[1.15] tracking-[-0.03em] ${INK} sm:text-[32px]`}
          >
            {title}
          </h1>
          <DownloadProposalButton onDownload={onDownload} pdfState={pdfState} />
        </div>
        <p className={`mt-2 text-[16px] ${MUTED} sm:text-[17px]`}>{plainDashes(serviceLineOf(proposal))}</p>
        {pdfState === "error" && (
          <p role="alert" className="mt-2 text-[13.5px] text-[#b42318]">
            Couldn&rsquo;t build the PDF. It&rsquo;s also attached to the email we sent you.
          </p>
        )}

        {(contactLines.length > 0 || poolRows.length > 0) && (
          <div className="mt-8 flex flex-col gap-6 border-t border-[#e6e9ee] pt-6 sm:mt-10 sm:flex-row sm:justify-between sm:gap-10 sm:pt-7">
            {contactLines.length > 0 && (
              <address className="min-w-0 not-italic">
                {contactLines.map((l, i) => (
                  <span key={i} className={`block break-words ${i === 0 && name ? "font-[550]" : ""}`}>
                    {l}
                  </span>
                ))}
              </address>
            )}
            {poolRows.length > 0 && (
              <dl className="grid shrink-0 grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-[15px] sm:max-w-[340px]">
                {poolRows.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-[#6b7280]">{label}</dt>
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
          className="mt-10 rounded-[12px] border-[1.5px] border-[#8fd3ad] bg-[#fafdfb] px-5 pb-[22px] pt-6 text-center sm:mt-12 sm:px-8 sm:py-7"
        >
          <div className="flex items-center justify-center gap-2.5">
            <ShieldMark />
            <h2 id="qp-guarantee" className={`text-[18px] font-[550] leading-snug ${INK} sm:text-[19px]`}>
              Two-week money-back guarantee
            </h2>
          </div>
          <p className="mt-2.5">
            <span className={`block ${MUTED} sm:inline`}>Not happy in your first two weeks?</span>{" "}
            <span className="block sm:inline">We refund every penny.</span>
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t-[1.5px] border-[#cfeadb] pt-4 text-[14.5px] sm:mt-4 sm:flex sm:justify-center sm:gap-x-7 sm:border-0 sm:pt-0">
            {["All chemicals included", "No contract", "Photo reports"].map((c, i) => (
              <li key={c} className={`flex items-center justify-center gap-1.5 ${i === 0 ? "col-span-2" : ""}`}>
                <Tick />
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 3. What is included, under the scope's Name */}
      {(scope.length > 0 || note) && (
        <section aria-labelledby="qp-scope" className="mt-[52px] sm:mt-14">
          <h2 id="qp-scope" className={`${H2} mb-6 sm:mb-7`}>
            {plainDashes(heading.title)}
          </h2>
          <ScopeBody blocks={scope} />
          {note && (
            <div
              className={`${scope.length ? "mt-7" : ""} flex gap-3 rounded-[12px] border border-[#e3e8ef] bg-[#f6f8fb] px-4 py-3.5 text-[15px] sm:px-5`}
            >
              <Info aria-hidden="true" className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${MUTED}`} />
              <p>
                <span className="font-[550]">Please note:</span> {note}
              </p>
            </div>
          )}
        </section>
      )}

      {/* 4. Pricing. No rule above it on a phone, the gap does that job. */}
      <section aria-labelledby="qp-price" className="mt-10 sm:mt-12 sm:border-t sm:border-[#e6e9ee] sm:pt-12">
        <h2 id="qp-price" className={H2}>
          {serviceName}
        </h2>
        {heldUntil && (
          <p className={`mt-1 text-[14px] ${MUTED} sm:text-[15px]`}>Pricing held until {heldUntil}.</p>
        )}

        {tiers.length > 0 ? (
          <fieldset className="mt-5 divide-y-[1.5px] divide-[#d5e3f0] overflow-hidden rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc]">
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
              const on = selected === t.name;
              const detail =
                total !== null
                  ? [saving, `${formatMoney(total)} billed once, up front`].filter(Boolean).join(" · ")
                  : recurring
                    ? commitment
                    : plainDashes(currentTagline(t.tagline));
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
                    <span className="block font-[550]">{plainDashes(planRowName(t.name, total !== null))}</span>
                    {detail && <span className={`block text-[13.5px] ${MUTED} sm:text-[14px]`}>{detail}</span>}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    {perMonth !== null && regularMonthly !== null && perMonth < regularMonthly && (
                      <span className="mr-2 hidden text-[15px] text-[#6b7280] line-through sm:inline">
                        {formatMoney(regularMonthly)}
                      </span>
                    )}
                    <span className="text-[21px] font-semibold tracking-[-0.02em] sm:text-[24px]">{amount}</span>
                    {unit && <span className={`${unit.startsWith("/") ? "" : "ml-1.5"} text-[14px] ${MUTED}`}>{unit}</span>}
                  </span>
                </label>
              );
            })}
          </fieldset>
        ) : (
          <div className="mt-5 rounded-[12px] border-[1.5px] border-[#b9d3ea] bg-[#f4f8fc] px-[18px] pb-5 pt-[22px] text-center sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-7 sm:py-6 sm:text-left">
            {single.amount ? (
              <>
                <div className="min-w-0">
                  <p className={`text-[14px] ${MUTED}`}>{singleLabel}</p>
                  <p className="mt-1 break-words tabular-nums">
                    <span
                      className={`font-[650] tracking-[-0.03em] ${
                        single.value === null
                          ? "text-[26px] leading-tight sm:text-[28px]"
                          : "text-[46px] leading-none sm:text-[40px]"
                      }`}
                    >
                      {plainDashes(single.amount)}
                    </span>
                    {/* "One-time price" above it already says so: no second "one-time". */}
                    {single.unit && single.unit !== "one-time" && (
                      <span className={`${single.unit.startsWith("/") ? "ml-0.5" : "ml-2"} text-[16px] ${MUTED}`}>
                        {single.unit}
                      </span>
                    )}
                  </p>
                </div>
                <p className={`mt-2.5 text-[14px] ${MUTED} sm:mt-0 sm:shrink-0 sm:text-right`}>{commitment}</p>
              </>
            ) : (
              <p>Your price is in the proposal attached to your email.</p>
            )}
          </div>
        )}

        {addOns.length > 0 && (
          <div className="mt-5">
            <h3 className="text-[15px] font-[550]">Optional add-ons, priced separately</h3>
            <ul className="mt-2 divide-y divide-[#e6e9ee] border-y border-[#e6e9ee]">
              {addOns.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-4 py-2.5 text-[15px]">
                  <span className="min-w-0 break-words">{a.name}</span>
                  {a.price && <span className="shrink-0 font-[550] tabular-nums">{a.price}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Accept first on a phone, Decline beside it on the left from 640px.
            Each visible label starts its button's accessible name, so a
            voice command for the words on screen still finds it. */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={accept}
            className={`group order-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#1669AE] px-6 font-semibold text-white transition-colors hover:bg-[#135d9b] sm:order-2 sm:w-auto ${FOCUS}`}
          >
            {recurring ? "Choose my start date" : "Get started"}
            <span className="sr-only"> and accept this proposal</span>
            <ArrowRight
              aria-hidden="true"
              className="h-[18px] w-[18px] transition-transform duration-150 group-hover:translate-x-[3px]"
              strokeWidth={2.25}
            />
          </button>
          {!declinedNote && (
            <button
              type="button"
              onClick={onDecline}
              data-decline-trigger=""
              className={`order-2 w-full rounded-[10px] bg-[#f1f4f7] px-5 py-3 text-center transition-colors hover:bg-[#e8ecf1] sm:order-1 sm:flex sm:h-12 sm:w-auto sm:items-center sm:py-0 ${FOCUS}`}
            >
              <span className="block text-[16px] font-[550] sm:inline sm:text-[15px]">Going a different route?</span>
              <span className={`mt-0.5 block text-[13.5px] ${MUTED} sm:hidden`}>
                Please share your feedback.{" "}
                <span className="whitespace-nowrap">It helps us see where we can improve.</span>
              </span>
              <span className={`hidden text-[15px] ${MUTED} sm:inline`}>&nbsp;Share your feedback</span>
              <span className="sr-only"> Decline this proposal.</span>
            </button>
          )}
        </div>
        {declinedNote && <div className="mt-4 text-center sm:text-right">{declinedNote}</div>}
      {/* For the customer who is nearly there but has one question: straight
          to the box at the foot of the page. */}
      <p className="mt-3 text-center text-[14px] text-[#5b6472] sm:text-right">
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
      </section>

      {/* 5. The detail, behind two disclosures */}
      {(difference.length > 0 || extras.length > 0) && (
        <div className="mt-12 overflow-hidden rounded-[12px] border border-[#dde3ea] sm:mt-14">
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
              {footnote && <p className="mt-4 text-[13.5px] text-[#6b7280]">{footnote}</p>}
            </Disclosure>
          )}
          {extras.length > 0 && (
            <Disclosure summary="What others leave out of the price">
              <p>{plainDashes(extrasIntroFor(filter.included))}</p>
              <div
                aria-hidden="true"
                className="mt-4 hidden justify-end gap-6 pb-2 text-[12px] uppercase tracking-wider text-[#6b7280] sm:flex"
              >
                <span className="w-28 text-right">{EXTRAS_COL_THEIRS}</span>
                <span className="w-24 text-right">{EXTRAS_COL_YOURS}</span>
              </div>
              <ul className="mt-4 divide-y divide-[#e6e9ee] border-y border-[#e6e9ee] sm:mt-0">
                {extras.map((x) => (
                  <li key={x.label} className="py-3 sm:flex sm:items-center sm:gap-6">
                    <span className="block min-w-0 sm:flex-1">
                      <span className="block font-[550]">{plainDashes(x.label)}</span>
                      <span className="block text-[13.5px] text-[#6b7280]">{plainDashes(x.basis)}</span>
                    </span>
                    <span className="mt-1.5 flex items-center justify-between gap-4 text-[15px] sm:contents">
                      <span className="text-[#6b7280] sm:w-28 sm:shrink-0 sm:text-right">
                        <span className="sm:sr-only">{EXTRAS_COL_THEIRS} </span>
                        <span className="line-through">{plainDashes(x.typical)}</span>
                      </span>
                      <span className="flex items-center gap-1.5 font-[550] text-[#12a65a] sm:w-24 sm:shrink-0 sm:justify-end">
                        <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={3} />
                        {EXTRAS_INCLUDED_LABEL}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13.5px] text-[#6b7280]">{plainDashes(EXTRAS_NOTE)}</p>
            </Disclosure>
          )}
        </div>
      )}

      {/* 6. A question, asked here; or a call, text or email */}
      <AskQuestion defaultReplyTo={str(quote.customerPhone) || str(quote.customerEmail)} onAsk={onAsk} />
      <p className={`mt-6 text-center text-[15px] ${MUTED}`}>
        Prefer to talk?{" "}
        <a href={PHONE_HREF} className={INLINE_LINK}>
          Call
        </a>{" "}
        or{" "}
        <a href={SMS_HREF} className={INLINE_LINK}>
          text
        </a>{" "}
        <span className="whitespace-nowrap tabular-nums">{PHONE_DISPLAY}</span>, or{" "}
        <a href={EMAIL_HREF} className={INLINE_LINK}>
          email us
        </a>
        .
      </p>
    </main>
  );
};
