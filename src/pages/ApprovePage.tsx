import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  LoaderCircle,
  AlertCircle,
  Phone,
  ArrowLeft,
  X,
} from "lucide-react";
import { usePageMeta } from "@/lib/usePageMeta";
import { parseQuoteLink } from "@/lib/quoteLinks";
import { PRICING_CONDITION_TERM } from "@/components/admin/proposalTerms";
import { jobKindOf, jobKindLabel, showsConditionTerm } from "@/components/admin/jobKinds";
import { cadenceLabel } from "@/components/admin/serviceCadence";
import {
  DECLINE_REASONS,
  declineReply,
  type DeclineReasonKey,
} from "@/components/admin/declineReasons";

/** Matches MAX_PHOTOS in the builder's PhotoPicker — the ceiling on how far
 *  the fetch loop below will walk before giving up. */
const MAX_PROPOSAL_PHOTOS = 8;
import {
  downloadBlob,
  proposalDataFromQuote,
  proposalDateLabel,
  proposalFilename,
  renderProposalPdf,
} from "@/lib/proposalPdf";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/contact";
import { QuoteProposalPage } from "@/components/quote/QuoteProposalPage";
import { DownloadProposalButton, QUOTE_FOCUS, QuoteHeader } from "@/components/quote/QuoteHeader";
import { billedOnceTotal, formatMoney, parseDisplayPrice, plainDashes } from "@/lib/quotePage";

/**
 * Where a quote link lands. Three URL shapes, one page — see @/lib/quoteLinks:
 *
 *   /quote-1042-k7m2p9x     texted  — opens on the breakdown (step 0)
 *   /approve-1042-k7m2p9x   emailed — opens on the plans
 *   /approve/?t=<token>     legacy, and permanent: these are sitting in
 *                           customers' inboxes and cannot be reissued
 *
 * The last two are prerendered routes; the first two reach here via a rewrite in
 * public/_redirects plus the catch-all in App.tsx, because there can be no
 * static route per quote.
 *
 * Two steps in one route:
 *   1. The proposal — one page (QuoteProposalPage): who it is for, the
 *      guarantee, the scope, the price with Accept and Decline, and the detail
 *      behind disclosures. Accept carries the chosen option forward; it does
 *      not accept anything.
 *   2. Confirm — the service agreement with a typed signature.
 *
 * ACCEPTANCE HAPPENS AT THE END OF STEP 2, not on selecting a plan. The service
 * agreement treats submission of the onboarding form as legally binding
 * acceptance, so recording it on a plan tap would claim agreement to terms the
 * customer hadn't yet been shown.
 *
 * The token lives in the QUERY STRING rather than the path so this stays an
 * ordinary prerendered route — a /approve/<token> path would need the SPA
 * catch-all that was removed to stop unknown URLs returning 200. Staying on one
 * URL across both steps also keeps the emailed link valid at any point.
 */
type Tier = {
  name: string;
  price: string;
  /** e.g. "$2,035 billed once — $185 saved". The PDF and email both show this;
   *  it was missing here, on the page where the decision actually happens. */
  priceNote?: string;
  /** The quiet disclosure under the button. */
  billingNote?: string;
  /** Leading `includes` that are the shared service; the rest are extras. */
  sharedCount?: number;
  /** Legacy: the same split when extras led instead. Read, never written. */
  extrasCount?: number;
  tagline: string;
  includes: string[];
  recommended: boolean;
  /** The tailored persuasion line, e.g. why a $120 cartridge bill never lands. */
  valueNote?: string;
  /** Exactly what the included filter service does and doesn't cover. */
  finePrint?: string;
};
type Pool = {
  gallons?: string;
  length?: string;
  width?: string;
  avgDepth?: string;
  shape?: string;
  sanitization?: string;
  filterType?: string;
  filter?: string;
  filterServiceIncluded?: string | boolean;
  pump?: string;
  heater?: string;
  equipmentNotes?: string;
};
type Quote = {
  /** Proposal number. Null on quotes sent before numbering existed. */
  number?: number | null;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string | null;
  customerAddress?: string | null;
  createdAt: string;
  expiresAt: string;
  /** The PRICE has passed its validity window. The link itself never dies. */
  pricingStale?: boolean;
  pool: Pool;
  proposal: {
    tiers?: Tier[];
    price?: string;
    scope?: string;
    includeBenefits?: boolean;
    /** 'recurring' | 'recovery' | 'repair'. Absent on quotes stored before job
     *  kinds existed — jobKindOf coerces those to recurring, which is what they
     *  were built as. */
    jobKind?: string;
    /** 'weekly' | 'biweekly'. Absent before the field existed — cadenceOf
     *  returns null there and the cards print no cadence, deliberately. */
    cadence?: string;
    /** 'link' when the quote was never emailed — see the breakdown step. */
    deliveredBy?: string;
    /**
     * 'build' means the customer configures the plan themselves. Absent on
     * every quote stored before this existed, which is exactly why the
     * configurator is opt-in: no stored quote can accidentally be in it.
     */
    pricingMode?: string;
    addOns?: Array<{ label?: string; price?: string }>;
    /** The "Please note" box above the price. Absent on older quotes. */
    priceConditions?: string;
  };
  acceptedAt: string | null;
  acceptedPlan: string | null;
};

