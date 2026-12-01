import { useState, type Key, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Download, Info, LoaderCircle } from "lucide-react";
import { EMAIL_HREF, PHONE_DISPLAY, PHONE_HREF, SMS_HREF } from "@/lib/contact";
import { jobAssurances, jobKindOf, showsExtrasTable, type JobKind } from "@/components/admin/jobKinds";
import { cadenceOf } from "@/components/admin/serviceCadence";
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
import { currentTagline } from "@/components/admin/tierPresets";
import {
  annualSaving,
  billedOnceTotal,
  formatMoney,
  parseDisplayPrice,
  parseScope,
  planRowName,
  readAddOn,
  type ScopeBullet,
} from "@/lib/quotePage";

/*
 * The customer's quote, on one page: who it is for, the guarantee, what they
 * get, the price with Accept and Decline, then the detail behind two
 * disclosures. Replaces the old breakdown step and plans step.
 *
 * Accepting here still accepts nothing: it carries the chosen option to the
 * review-and-sign screen (ApprovePage step 2), which is unchanged. Every word
 * of customer data comes from the stored quote; the copy that is not data
 * comes from the same modules the PDF uses.
 */

type Tier = {
  name: string;
  price: string;
  priceNote?: string;
  billingNote?: string;
  tagline: string;
  recommended?: boolean;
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
};

const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v).trim());

// Design tokens, as classes.
const H2 = "text-[21px] font-[550] leading-tight tracking-[-0.02em] text-[#0a1628] sm:text-[23px]";
const BOX = "rounded-[12px] border border-[#dde3ea] sm:rounded-[14px]";
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1669AE]";
const TEXT_LINK = `rounded-sm underline-offset-[3px] hover:underline ${FOCUS}`;
// Inline links in a sentence: padding stretches the tap target to 44px and the
// negative margin keeps the line where it was.
const INLINE_LINK = `-my-3 inline-block py-3 font-[550] text-[#0f4d80] ${TEXT_LINK}`;

// ── Pieces ───────────────────────────────────────────────────────────────

const ShieldMark = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path d="M12 2 4 5v6.2c0 5 3.4 9.4 8 10.8 4.6-1.4 8-5.8 8-10.8V5l-8-3Z" fill="#12a65a" />
    <path d="m8.2 12.2 2.6 2.6 5.2-5.4" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const GreenCheck = () => (
  <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[#12a65a]" strokeWidth={3} />
);

/** The guarantee box's content, by what is being quoted. */
const GUARANTEE: Record<JobKind, { title: string; line: string; checks: [string, string, string] }> = {
  recurring: {
    title: "Two-week money-back guarantee",
    line: "Not happy in your first two weeks? We refund every penny.",
    checks: ["All chemicals included", "No contract", "Photo reports"],
  },
  recovery: {
    title: "One price for the whole job",
    line: "If it takes more visits than we planned, that's on us.",
    checks: ["Every chemical included", "No ongoing commitment", "Photo updates"],
  },
  repair: {
    title: "You approve the price first",
    line: "Nothing is ordered until you say yes.",
    checks: ["Diagnosed before replaced", "No surprise add-ons", "Photos of the work"],
  },
};

const serviceLine = (kind: JobKind, cadence: unknown, filterIncluded: boolean): string => {
  if (kind === "recovery")
    return "A one-time cleanup to bring your pool back to clear, at one flat price.";
  if (kind === "repair")
    return "Equipment repair or installation, at one flat price for parts and labor.";
  const c = cadenceOf(cadence);
  const lead = c === "weekly" ? "Weekly full-service" : c === "biweekly" ? "Every-other-week full-service" : "Full-service";
  return `${lead} pool care, ${filterIncluded ? "priced all-inclusive" : "chemicals included"}.`;
};

// `key` declared so the list can pass it (custom components reject it otherwise).
const ScopeItem = ({ item }: { item: ScopeBullet; key?: Key }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-[0.62em] h-[5px] w-[5px] shrink-0 rounded-full bg-[#9aa4b2]" />
      <span className="min-w-0">
        {item.kind === "strong" && <span className="font-[550] text-[#0a1628]">{item.text}</span>}
        {item.kind === "plain" && item.text}
        {item.kind === "split" && (
          <>
            <span className="font-[550] text-[#0a1628]">{item.lead}</span>
            {item.collapsed ? (
              <>
                {" "}
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen((o) => !o)}
                  className={`-my-3 inline-flex min-h-11 items-center py-3 text-[13.5px] font-[550] text-[#0f4d80] ${TEXT_LINK}`}
                >
                  {open ? "Less detail −" : "More detail +"}
                </button>
                {open && <span className="block text-[#5b6472]">{item.rest}</span>}
              </>
            ) : (
              <span className="text-[#5b6472]"> — {item.rest}</span>
            )}
          </>
        )}
      </span>
    </li>
  );
};

const Disclosure = ({ summary, children }: { summary: string; children: ReactNode }) => (
  <details className="group border-b border-[#dde3ea] last:border-b-0">
    <summary
      className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-4 text-[16px] font-[550] text-[#0a1628] sm:px-6 [&::-webkit-details-marker]:hidden ${FOCUS}`}
    >
      {summary}
      <ChevronDown
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-[#5b6472] transition-transform duration-200 group-open:rotate-180"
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
}: Props) => {
  const { pool, proposal } = quote;
  const kind = jobKindOf(proposal.jobKind);
  const recurring = kind === "recurring";
  const filter = {
    type: str(pool.filterType),
    included: pool.filterServiceIncluded === "yes" || pool.filterServiceIncluded === true,
  };
  const tiers = proposal.pricingMode === "tiers" ? (proposal.tiers ?? []).filter((t) => t.name?.trim()) : [];
  const [selected, setSelected] = useState(
    tiers.some((t) => t.name === initialPlan) ? initialPlan : (tiers[0]?.name ?? ""),
  );

  // Who and what.
  const name = quote.customerName.trim();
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
      ["Sanitization", sanitizationLabel(str(pool.sanitization))],
      ["Filter", [filterTypeLabel(str(pool.filterType)), str(pool.filter)].filter(Boolean).join(" — ")],
      ["Volume", str(pool.gallons) && `${str(pool.gallons)} gallons`],
      ["Dimensions", dims],
      ["Shape", str(pool.shape)],
      ["Pump", str(pool.pump)],
      ["Heater", str(pool.heater)],
      ["Notes", str(pool.equipmentNotes)],
    ] as Array<[string, string]>
  ).filter(([, v]) => v !== "");

  const scope = parseScope(proposal.scope);
  const hasScope = !!(scope.intro || scope.bullets.length || scope.closing);
  const note = str(proposal.priceConditions);
  const guarantee = GUARANTEE[kind];

  // The disclosures. The Difference panel follows the admin toggle, which a
  // two-plan quote always has on (it defines what both plans include).
  const showsPanel = proposal.includeBenefits !== false || tiers.length > 0;
  const difference = showsPanel
    ? recurring
      ? includedBenefits(filter, str(pool.sanitization)).filter((b) => b !== GUARANTEE_BENEFIT)
      : jobAssurances(kind)
    : [];
  const extras = showsPanel && showsExtrasTable(kind) ? includedExtras(filter, str(pool.sanitization)) : [];

  // Prices.
  const annualOf = (t: Tier) => billedOnceTotal(t);
  const regularMonthly =
    tiers.map((t) => (annualOf(t) === null ? parseDisplayPrice(t.price, true).value : null)).find((v) => v !== null) ??
    null;
  const addOns = (proposal.addOns ?? []).map(readAddOn).filter((a) => a.name || a.price);
  const single = parseDisplayPrice(proposal.price, recurring);
  // "$2,400 or $185/mo" is not one amount, so it is not "billed monthly" or
  // "one-time" either: it is shown as typed, under a neutral label.
  const singleLabel =
    single.value === null ? "Your price" : recurring ? "Billed monthly" : "One-time price";

  const accept = () => onAccept(tiers.length ? selected : serviceName);

  return (
    <div className="min-h-dvh bg-white text-[16px] leading-[1.55] text-[#2b3442] antialiased">
      <div className="mx-auto w-full max-w-[760px] px-4 pb-[calc(48px+env(safe-area-inset-bottom))] sm:px-6 sm:pb-[calc(64px+env(safe-area-inset-bottom))]">
        {/* 1. Letterhead */}
        <header className="flex items-center justify-between gap-4 border-b border-[#e6e9ee] py-4">
          <span className="flex items-center gap-2.5">
            <img src="/icon-mark.svg" alt="" width={34} height={22} className="h-[22px] w-[34px]" />
            <span className="text-[15px] font-[550] tracking-[-0.01em] text-[#0a1628]">Suncoast Pool Pros</span>
          </span>
          <a
            href={PHONE_HREF}
            className={`-my-2 inline-flex min-h-11 items-center gap-1.5 py-2 text-[15px] text-[#0a1628] ${TEXT_LINK}`}
          >
            <span className="hidden text-[#5b6472] sm:inline">Text or call</span>
            <span className="font-[550] tabular-nums">{PHONE_DISPLAY}</span>
          </a>
        </header>

        <main className="space-y-[28px] pt-[28px] sm:space-y-[36px] sm:pt-[36px]">
          {/* 2. Proposal */}
          <section aria-labelledby="qp-title">
            <div className="flex items-start justify-between gap-4">
              <h1 id="qp-title" className={H2}>
                {quote.number ? `Proposal #${quote.number}` : "Your proposal"}
              </h1>
              <button
                type="button"
                onClick={onDownload}
                disabled={pdfState === "working"}
                aria-label="Download full proposal"
                className={`-mt-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-[#cdd5df] text-[#0a1628] disabled:opacity-60 sm:-my-2 sm:flex sm:h-auto sm:min-h-11 sm:w-auto sm:items-center sm:gap-1.5 sm:rounded-sm sm:border-0 sm:py-2 sm:text-[15px] sm:hover:underline sm:underline-offset-[3px] ${FOCUS}`}
              >
                {pdfState === "working" ? (
                  <LoaderCircle aria-hidden="true" className="h-[18px] w-[18px] animate-spin" />
                ) : (
                  <Download aria-hidden="true" className="h-[18px] w-[18px]" />
                )}
                <span className="hidden sm:inline">
                  {pdfState === "working" ? "Preparing your PDF…" : "Download full proposal"}
                </span>
              </button>
            </div>
            <p className="mt-1.5 text-[#5b6472]">{serviceLine(kind, proposal.cadence, filter.included)}</p>
            {pdfState === "error" && (
              <p role="alert" className="mt-2 text-[13.5px] text-[#b42318]">
                Couldn&rsquo;t build the PDF. It&rsquo;s also attached to the email we sent you.
              </p>
            )}

            {(contactLines.length > 0 || poolRows.length > 0) && (
              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:justify-between sm:gap-10">
                {contactLines.length > 0 && (
                  <address className="min-w-0 not-italic">
                    {contactLines.map((l, i) => (
                      <span
                        key={i}
                        className={`block break-words ${i === 0 && name ? "font-[550] text-[#0a1628]" : ""}`}
                      >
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
                        <dd className="min-w-0 break-words text-[#2b3442]">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}
          </section>

          {/* 3. Guarantee */}
          <section
            aria-labelledby="qp-guarantee"
            className="rounded-[12px] border border-[#8fd3ad] bg-white p-[18px] sm:rounded-[14px] sm:p-[26px]"
          >
            <div className="flex items-center gap-3 sm:items-start sm:gap-4">
              <ShieldMark className="h-8 w-8 shrink-0 sm:h-10 sm:w-10" />
              <div className="min-w-0">
                <h2 id="qp-guarantee" className="text-[17px] font-[550] leading-snug text-[#0a1628] sm:text-[18px]">
                  {guarantee.title}
                </h2>
                <p className="mt-0.5 hidden sm:block">{guarantee.line}</p>
              </div>
            </div>
            <p className="mt-2 sm:hidden">{guarantee.line}</p>
            <ul className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2 border-t border-[#e3f4ea] pt-4 text-[15px] min-[420px]:grid-cols-2 sm:ml-14 sm:flex sm:flex-wrap sm:border-0 sm:pt-0">
              {guarantee.checks.map((c) => (
                <li key={c} className="flex items-center gap-2 text-[#0a1628]">
                  <GreenCheck />
                  {c}
                </li>
              ))}
            </ul>
          </section>

          {/* 4. What you'll get */}
          {(hasScope || note) && (
            <section aria-labelledby={hasScope ? "qp-scope" : undefined}>
              {hasScope && (
                <>
                  <h2 id="qp-scope" className={H2}>
                    What you&rsquo;ll get
                  </h2>
                  {scope.intro && <p className="mt-3">{scope.intro}</p>}
                  {scope.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {scope.bullets.map((b, i) => (
                        <ScopeItem key={i} item={b} />
                      ))}
                    </ul>
                  )}
                  {scope.closing && <p className="mt-4">{scope.closing}</p>}
                </>
              )}
              {note && (
                <div
                  className={`${hasScope ? "mt-5" : ""} flex gap-3 rounded-[12px] border border-[#e3e8ef] bg-[#f6f8fb] px-4 py-3.5 text-[15px] sm:px-5`}
                >
                  <Info aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#5b6472]" />
                  <p>
                    <span className="font-[550] text-[#0a1628]">Please note:</span> {note}
                  </p>
                </div>
              )}
            </section>
          )}

          <hr className="border-0 border-t border-[#e6e9ee]" />

          {/* 6. Pricing */}
          <section aria-labelledby="qp-price">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <h2 id="qp-price" className={H2}>
                {serviceName}
              </h2>
              {heldUntil && (
                <p className="text-[13.5px] text-[#5b6472] sm:text-[15px]">
                  Pricing held until <span className="font-[550] text-[#0a1628]">{heldUntil}</span>.
                </p>
              )}
            </div>

            {tiers.length > 0 ? (
              <fieldset className="mt-5 space-y-3">
                <legend className="sr-only">Choose how you&rsquo;d like to pay</legend>
                {tiers.map((t) => {
                  const total = annualOf(t);
                  const price = parseDisplayPrice(t.price, recurring);
                  const saving = total !== null ? annualSaving(total, regularMonthly) : null;
                  const on = selected === t.name;
                  const detail =
                    total !== null ? (
                      <>
                        {saving && <span className="font-[550] text-[#12a65a]">{saving}</span>}
                        {saving && " · "}
                        {formatMoney(total)} billed once, up front
                      </>
                    ) : recurring ? (
                      "No contract · cancel anytime"
                    ) : (
                      currentTagline(t.tagline)
                    );
                  return (
                    <label
                      key={t.name}
                      className={`flex cursor-pointer items-center gap-3.5 border px-4 py-4 transition-colors sm:gap-4 sm:px-5 ${BOX} ${
                        on
                          ? "border-[#1669AE] bg-[#f4f9fd] shadow-[0_4px_14px_-6px_rgba(22,105,174,0.35)]"
                          : "hover:border-[#b9c6d4]"
                      } has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1669AE]`}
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
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                          on ? "border-[#1669AE]" : "border-[#b9c6d4]"
                        }`}
                      >
                        {on && <span className="h-2.5 w-2.5 rounded-full bg-[#1669AE]" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-[550] text-[#0a1628]">{planRowName(t.name, total !== null)}</span>
                        {detail && <span className="block text-[13.5px] text-[#5b6472]">{detail}</span>}
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        {total !== null && regularMonthly !== null && price.value !== null && price.value < regularMonthly && (
                          <span className="mr-2 hidden text-[15px] text-[#6b7280] line-through sm:inline">
                            {formatMoney(regularMonthly)}
                          </span>
                        )}
                        <span className="text-[22px] font-[550] tracking-[-0.02em] text-[#0a1628]">{price.amount}</span>
                        {price.unit && <span className="text-[13.5px] text-[#6b7280]">{price.unit}</span>}
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            ) : (
              <div className={`mt-5 px-[18px] py-4 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-5 ${BOX}`}>
                {single.amount ? (
                  <>
                    <div className="sm:order-2 sm:text-right">
                      <span className="block text-[13.5px] text-[#5b6472] sm:hidden">
                        {singleLabel}
                      </span>
                      <span className="tabular-nums">
                        <span className="text-[30px] font-[550] tracking-[-0.02em] text-[#0a1628] sm:text-[32px]">
                          {single.amount}
                        </span>
                        {single.unit && <span className="ml-0.5 text-[15px] text-[#6b7280]">{single.unit}</span>}
                      </span>
                    </div>
                    <div className="sm:order-1">
                      <span className="hidden font-[550] text-[#0a1628] sm:block">
                        {singleLabel}
                      </span>
                      <span className="block text-[13.5px] text-[#5b6472]">
                        {recurring ? "No contract · cancel anytime" : "No ongoing commitment"}
                      </span>
                    </div>
                  </>
                ) : (
                  <p>Your price is in the proposal attached to your email.</p>
                )}
              </div>
            )}

            {addOns.length > 0 && (
              <div className="mt-5">
                <h3 className="text-[15px] font-[550] text-[#0a1628]">Optional add-ons, priced separately</h3>
                <ul className="mt-2 divide-y divide-[#e6e9ee] border-y border-[#e6e9ee]">
                  {addOns.map((a, i) => (
                    <li key={i} className="flex items-start justify-between gap-4 py-2.5 text-[15px]">
                      <span className="min-w-0 break-words">{a.name}</span>
                      {a.price && <span className="shrink-0 font-[550] tabular-nums text-[#0a1628]">{a.price}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              {!declinedNote && (
                <button
                  type="button"
                  onClick={onDecline}
                  className={`order-3 h-12 w-full rounded-[10px] border border-[#cdd5df] bg-white px-5 font-[550] text-[#0a1628] transition-colors hover:border-[#9fb3c8] hover:bg-[#f7f9fc] sm:order-1 sm:w-[236px] ${FOCUS}`}
                >
                  Decline this proposal
                </button>
              )}
              <button
                type="button"
                onClick={accept}
                className={`group order-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(#1d74bd,#1669AE)] px-5 font-[550] text-white shadow-[0_1px_2px_rgba(10,22,40,0.12)] transition-[filter] hover:brightness-105 sm:order-2 sm:w-[236px] ${FOCUS}`}
              >
                Accept this proposal
                <ArrowRight
                  aria-hidden="true"
                  className="h-[18px] w-[18px] transition-transform duration-150 group-hover:translate-x-[3px]"
                  strokeWidth={2.25}
                />
              </button>
              <p className="order-2 text-center text-[13.5px] text-[#6b7280] sm:hidden">
                Pick your preferred start date on the next screen.
              </p>
            </div>
            <p className="mt-2 hidden text-right text-[13.5px] text-[#6b7280] sm:block">
              Pick your preferred start date on the next screen.
            </p>
            {declinedNote && <div className="mt-4 text-center sm:text-right">{declinedNote}</div>}
          </section>

          {/* 7. The detail, behind two disclosures */}
          {(difference.length > 0 || extras.length > 0) && (
            <div className={`!mt-12 overflow-hidden sm:!mt-16 ${BOX}`}>
              {difference.length > 0 && (
                <Disclosure summary={recurring ? "See what makes us different" : "See how this quote works"}>
                  <ul className="space-y-2.5">
                    {difference.map((b, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="mt-[3px]">
                          <GreenCheck />
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  {recurring && !filter.included && benefitsFootnote(filter) && (
                    <p className="mt-4 text-[13.5px] text-[#6b7280]">{benefitsFootnote(filter)}</p>
                  )}
                </Disclosure>
              )}
              {extras.length > 0 && (
                <Disclosure summary="What others leave out of the price">
                  <p>{extrasIntroFor(filter.included)}</p>
                  <div
                    aria-hidden="true"
                    className="mt-4 hidden justify-end gap-6 pb-2 text-[12px] uppercase tracking-wider text-[#6b7280] sm:flex"
                  >
                    <span className="w-28 text-right">{EXTRAS_COL_THEIRS}</span>
                    <span className="w-24 text-right">{EXTRAS_COL_YOURS}</span>
                  </div>
                  <ul className="mt-4 divide-y sm:mt-0 divide-[#e6e9ee] border-y border-[#e6e9ee]">
                    {extras.map((x) => (
                      <li key={x.label} className="py-3 sm:flex sm:items-center sm:gap-6">
                        <span className="block min-w-0 sm:flex-1">
                          <span className="block font-[550] text-[#0a1628]">{x.label}</span>
                          <span className="block text-[13.5px] text-[#6b7280]">{x.basis}</span>
                        </span>
                        <span className="mt-1.5 flex items-center justify-between gap-4 text-[15px] sm:mt-0 sm:contents">
                          <span className="text-[#6b7280] sm:w-28 sm:shrink-0 sm:text-right">
                            <span className="sm:sr-only">{EXTRAS_COL_THEIRS} </span>
                            <span className="line-through">{x.typical}</span>
                          </span>
                          <span className="flex items-center gap-1.5 font-[550] text-[#12a65a] sm:w-24 sm:shrink-0 sm:justify-end">
                            <GreenCheck />
                            {EXTRAS_INCLUDED_LABEL}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[13.5px] text-[#6b7280]">{EXTRAS_NOTE}</p>
                </Disclosure>
              )}
            </div>
          )}

          {/* 8. Closing line */}
          <p className="text-center text-[15px] text-[#5b6472]">
            Questions before you decide?{" "}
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
      </div>
    </div>
  );
};