type State =
  | { kind: "loading" }
  | { kind: "ready"; quote: Quote }
  /**
   * `kind` decides whether the confirmation calls it a plan.
   *
   * "Your Repair or install plan is confirmed" is what the hard-coded word
   * produced once single-price quotes could be accepted here — recurring
   * service is a plan, a one-off cleanup or an equipment repair is a job.
   * Optional because a quote accepted before this existed has none stored.
   */
  | { kind: "accepted"; plan: string; jobKind?: string }
  | { kind: "error"; message: string };

const field =
  "h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 text-[#0a1628] placeholder-[#9aa4b2] focus:border-[#1669AE] focus:outline-none";

export const ApprovePage = () => {
  usePageMeta({
    title: "Your Pool Service Proposal | Suncoast Pool Pros",
    description:
      "Your quote from Suncoast Pool Pros: what’s included, what it costs, and how to accept.",
    // Points at itself rather than the homepage. Every quote URL rewrites here,
    // so this is the honest canonical for all of them; it stays noindex, so
    // naming it costs nothing and claiming "/" was simply wrong.
    canonicalPath: "/approve/",
    /**
     * Its own share card, not the sitewide marketing banner.
     *
     * This link is TEXTED to one person who has just asked for a price, and the
     * preview is the entire first impression — it arrives before they read a
     * word. A generic "Flat-Rate Weekly Pool Service" banner is an advert; this
     * says the thing waiting for them is their proposal.
     *
     * Versioned filename (-v1): /public is served immutable, so a changed card
     * MUST get a new name or the edge keeps serving the old one. Never request
     * a new image URL before it is deployed — a 404 gets cached too.
     */
    ogImage: "https://suncoastpoolpros.com/og-quote-v1.jpg",
    ogImageAlt: "Your pool service proposal from Suncoast Pool Pros",
    noindex: true,
  });

  const [state, setState] = useState<State>({ kind: "loading" });
  /** 1 = the proposal page, 2 = confirm and sign. */
  const [step, setStep] = useState<1 | 2>(1);
  /** Which reason they gave, once given. Drives the acknowledgement copy. */
  const [declined, setDeclined] = useState<DeclineReasonKey | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState<DeclineReasonKey | null>(
    null,
  );
  const [declineNote, setDeclineNote] = useState("");
  const [decliningBusy, setDecliningBusy] = useState(false);

  /**
   * Send it, and close regardless of what the server says.
   *
   * A failure is logged but NOT shown. They answered the question we asked;
   * telling them it did not save would be asking them to do it a second time
   * for our benefit, and the likeliest outcome is that they simply leave.
   */
  const submitDecline = async () => {
    if (!declineReason || decliningBusy) return;
    setDecliningBusy(true);
    try {
      await fetch("/api/quote/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          reason: declineReason,
          note: declineNote.trim(),
        }),
      });
    } catch {
      /* their answer is worth more than our record of it */
    } finally {
      setDeclined(declineReason);
      setDeclineOpen(false);
      setDecliningBusy(false);
    }
  };
  const [plan, setPlan] = useState("");
  const [busy, setBusy] = useState(false);
  /**
   * The double-submit lock. `busy` is state, so two taps inside one frame both
   * read it as false before React re-renders; a ref flips synchronously. Taken
   * on the first tap and only released if the request FAILED — after a success
   * the page is done, and a signing must never be sent twice (it fires the
   * welcome text). The server refuses a second acceptance as well.
   */
  const submitLock = useRef(false);
  const [formError, setFormError] = useState("");
  const [pdfState, setPdfState] = useState<"idle" | "working" | "error">(
    "idle",
  );

  const [preferredStart, setPreferredStart] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  /**
   * Someone else we can reach — a spouse, a property manager. Tucked behind a
   * link so the customers who don't need it never see three more fields on the
   * page they sign. Saved to the office's Quo contacts; never texted, because
   * they agreed to nothing.
   */
  const [secondOpen, setSecondOpen] = useState(false);
  const [second, setSecond] = useState({ name: "", phone: "", relationship: "" });
  const secondDigits = second.phone.replace(/\D/g, "");
  const secondPhoneOk =
    secondDigits.length === 10 ||
    (secondDigits.length === 11 && secondDigits.startsWith("1"));
  /** One box, covering all three documents named in its label. */
  const [agree, setAgree] = useState({ all: false });
  const [signature, setSignature] = useState("");
  /** Only asked for when the quote carries no address — i.e. it was texted. */
  const [contactEmail, setContactEmail] = useState("");

  /**
   * The link the customer arrived on. Three shapes are honoured — see
   * parseQuoteLink — and the word in the path decides which screen opens first:
   * /quote-… leads with the breakdown, /approve-… and legacy ?t= links lead with
   * the plans.
   */
  const link =
    typeof window === "undefined"
      ? null
      : parseQuoteLink(window.location.pathname, window.location.search);
  const token = link?.token ?? "";

  /**
   * This is the one light page on a dark site, and `html, body { background:
   * #07111c }` is global (it exists so the iOS safe area isn't white — see
   * CLAUDE.md). Left alone, rubber-band overscroll on a phone reveals a band of
   * near-black above and below a white document, which reads as broken.
   *
   * Set while this page is mounted and restored on unmount, so in-app
   * navigation away from here puts the dark site back exactly as it was.
   */
  // White behind the quote page and the sign screen alike; grey behind the
  // loading, error and accepted screens.
  const onProposalPage = state.kind === "ready";
  useEffect(() => {
    const { style } = document.documentElement;
    const body = document.body.style;
    const prevHtml = style.background;
    const prevBody = body.background;
    const colour = onProposalPage ? "#ffffff" : "#eef2f7";
    style.background = colour;
    body.background = colour;
    return () => {
      style.background = prevHtml;
      body.background = prevBody;
    };
  }, [onProposalPage]);

  useEffect(() => {
    if (!token) {
      setState({
        kind: "error",
        message:
          "That link looks incomplete. Please use the button in your email.",
      });
      return;
    }
    let active = true;
    fetch(`/api/quote/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          quote?: Quote;
          error?: string;
        };
        if (!active) return;
        if (res.ok && data.ok && data.quote) {
          const q = data.quote;
          if (q.acceptedAt && q.acceptedPlan)
            setState({
              kind: "accepted",
              plan: q.acceptedPlan,
              jobKind: q.proposal?.jobKind,
            });
          else setState({ kind: "ready", quote: q });
          return;
        }
        setState({
          kind: "error",
          message:
            data.error === "expired"
              ? "This quote has expired. Give us a call and we’ll send a fresh one."
              : "We couldn’t find that quote. Please use the button in your email, or give us a call.",
        });
      })
      .catch(
        () =>
          active &&
          setState({
            kind: "error",
            message: "Something went wrong loading your quote.",
          }),
      );
    return () => {
      active = false;
    };
  }, [token]);

  const quote = state.kind === "ready" ? state.quote : null;
  /** The confirm-and-sign screen, which wears the quote page's header. */
  const signing = !!quote && step === 2;
  /**
   * Old pricing: readable, not signable. The proposal still renders in full —
   * they were sent it and may have saved or forwarded the link — but accepting
   * would lock in a figure that may no longer hold, so the last step routes to
   * a phone call instead of a signature.
   */
  const pricingStale = !!quote?.pricingStale;
  /**
   * Whether the step-1 header row is carrying the desktop contact block. Only
   * then does the masthead pill stand down on desktop — on step 2, and on the
   * loading / accepted / error screens, that row isn't rendered and the pill is
   * the only way to reach a person.
   */
  const contactInHeaderRow = !!quote;
  const tiers = quote?.proposal.tiers ?? [];
  /**
   * What a SINGLE-PRICE acceptance is recorded as.
   *
   * There is no tier name to use, and accept.ts falls back to the bare word
   * "Proposal" — which reaches the office as "Plan accepted: Proposal" and
   * the customer as "Your Proposal plan is confirmed". Neither says what was
   * bought. The cadence does it for recurring work ("Weekly service"), and
   * the job kind does it for everything else ("One-time cleanup").
   */
  const singlePlanLabel = (() => {
    if (!quote) return "";
    const kind = jobKindOf(quote.proposal.jobKind);
    if (kind !== "recurring") return jobKindLabel(kind);
    const cadence = cadenceLabel(quote.proposal.cadence);
    /*
     * "Recurring service" WHEN NO CADENCE IS STORED — never "Weekly service".
     *
     * Quotes saved before the cadence field existed have none, and this label
     * goes into the signed acceptance record. Defaulting it to weekly would
     * have a bi-weekly customer's agreement say they bought weekly service,
     * which is the same promise cadenceOf refuses to make when it returns
     * null and the documents print nothing.
     */
    return cadence
      ? // cadenceLabel yields "WEEKLY SERVICE"; this is prose, not an eyebrow.
        cadence.charAt(0) + cadence.slice(1).toLowerCase()
      : jobKindLabel(kind);
  })();
  const chosen = tiers.find((t) => t.name === plan);
  /**
   * What the signature step prints beside the plan name — from whichever
   * shape this quote is. See the note at its render site.
   */
  const chosenTotal = chosen ? billedOnceTotal(chosen) : null;
  /*
   * The amount and the period it is billed for: "/month" on a monthly plan,
   * "/year" with the up-front total on the yearly one, and nothing on a
   * one-time job (or on a price typed as words, which says its own terms).
   */
  const signingPrice = (() => {
    if (chosenTotal !== null) return { amount: formatMoney(chosenTotal), unit: "/year" };
    const raw = chosen?.price?.trim() || quote?.proposal.price?.trim() || "";
    if (!raw) return null;
    const p = parseDisplayPrice(raw, jobKindOf(quote?.proposal.jobKind) === "recurring");
    return { amount: plainDashes(p.amount), unit: p.unit === "one-time" ? "" : p.unit };
  })();

  /**
   * Today in the browser's own timezone, as the date input's `min`.
   *
   * Built from the local parts rather than toISOString(), which converts to UTC
   * — in Florida that lands on tomorrow's date from 8pm, so the customer would
   * be blocked from picking the very day they're sitting there reading this.
   */
  const today = useMemo(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);

  /**
   * Rebuild the proposal PDF in the browser and hand it over as a download.
   *
   * Same renderProposalPdf the admin builder calls when it emails the
   * attachment, and the date comes from the quote's createdAt — so a download
   * taken weeks later still carries the date the proposal was actually sent
   * rather than today's.
   *
   * The engine is ~1.4MB and only fetched on this click, so it costs nothing to
   * anyone who doesn't press it.
   */
  /**
   * The photos that were attached to this proposal, fetched only now.
   *
   * Walks indexes from 0 and stops at the first empty answer, so nothing has to
   * be told how many there are and page load pays nothing — these are 2–3 MB
   * for a full set, and the approve page is the one thing a customer must load
   * to accept. One request per photo keeps each response small; eight of them
   * in a single body risks D1's result limit and stalls on a phone.
   *
   * Any failure returns what it has. The emailed PDF is the copy of record and
   * still has every photo; a download missing one is worth far less than a
   * download that refuses to happen.
   */
  const fetchPhotos = useCallback(async (t: string): Promise<string[]> => {
    const out: string[] = [];
    for (let i = 0; i < MAX_PROPOSAL_PHOTOS; i += 1) {
      try {
        const res = await fetch(
          `/api/quote/photo?t=${encodeURIComponent(t)}&i=${i}`,
        );
        if (!res.ok) break;
        const data = (await res.json()) as { dataUrl?: string | null };
        if (!data.dataUrl) break;
        out.push(data.dataUrl);
      } catch {
        break;
      }
    }
    return out;
  }, []);

  const downloadPdf = useCallback(async () => {
    if (!quote || pdfState === "working") return;
    setPdfState("working");
    try {
      const blob = await renderProposalPdf({
        data: proposalDataFromQuote(quote),
        dateLabel: proposalDateLabel(quote.createdAt),
        // Without these the customer's download was the emailed proposal with
        // the photographs silently missing — the same document by number and
        // by wording, quietly not the same document.
        photos: await fetchPhotos(token),
        // Same number as the emailed copy, or the download would be a different
        // document from the one on record.
        proposalNumber: quote.number,
      });
      downloadBlob(blob, proposalFilename(quote.customerName, quote.number));
      setPdfState("idle");
    } catch {
      // The PDF is attached to their email too, so this is a convenience
      // failing, not a dead end — the message below says so.
      setPdfState("error");
    }
  }, [quote, pdfState, token, fetchPhotos]);

  /** Move to the signing step. Used by the chosen card's button and the bar. */
  const goToConfirm = useCallback(() => {
    setStep(2);
    window.scrollTo({ top: 0 });
  }, []);

  /** The proposal page's Accept: carry the chosen option to the sign screen. */
  const acceptPlan = useCallback(
    (name: string) => {
      setPlan(name);
      goToConfirm();
    },
    [goToConfirm],
  );

  /**
   * A texted quote has no email on record, so the confirmation would have
   * nowhere to go and there'd be no address to invoice from. Asked for here —
   * one field, at the moment they're already committing — rather than up front,
   * where demanding it is what made these leads unquotable in the first place.
   */
  const needsEmail = !!quote && !quote.customerEmail?.trim();
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail.trim());

  const canSubmit =
    !!plan &&
    agree.all &&
    signature.trim().length >= 2 &&
    (!needsEmail || emailOk);

  const submit = useCallback(async () => {
    if (!canSubmit || busy || submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    setFormError("");
    try {
      const res = await fetch("/api/quote/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          plan,
          onboarding: {
            // No billing fields: this page no longer asks. The endpoint records
            // "not collected" rather than defaulting to "same as service".
            // The email is only sent when it was asked for; the endpoint fills a
            // blank address and never overwrites one a proposal was sent to.
            ...(needsEmail && emailOk
              ? { customerEmail: contactEmail.trim() }
              : {}),
            preferredStart,
            accessNotes,
            // Only when it names someone; a half-opened, empty section is no one.
            ...(secondOpen && (second.name.trim() || secondPhoneOk)
              ? {
                  secondContact: {
                    name: second.name.trim(),
                    phone: second.phone.trim(),
                    relationship: second.relationship,
                  },
                }
              : {}),
            // One box in the UI, three on the record — the label names all
            // three documents, and accept.ts still demands each one.
            agreeRequirements: agree.all,
            agreeService: agree.all,
            agreePrivacy: agree.all,
            signature: signature.trim(),
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        plan?: string;
      };
      if (res.ok && data.ok)
        setState({
          kind: "accepted",
          plan: data.plan ?? plan,
          jobKind: quote?.proposal.jobKind,
        });
      else {
        submitLock.current = false;
        setFormError(
          "We couldn’t record that. Please try again, or give us a call.",
        );
      }
    } catch {
      submitLock.current = false;
      setFormError("Something went wrong. Please give us a call.");
    } finally {
      setBusy(false);
    }
  }, [
    canSubmit,
    busy,
    token,
    plan,
    // Read for the confirmation's wording. Without it here, the memoised
    // submit could hold the null quote it was created with on first render.
    quote,
    preferredStart,
    accessNotes,
    secondOpen,
    second,
    secondPhoneOk,
    agree,
    signature,
    needsEmail,
    emailOk,
    contactEmail,
  ]);

      {/* The reason sheet.
          One question, six taps, and an optional note nobody is obliged to
          fill in. Every extra field here is a reason to close the tab instead,
          so there is no email box, no signature and no confirmation step: they
          have already decided, and this is a favour they are doing us. */}
  const declineSheet = declineOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Tell us why"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeclineOpen(false);
          }}
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0a1628]">
                  What made the difference?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#6b7280]">
                  One tap is plenty. Nothing here commits you to anything, and
                  your quote stays live either way.
                </p>
              </div>
              <button
                onClick={() => setDeclineOpen(false)}
                aria-label="Close"
                className="-mr-1 -mt-1 rounded-lg p-2 text-[#9aa3b0] hover:bg-[#f1f5f9] hover:text-[#0a1628]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {DECLINE_REASONS.map((r) => (
                <button
                  key={r.key}
                  onClick={() => setDeclineReason(r.key)}
                  aria-pressed={declineReason === r.key}
                  className={`rounded-xl border px-4 py-3 text-left text-[15px] transition-colors ${
                    declineReason === r.key
                      ? "border-brand-blue bg-[#eef6fb] font-semibold text-[#0a1628]"
                      : "border-[#e3e8ef] text-[#374151] hover:border-[#c8d4e0] hover:bg-[#f7f9fc]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <label className="mt-4 block">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">
                Anything else? (optional)
              </span>
              <textarea
                rows={3}
                value={declineNote}
                onChange={(e) => setDeclineNote(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#e3e8ef] p-3 text-[15px] text-[#0a1628] focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue/40"
              />
            </label>

            <button
              onClick={submitDecline}
              disabled={!declineReason || decliningBusy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue py-3.5 text-[15px] font-bold text-white hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {decliningBusy ? "Sending…" : "Send feedback"}
            </button>
            <p className="mt-2 text-center text-xs text-[#9aa3b0]">
              This doesn&rsquo;t cancel anything. You can still accept later.
            </p>
          </div>
        </div>
      ) : null;

  /**
   * The proposal page. Everything before the sign screen is this one page; the
   * screens around it (loading, errors, accepted, confirm and sign) keep the
   * layout below.
   */
  if (quote && step === 1)
    return (
      <>
        <QuoteProposalPage
          quote={quote}
          serviceName={singlePlanLabel}
          heldUntil={
            !pricingStale && quote.expiresAt
              ? proposalDateLabel(quote.expiresAt)
              : ""
          }
          initialPlan={plan}
          onAccept={acceptPlan}
          onDecline={() => setDeclineOpen(true)}
          declinedNote={
            declined ? (
              <p className="text-[13.5px] leading-relaxed text-[#176a2c]">
                <span className="font-semibold">
                  Thank you, that helps.
                </span>{" "}
                {plainDashes(declineReply(declined))}
              </p>
            ) : null
          }
          onDownload={downloadPdf}
          pdfState={pdfState}
        />
        {declineSheet}
      </>
    );

  return (
    <main
      className={`force-static-motion min-h-dvh text-[#0a1628] ${
        signing ? "bg-white font-sans" : "bg-[#eef2f7] px-4 py-10 sm:px-6"
      }`}
    >
      {signing && <QuoteHeader />}
      {/* 1024px, not 768px. At 3xl the two plan cards were ~370px each and every
          benefit bullet wrapped to two lines, which is what made the page feel
          cramped. Long PROSE stays narrower — see the max-w-3xl on the note and
          the scope below; a 1024px-wide paragraph is past a comfortable reading
          measure even when the cards beside it are not. */}
      <div
        className={
          signing
            ? "mx-auto w-full max-w-[880px] px-4 pb-[calc(48px+env(safe-area-inset-bottom))] pt-7 sm:px-6 sm:pb-[calc(64px+env(safe-area-inset-bottom))] sm:pt-10"
            : "mx-auto w-full max-w-5xl"
        }
      >
        {signing && <h1 className="sr-only">Confirm and sign</h1>}
        {!signing && (
        <div className="relative mb-8 text-center">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#6b7280]">
            Suncoast Pool Pros
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            {state.kind === "accepted"
              ? "You’re all set"
              : step === 2
                ? "Confirm and sign"
                : "Your proposal"}
          </h1>
          {/*
            A reachable human. Every other word on this page argues for buying;
            without this the only route to a question was "Call us" in 12px
            gray-500 under the address — the faintest thing on a page asking
            someone to commit to a year of service.

            BELOW md ONLY. On desktop the header row below carries a fuller
            version of this in the space beside the pool, and stacking two phone
            CTAs in the same corner is exactly the duplication that got the old
            "Something not right? Call us" line deleted.

            In normal flow under the title, centred, with a 46px tap target —
            the phone is where it actually gets pressed.

            Hidden on the error state only, which already leads with a
            full-size phone button; two would just look like a mistake.
          */}
          {state.kind !== "error" && (
            <a
              href={PHONE_HREF}
              className={`mt-4 items-center gap-2 rounded-full border border-[#dce7f2] bg-white px-4 py-3 text-sm font-semibold text-[#0a1628] transition-colors hover:border-[#1669AE] hover:bg-[#f3f6fb] ${
                // The header row carries the phone on every width now, so the
                // pill only appears on the screens that have no header row:
                // step 2, loading, accepted, error.
                contactInHeaderRow
                  ? "hidden"
                  : "inline-flex md:absolute md:right-0 md:top-0 md:mt-0 md:py-2"
              }`}
            >
              <Phone className="h-4 w-4 shrink-0 text-[#1669AE]" />
              {!contactInHeaderRow && (
                <span className="hidden lg:inline">Questions?</span>
              )}
              {PHONE_DISPLAY}
            </a>
          )}
        </div>
        )}

        {state.kind === "loading" && (
          <div className="flex justify-center py-16">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#1669AE]" />
          </div>
        )}

        {state.kind === "error" && (
          <div className="rounded-2xl border border-[#f0c8c8] bg-[#fdf1f0] p-6 text-center">
            <AlertCircle className="mx-auto mb-3 h-7 w-7 text-[#c0392b]" />
            <p className="text-[#1f2937]">{state.message}</p>
            <a
              href={PHONE_HREF}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#dce7f2] bg-white px-5 py-3 font-semibold text-[#0a1628] hover:bg-[#f3f6fb]"
            >
              <Phone className="h-4 w-4 text-[#1669AE]" /> {PHONE_DISPLAY}
            </a>
          </div>
        )}

        {state.kind === "accepted" && (
          <div className="rounded-2xl border border-[#bfe7c6] bg-[#eefaf0] p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#bfe7c6] bg-white">
              <Check className="h-7 w-7 text-[#1d7a33]" strokeWidth={3} />
            </div>
            <p className="text-lg font-semibold">
              Your <span className="text-[#0f4d80]">{state.plan}</span>{" "}
              {jobKindOf(state.jobKind) === "recurring" ? "plan" : "job"} is
              confirmed.
            </p>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[#374151]">
              You’ll receive your first invoice on your first scheduled service
              date. We’ll reach out to confirm that date, and with any questions
              we have.
            </p>
            <p className="mt-5 text-sm text-[#6b7280]">
              A copy is on its way to your inbox.
            </p>
          </div>
        )}

        {quote && step === 2 && (
          <>
            {/* Same header row as step 1 — eyebrow and details on the left,
                the same two action links on the right — so moving between the
                steps doesn't feel like moving between two designs. The plan was
                in a bordered card here, which made it the only card above the
                fold and read as another thing to act on. */}
            <div className="mb-8 flex items-start justify-between gap-4 sm:gap-8">
              <div className="min-w-0">
                {/* Above the block, not between the label and the value: it's a
                    back link for the step, and "YOUR PLAN → Pay Annually" is a
                    label/value pair that shouldn't have a control inside it. */}
                <button
                  onClick={() => setStep(1)}
                  className={`-my-1.5 mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-[15px] font-medium text-[#0a1628] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back
                </button>
                {/* Same eyebrow slot as step 1, so the number stays visible on
                    the screen where they sign. */}
                {quote.number ? (
                  <p className="text-[13px] font-[550] uppercase tracking-[0.1em] text-[#4b5563]">
                    Proposal #{quote.number}
                  </p>
                ) : null}
                {/* One line, no "Your plan" label above it. After "Confirm and
                    sign", with a Change plan link right there, a label saying
                    this is the plan is stating the obvious in three lines.

                    The NAME is left exactly as quoted — it's the admin's own
                    tier name and it's what the PDF, the email and the signed
                    record all say. Shortening it to "Annual plan" here would
                    make the page disagree with the document. */}
                {/* THE PRICE COMES FROM WHICHEVER SHAPE THIS QUOTE IS.
                    A chosen tier has its own; a configured plan is resolved
                    from the options; a single-price quote has only
                    proposal.price — and that last one was missing, so the
                    signature screen named the job and left the customer to
                    sign without the number in front of them. */}
                <p className="mt-1 text-[18px] font-semibold tracking-[-0.01em] text-[#0a1628] sm:text-[19px]">
                  {plan}
                  {signingPrice && (
                    <>
                      <span className="font-normal text-[#9aa4b2]"> · </span>
                      <span className="text-[#1669AE]">{signingPrice.amount}</span>
                      {signingPrice.unit && (
                        <span className="text-[14px] font-normal text-[#5b6676]">{signingPrice.unit}</span>
                      )}
                    </>
                  )}
                </p>
              </div>
              <DownloadProposalButton onDownload={downloadPdf} pdfState={pdfState} />
            </div>
            {pdfState === "error" && (
              <p role="alert" className="-mt-5 mb-6 text-[13.5px] text-[#b42318]">
                Couldn’t build the PDF. It’s also attached to the email we sent you.
              </p>
            )}

            {/* A "Billing address" section lived here — same-as-service vs a
                different address, with the full address form behind it.
                Removed: nothing about scheduling or acceptance needs it, and
                billing details are collected when invoicing is set up. Asking
                for an address twice is friction on the one screen that should
                have none. */}


            <section className="mb-5 rounded-[12px] border border-[#e6e9ee] bg-white p-5 sm:p-6">
              <h2 className="font-display text-base font-bold">
                Service agreement
              </h2>

              {/* The chosen plan's own terms, on the screen where the signature
                  happens. They used to sit in a collapsed block on step 1 — a
                  screen nobody signs anything on — which is the wrong place for
                  fine print to earn its keep. Here they're in front of someone
                  at the moment they tick "I've read and agree". */}
              {/* The condition the PRICE assumes — on RECURRING work only, and
                  this is the more important of the two places it is gated.
                  "Pricing assumes the pool is clean and in balanced condition
                  when service begins" is the LAST thing read before a
                  signature, and on a green-to-clean — where the pool being
                  filthy is the entire job — it reads as a trapdoor to raise the
                  price on arrival. Removing it from the PDF while leaving it
                  here would have fixed the copy nobody signs and kept it on the
                  one they do. */}
              {/* A RULED BLOCK, not a tinted panel.
                  This card already IS the container. Boxing the terms inside
                  it made a panel within a panel, and boxing the email field
                  below made a second one in a different tint — two nested
                  containers of equal weight, one of which only informs while
                  the other asks for input. The reader gets no rule for telling
                  them apart, so the section reads as three competing surfaces
                  rather than one form.
                  Fine print earns its quietness from space and a hairline, not
                  from a fill. */}
              <div className="mt-5 border-t border-[#eef1f5] pt-5">
                <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                  {plan ? `${plan}, terms` : "Terms"}
                </h3>
                {chosen?.finePrint?.trim() && (
                  <p className="text-sm leading-relaxed text-[#374151]">
                    {plainDashes(chosen.finePrint.trim())}
                  </p>
                )}
                {showsConditionTerm(jobKindOf(quote.proposal?.jobKind)) && (
                  <p
                    className={`text-sm leading-relaxed text-[#374151] ${chosen?.finePrint?.trim() ? "mt-2" : ""}`}
                  >
                    {plainDashes(PRICING_CONDITION_TERM)}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#6b7280]">
                  The full scope of work is in your proposal.
                </p>
              </div>

              {/* The agreement comes after the terms it refers to. */}
              <div className="mt-5 border-t border-[#eef1f5] pt-5">
              {/* ONE box, three consents on the record.
                  Three separate ticks put four micro-decisions between a
                  customer who has already chosen a plan and the signature —
                  and every one is a place to stall at the highest-intent
                  moment on the whole page. A single consent that NAMES each
                  document is the standard pattern and is no weaker for it:
                  what makes consent informed is that the terms were
                  identified and reachable, not the number of boxes.

                  The stored record is unchanged. accept.ts still requires
                  agreeRequirements, agreeService and agreePrivacy
                  independently, and submit() still sends all three — so the
                  audit trail says exactly what it said before. */}
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#1f2937]">
                <input
                  type="checkbox"
                  checked={agree.all}
                  onChange={(e) => setAgree({ all: e.target.checked })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-blue"
                />
                <span>
                  I&rsquo;ve read and agree to the service requirements, access
                  to the pool, an operational pump and filter, and a working
                  outside hose, and to the{" "}
                  <a
                    href="/service-agreement/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0f4d80] underline"
                  >
                    Service Agreement
                  </a>{" "}
                  and{" "}
                  <a
                    href="/privacy-policy/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0f4d80] underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              </div>

              {/*
                A ruled signature line, not another boxed form field.

                Every signed document does it this way — the name sits ON a
                rule, with "Signature" and the date captioned beneath — and it
                makes "your typed name IS the signature" legible without a
                caption explaining the concept. The previous version was a
                labelled input with a pen icon next to it, which read as a form
                asking for your name rather than a document being signed.

                Caveat is the site's script face (already used on the homepage)
                and is declared globally, so it swaps in when step 2 renders
                rather than being preloaded for a page that may never reach it.
              */}
              {/*
                Shown only when the quote carries no email — a texted lead who
                never gave one. It sits HERE, directly above the signature,
                rather than up in "Getting started" where it used to live.

                Two reasons. It is REQUIRED to submit, and that section is
                headed "(optional)" — a required field inside an optional
                section is a trap: you fill in what looks like it matters, press
                the button and get bounced back up the page with no idea why.
                And an address handed over at the moment of signing reads as
                part of completing the document, which is what it is, rather
                than as one more thing being collected.
              */}
              {/* An ordinary labelled field, styled like the two in "Getting
                  started" above — same label weight, same helper line, same
                  input. It is a question the form is asking, so it should look
                  like the other questions the form asks; the tinted box made it
                  look like a notice. */}
              {needsEmail && (
                <div className="mt-5 border-t border-[#eef1f5] pt-5">
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-semibold text-[#1f2937]"
                  >
                    Where should we send your signed copy?
                  </label>
                  <p className="mt-1 text-xs leading-relaxed text-[#6b7280]">
                    We don&rsquo;t have an email address for you yet. Your
                    confirmation and every service report after a visit go here.
                  </p>
                  <input
                    id="contact-email"
                    className={`${field} mt-2`}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                  {contactEmail.trim() !== "" && !emailOk && (
                    <p className="mt-1.5 text-xs text-[#c0392b]">
                      That doesn&rsquo;t look like an email address.
                    </p>
                  )}
                </div>
              )}

              {/* The heavier rule: everything above is the agreement being
                  read, everything below is it being signed. The hairlines
                  inside the block separate items; this one separates acts. */}
              <div className="mt-5 border-t border-[#eef1f5] pt-5">
                <label
                  htmlFor="signature"
                  className="block text-sm font-semibold text-[#1f2937]"
                >
                  Sign to accept
                </label>
                <div className="mt-4 border-b-2 border-[#9fb3c8] transition-colors focus-within:border-[#1669AE]">
                  {/* The empty line is an INSTRUCTION in plain type, never the
                      customer's name in the handwriting face — a grey "Marjan
                      Toosi" in script on the signature line read as already
                      signed. The script face arrives with the first keystroke. */}
                  <input
                    id="signature"
                    className={`h-12 w-full bg-transparent pb-1 text-[#0a1628] placeholder-[#9aa4b2] focus:outline-none ${
                      signature ? "text-3xl" : "text-base"
                    }`}
                    style={
                      signature
                        ? { fontFamily: '"Caveat", cursive', fontWeight: 700 }
                        : undefined
                    }
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    placeholder="Type your full name to sign"
                    autoComplete="name"
                  />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                    Signature
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-[#9aa4b2]">
                    {proposalDateLabel()}
                  </span>
                </div>
                <p className="mt-4 max-w-3xl text-xs leading-relaxed text-[#6b7280]">
                  Typing your name is your electronic signature. We record it
                  with the date, time and IP address as proof of acceptance.
                </p>
                {/* Said here, at the moment of signing, because accept.ts texts
                    the number on the quote straight away. The Privacy Policy
                    holds the full SMS terms; this is the line nobody has to
                    open a link to read. */}
                <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#6b7280]">
                  You&rsquo;ll get a welcome text from us at {PHONE_DISPLAY}.
                  Msg &amp; data rates may apply. Reply STOP to opt out.
                </p>
              </div>
            </section>

            <section className="mb-5 rounded-[12px] border border-[#e6e9ee] bg-white p-5 sm:p-6">
              {/* Always "(optional)" now. The email field that used to sit in
                  here was the one REQUIRED thing in an optional section; it has
                  moved next to the signature. */}
              <h2 className="mb-3 font-display text-base font-bold">
                Getting started{" "}
                <span className="text-sm font-normal text-[#6b7280]">
                  (optional)
                </span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Asked as a question, and about how SOON rather than "preferred
                    start date" — a form label invites a form answer, and this is
                    the field where someone quietly decides whether they're
                    starting this week or thinking about next month. */}
                <label className="text-sm text-[#6b7280]">
                  How soon would you like us to start?
                  <input
                    className={`${field} mt-1`}
                    type="date"
                    value={preferredStart}
                    // A start date in the past isn't a preference, it's a typo.
                    min={today}
                    onChange={(e) => setPreferredStart(e.target.value)}
                  />
                </label>
                <label className="text-sm text-[#6b7280]">
                  Gate code, pets, anything we should know
                  <input
                    className={`${field} mt-1`}
                    value={accessNotes}
                    onChange={(e) => setAccessNotes(e.target.value)}
                  />
                </label>
              </div>
              {secondOpen ? (
                <div className="mt-4 border-t border-[#eef1f5] pt-4">
                  <p className="text-sm font-semibold text-[#1f2937]">
                    Another contact
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#6b7280]">
                    Someone we can reach about access or a visit. We won&rsquo;t
                    add them to anything or send them marketing.
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="text-sm text-[#6b7280]">
                      Name
                      <input
                        className={`${field} mt-1`}
                        autoComplete="off"
                        value={second.name}
                        onChange={(e) =>
                          setSecond((s) => ({ ...s, name: e.target.value }))
                        }
                      />
                    </label>
                    <label className="text-sm text-[#6b7280]">
                      Mobile
                      <input
                        className={`${field} mt-1`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="off"
                        value={second.phone}
                        onChange={(e) =>
                          setSecond((s) => ({ ...s, phone: e.target.value }))
                        }
                      />
                    </label>
                    <label className="text-sm text-[#6b7280]">
                      They&rsquo;re my
                      <select
                        className={`${field} mt-1`}
                        value={second.relationship}
                        onChange={(e) =>
                          setSecond((s) => ({
                            ...s,
                            relationship: e.target.value,
                          }))
                        }
                      >
                        <option value="">Choose…</option>
                        <option>Spouse / partner</option>
                        <option>Property manager</option>
                        <option>Family member</option>
                        <option>Other</option>
                      </select>
                    </label>
                  </div>
                  {secondDigits.length > 0 && !secondPhoneOk && (
                    <p className="mt-1.5 text-xs text-[#c0392b]">
                      That doesn&rsquo;t look like a phone number.
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="mt-3 text-left text-sm font-semibold text-[#1669AE] hover:underline"
                  onClick={() => setSecondOpen(true)}
                >
                  <span className="sm:hidden">+ Add another contact</span>
                  <span className="hidden sm:inline">
                    + Add another contact (spouse, property manager…)
                  </span>
                </button>
              )}
              <p className="mt-3 text-xs text-[#6b7280]">
                We&rsquo;ll confirm your first visit with you. The sooner you
                start, the sooner your pool is on a routine.
              </p>
            </section>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-xl border border-[#f0c8c8] bg-[#fdf1f0] px-4 py-3 text-sm text-[#8c2f22]"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-[#c0392b]" />
                {formError}
              </div>
            )}

            {pricingStale ? (
              <div className="rounded-xl border border-[#e0c9a0] bg-[#fdf6e9] p-5 text-center">
                <p className="font-semibold text-[#0a1628]">
                  This pricing is from {proposalDateLabel(quote.createdAt)}.
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6b5836]">
                  Give us a call and we&rsquo;ll confirm it still stands, or
                  send you a fresh quote. It only takes a minute.
                </p>
                <a
                  href={PHONE_HREF}
                  className={`mt-4 inline-flex h-[52px] items-center justify-center gap-2 rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#135d9b] ${QUOTE_FOCUS}`}
                >
                  <Phone className="h-5 w-5" /> {PHONE_DISPLAY}
                </a>
              </div>
            ) : (
              <button
                onClick={submit}
                disabled={!canSubmit || busy}
                className={`flex h-[52px] w-full items-center justify-center gap-3 rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white sm:ml-auto sm:h-12 sm:w-fit transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#1669AE] ${QUOTE_FOCUS}`}
              >
                {busy ? (
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                ) : null}
                {busy ? "Confirming…" : "Submit and confirm"}
              </button>
            )}
            {!pricingStale && !canSubmit && (
              <p className="mt-2 text-center text-xs text-[#6b7280] sm:text-right">
                {needsEmail && !emailOk
                  ? "Add your email, tick the box and type your name to continue."
                  : "Tick the box and type your name to continue."}
              </p>
            )}
          </>
        )}
      </div>

      {declineSheet}
    </main>
  );
};
