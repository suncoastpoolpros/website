import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, LoaderCircle, AlertCircle, Phone, ArrowLeft, CalendarDays, ChevronDown, X } from "lucide-react";
import { usePageMeta, FONTS } from "@/lib/usePageMeta";
import { fetchQuote, takeQuotePrefetch } from "@/lib/quotePrefetch";
import { parseQuoteLink, quoteUrl } from "@/lib/quoteLinks";
import { PRICING_CONDITION_TERM } from "@/components/admin/proposalTerms";
import { jobKindOf, jobKindLabel, showsConditionTerm } from "@/components/admin/jobKinds";
import { cadenceLabel } from "@/components/admin/serviceCadence";
import type { DeclineReasonKey } from "@/components/admin/declineReasons";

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
import { QuoteProposalPage, type QuoteView } from "@/components/quote/QuoteProposalPage";
import { DeclineSheet } from "@/components/quote/DeclineSheet";
import type { AskResult, ReplyMethod } from "@/components/quote/AskQuestion";
import {
  DownloadProposalButton,
  QUOTE_COLUMN,
  QUOTE_FOCUS,
  QUOTE_PAGE,
  QuoteHeader,
  QuoteSkeleton,
} from "@/components/quote/QuoteHeader";
import {
  billedOnceTotal,
  firstMonthLine,
  firstMonthOfferOf,
  firstMonthPrice,
  formatMoney,
  parseDisplayPrice,
  plainDashes,
  planSentenceName,
  shownPlanName,
} from "@/lib/quotePage";

/**
 * Where a quote link lands. Three URL shapes, one page (see @/lib/quoteLinks):
 *
 *   /quote-1042-k7m2p9x     the link in a text
 *   /approve-1042-k7m2p9x   the link in an email
 *   /approve/?t=<token>     legacy, and permanent: these are sitting in
 *                           customers' inboxes and cannot be reissued
 *
 * /approve/ is the prerendered route; the first two reach it via a rewrite in
 * public/_redirects plus the catch-all in App.tsx, because there can be no
 * static route per quote.
 *
 * One white page and one header, with five things that can sit under it:
 *   loading   the placeholder (also what the prerendered HTML carries)
 *   step 1    the proposal (QuoteProposalPage). Its button carries the chosen
 *             option forward; it does not accept anything.
 *   step 2    confirm and sign: the terms, the agreement, a typed signature
 *   accepted  the confirmation, also shown when an accepted link is reopened
 *   error     not found or expired (final), or could not load (Try again)
 *
 * ACCEPTANCE HAPPENS AT THE END OF STEP 2, not on choosing a plan. The service
 * agreement treats submission of the onboarding form as legally binding
 * acceptance, so recording it on a plan tap would claim agreement to terms the
 * customer hadn't yet been shown.
 */
/**
 * The name to thank them by: "Address this proposal to" when the quote has it,
 * otherwise a first name ("Timms, Jonathan" reads Jonathan). Blank for none.
 */
const greetingName = (q: QuoteView | null): string => {
  if (!q) return "";
  if (typeof q.proposal.addressTo === "string") return q.proposal.addressTo.trim();
  const t = q.customerName.trim();
  const given = t.includes(",") ? t.slice(t.indexOf(",") + 1).trim() : t;
  const first = given.split(/\s+/)[0] ?? "";
  return first.length > 1 ? first : "";
};

type Quote = QuoteView & {
  createdAt: string;
  acceptedAt: string | null;
  acceptedPlan: string | null;
  /** When they declined it, if they did. Accepting clears it. */
  declinedAt?: string | null;
};

/**
 * The accepted plan as the page named it ("Pay yearly" for a stored "Pay
 * Annually"), for the confirmation. Only an offered plan is renamed; a
 * one-price quote's label ("Weekly service") is used as recorded.
 */
const planShownAs = (q: QuoteView | null | undefined, name: string): string => {
  const tier =
    q?.proposal.pricingMode === "tiers" ? (q.proposal.tiers ?? []).find((t) => t.name === name) : undefined;
  return tier ? shownPlanName(tier) : name;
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
  | { kind: "accepted"; plan: string; jobKind?: string; shown?: string }
  /** `retry`: the failure may pass (no answer, or a server fault), so offer
   *  to try again. A quote that is gone or expired has no retry. */
  | { kind: "error"; message: string; retry?: boolean };

const field =
  "h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 text-[#0a1628] placeholder-[#9aa4b2] focus:border-[#1669AE] focus:outline-none";

/**
 * "How soon would you like us to start?" as a date PICKER, not a text box.
 *
 * An empty native date input on iOS is a blank white box, the same as the text
 * field beside it, so nothing said "tap here for a calendar". The visible
 * control is a calendar icon, "Choose a date" (or the date chosen) and a
 * chevron; the real input sits over it, invisible, so a tap still opens the
 * phone's own date picker. Desktop Chrome only opens its calendar from the
 * input's icon, hence showPicker() on click.
 */
const StartDatePicker = ({
  id,
  value,
  min,
  onChange,
}: {
  id: string;
  value: string;
  min: string;
  onChange: (v: string) => void;
}) => {
  // "2026-12-07" read as a LOCAL date: new Date("2026-12-07") is UTC midnight,
  // which in Florida is the evening before.
  const label = (() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return "";
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  })();
  return (
    <div className="relative mt-1 h-12 rounded-xl border border-[#cbd5e1] bg-white transition-[border-color,box-shadow] hover:border-[#9fb3c8] focus-within:border-[#1669AE] focus-within:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]">
      <div aria-hidden="true" className="pointer-events-none flex h-full items-center gap-3 pl-3 pr-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eaf3fb] text-[#1669AE]">
          <CalendarDays className="h-[18px] w-[18px]" />
        </span>
        <span className={`min-w-0 flex-1 truncate text-[16px] ${label ? "font-medium text-[#0a1628]" : "text-[#5b6676]"}`}>
          {label || "Choose a date"}
        </span>
        {!label && <ChevronDown className="h-4 w-4 shrink-0 text-[#6b7280]" />}
      </div>
      {/* 16px, though invisible: iOS zooms the page into a focused field under 16px. */}
      <input
        id={id}
        type="date"
        value={value}
        // A start date in the past isn't a preference, it's a typo.
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            // Not supported, or already open: the input's own behaviour stands.
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-xl text-[16px] opacity-0"
      />
      {label && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear the start date"
          className={`absolute right-1.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f1f5f9] hover:text-[#0a1628] ${QUOTE_FOCUS}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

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
    // Geist only: the quote paints no Montserrat (the header's name is Geist).
    fontPreload: [FONTS.geist],
  });

  const [state, setState] = useState<State>({ kind: "loading" });
  /** 1 = the proposal page, 2 = confirm and sign. */
  const [step, setStep] = useState<1 | 2>(1);
  /**
   * When they declined, from the server on load or from the popup just now.
   * Declined: the page says so above the buttons and hides Decline, and
   * "Choose my start date" still works (until the pricing date).
   */
  const [declinedAt, setDeclinedAt] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState<DeclineReasonKey | null>(null);
  const [declineNote, setDeclineNote] = useState("");
  const [decliningBusy, setDecliningBusy] = useState(false);
  const [declineError, setDeclineError] = useState("");
  /** The popup is showing its "Proposal declined" confirmation. */
  const [declineDone, setDeclineDone] = useState(false);

  /**
   * Decline the proposal. The reason is optional.
   *
   * A failure IS shown, unlike when this only collected feedback: the
   * customer is about to be told the proposal is closed, so it has to be.
   */
  const submitDecline = async () => {
    if (decliningBusy) return;
    setDecliningBusy(true);
    setDeclineError("");
    try {
      const res = await fetch("/api/quote/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, reason: declineReason ?? "", note: declineNote.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; alreadyAccepted?: boolean };
      if (res.ok && data.ok && data.alreadyAccepted) {
        setDeclineError(`This proposal has already been accepted. If that’s not right, call or text ${PHONE_DISPLAY}.`);
      } else if (res.ok && data.ok) {
        setDeclinedAt(new Date().toISOString());
        setDeclineDone(true);
      } else {
        setDeclineError(`We couldn’t record that just now. Please try again, or call or text ${PHONE_DISPLAY}.`);
      }
    } catch {
      setDeclineError(`We couldn’t record that just now. Please try again, or call or text ${PHONE_DISPLAY}.`);
    } finally {
      setDecliningBusy(false);
    }
  };
  const [plan, setPlan] = useState("");
  const [busy, setBusy] = useState(false);
  /**
   * The double-submit lock. `busy` is state, so two taps inside one frame both
   * read it as false before React re-renders; a ref flips synchronously. Taken
   * on the first tap and only released if the request FAILED — after a success
   * the page is done, and a signing must never be sent twice (it creates the
   * billed customer and sends the emails). The server refuses a second
   * acceptance as well.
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

  /** The link the customer arrived on. Three shapes are honoured: see parseQuoteLink. */
  const link =
    typeof window === "undefined"
      ? null
      : parseQuoteLink(window.location.pathname, window.location.search);
  const token = link?.token ?? "";

  /**
   * This is the one light page on a dark site, and `html, body { background:
   * #07111c }` is global (it exists so the iOS safe area isn't white: see
   * CLAUDE.md). Left alone, rubber-band overscroll on a phone reveals a band of
   * near-black above and below a white document, which reads as broken.
   *
   * White for every screen of a quote, so nothing changes colour as it loads.
   * Set while this page is mounted and restored on unmount, so in-app
   * navigation away from here puts the dark site back exactly as it was.
   */
  useEffect(() => {
    const { style } = document.documentElement;
    const body = document.body.style;
    const prevHtml = style.background;
    const prevBody = body.background;
    style.background = "#ffffff";
    body.background = "#ffffff";
    return () => {
      style.background = prevHtml;
      body.background = prevBody;
    };
  }, []);

  /** Bumped by "Try again" to load the quote afresh. */
  const [attempt, setAttempt] = useState(0);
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
    /*
     * The first try takes the request the page's <head> already started (see
     * quotePrefetch.ts), so the quote is asked for once and arrives sooner.
     *
     * A QUOTE THAT DOES NOT ANSWER GETS ONE MORE TRY, quietly. A phone coming
     * out of a tunnel, or a brief fault at the server, should not put "something
     * went wrong" in front of a customer who has just tapped the link in our
     * email. A definite answer (not found, expired) is final and is not retried.
     */
    const load = async () => {
      for (let tries = 0; tries < 2; tries += 1) {
        try {
          const started = tries === 0 && attempt === 0 ? takeQuotePrefetch(token) : null;
          const res = await (started ?? fetchQuote(token));
          if (!active) return;
          const data = res.data as { ok?: boolean; quote?: Quote; error?: string };
          if (res.ok && data.ok && data.quote) {
            const q = data.quote;
            if (q.acceptedAt && q.acceptedPlan)
              setState({
                kind: "accepted",
                plan: q.acceptedPlan,
                jobKind: q.proposal?.jobKind,
                shown: planShownAs(q, q.acceptedPlan),
              });
            else {
              setDeclinedAt(q.declinedAt ?? null);
              setState({ kind: "ready", quote: q });
            }
            return;
          }
          if (res.status < 500 && res.status !== 429) {
            setState({
              kind: "error",
              message:
                data.error === "expired"
                  ? "This quote has expired. Give us a call and we’ll send a fresh one."
                  : "We couldn’t find that quote. Please use the button in your email, or give us a call.",
            });
            return;
          }
        } catch {
          /* no answer at all: fall through to the second try */
        }
        if (!active) return;
        if (tries === 0) await new Promise((r) => window.setTimeout(r, 800));
        if (!active) return;
      }
      setState({
        kind: "error",
        message:
          "We couldn’t load your quote just now. Check your connection and try again, or give us a call.",
        retry: true,
      });
    };
    void load();
    return () => {
      active = false;
    };
  }, [token, attempt]);

  const quote = state.kind === "ready" ? state.quote : null;
  /**
   * Old pricing: readable, not signable. The proposal still renders in full —
   * they were sent it and may have saved or forwarded the link — but accepting
   * would lock in a figure that may no longer hold, so the last step routes to
   * a phone call instead of a signature.
   */
  const pricingStale = !!quote?.pricingStale;
  /*
   * The plans this quote OFFERS, by the same rule as the proposal page: none
   * unless it was sent as two plans. A one-price quote can still carry plan
   * cards from switching shapes in the builder, and the customer never saw
   * them.
   */
  const tiers =
    quote?.proposal.pricingMode === "tiers"
      ? (quote.proposal.tiers ?? []).filter((t) => t.name?.trim())
      : [];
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
   * The terms printed above the signature for the chosen plan.
   *
   * A later plan is the first one plus its own extras ("Everything in Pay
   * Monthly, plus:" on the PDF), so the first plan's terms are its terms too.
   * Showing only the chosen plan's own put the yearly signer in front of the
   * free-month terms and NOT the filter service's limits, which the monthly
   * signer of the very same service did see. The PDF prints both.
   */
  const planTerms = (() => {
    if (!chosen) return [] as string[];
    const own = chosen.finePrint?.trim() ?? "";
    const base = chosen !== tiers[0] ? (tiers[0]?.finePrint?.trim() ?? "") : "";
    return [base, own].filter((t, i, all) => t && all.indexOf(t) === i);
  })();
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
  /*
   * The door hanger offer, when the chosen plan is billed monthly: the first
   * month under the price, so they sign knowing both numbers. A yearly plan
   * never gets it (the quote page said so on that plan).
   */
  const offer = quote ? firstMonthOfferOf(quote.proposal) : null;
  const signingFirstMonth = firstMonthPrice(
    offer,
    chosen?.price ?? quote?.proposal.price,
    chosenTotal !== null,
  );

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
        // Printed in the closing line: where to go to accept. Always the
        // current version: the PDF is rebuilt from the stored quote each time.
        acceptUrl: quoteUrl(window.location.origin, token, quote.number),
      });
      downloadBlob(blob, proposalFilename(quote.customerName, quote.number));
      setPdfState("idle");
    } catch {
      // The PDF is attached to their email too, so this is a convenience
      // failing, not a dead end — the message below says so.
      setPdfState("error");
    }
  }, [quote, pdfState, token, fetchPhotos]);

  /**
   * Move to the signing step, as its own history entry.
   *
   * Without the entry, the phone's Back gesture on the sign screen left the
   * quote altogether (back to the inbox, or a blank tab), which reads as the
   * page breaking at the moment someone is about to sign. With it, Back
   * returns to the quote, the same as the "Back" link.
   *
   * The router keeps its own values in history.state, so they are carried over.
   */
  const goToConfirm = useCallback(() => {
    setStep(2);
    try {
      window.history.pushState({ ...(window.history.state ?? {}), scppStep: 2 }, "");
    } catch {
      /* no history entry: the Back link still works */
    }
    window.scrollTo({ top: 0 });
  }, []);

  /** The sign screen's "Back": undo that entry when there is one. */
  const backToQuote = useCallback(() => {
    if (window.history.state?.scppStep === 2) window.history.back();
    else setStep(1);
  }, []);

  useEffect(() => {
    // A reload keeps history.state but starts on the quote, so drop the marker
    // or the next Back would open the sign screen instead of leaving it.
    if (window.history.state?.scppStep === 2) {
      try {
        window.history.replaceState({ ...window.history.state, scppStep: undefined }, "");
      } catch {
        /* nothing to tidy */
      }
    }
    const onPop = () => setStep(window.history.state?.scppStep === 2 ? 2 : 1);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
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
          shown: planShownAs(quote, data.plan ?? plan),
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

  /** A question from the box at the foot of the quote (see AskQuestion). */
  const askQuestion = useCallback(
    async (question: string, method: ReplyMethod, contact: string): Promise<AskResult> => {
      try {
        const res = await fetch("/api/quote/question", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, question, method, replyTo: contact }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (res.ok && data.ok) return "ok";
        if (data.error === "too_many") return "too_many";
        if (data.error === "reply_to") return "reply_to";
        return "error";
      } catch {
        return "error";
      }
    },
    [token],
  );

  /** The reason sheet behind Decline (see DeclineSheet). */
  const closeDecline = useCallback(() => {
    setDeclineOpen(false);
    setDeclineDone(false);
    setDeclineError("");
  }, []);
  const declineSheet = declineOpen ? (
    <DeclineSheet
      reason={declineReason}
      onReason={setDeclineReason}
      note={declineNote}
      onNote={setDeclineNote}
      busy={decliningBusy}
      error={declineError}
      done={declineDone}
      firstName={greetingName(quote)}
      onSubmit={submitDecline}
      onClose={closeDecline}
    />
  ) : null;

  /*
   * ONE PAGE AND ONE HEADER FOR EVERY STATE. The white page and the letterhead
   * are drawn once and stay mounted while what is under them changes: the
   * loading placeholder, the proposal, the sign screen, the confirmation or an
   * error. They used to be separate screens with separate headers, so a quote
   * opened on a grey loading screen and then swapped to the white proposal.
   */
  return (
    <div className={QUOTE_PAGE}>
      <QuoteHeader />

      {state.kind === "loading" && <QuoteSkeleton />}

      {state.kind === "error" && (
        <main className={QUOTE_COLUMN}>
          <h1 className="sr-only">Your proposal</h1>
          <div
            role="alert"
            className="rounded-[12px] border border-[#f0c8c8] bg-[#fdf1f0] p-6 text-center"
          >
            <AlertCircle aria-hidden="true" className="mx-auto mb-3 h-7 w-7 text-[#c0392b]" />
            <p className="text-[#1f2937]">{state.message}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {state.retry && (
                <button
                  type="button"
                  onClick={() => {
                    setState({ kind: "loading" });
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

      {state.kind === "accepted" && (
        <main className={QUOTE_COLUMN}>
          <div className="rounded-[12px] border border-[#bfe7c6] bg-[#f3fbf5] px-6 py-9 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#bfe7c6] bg-white">
              <Check aria-hidden="true" className="h-7 w-7 text-[#1d7a33]" strokeWidth={3} />
            </div>
            <h1 className="text-[26px] font-[550] leading-tight tracking-[-0.02em] sm:text-[28px]">
              You’re all set
            </h1>
            <p className="mt-2 text-lg font-semibold">
              Your <span className="text-[#0f4d80]">{planSentenceName(state.shown ?? state.plan)}</span>{" "}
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
        </main>
      )}

      {quote && step === 1 && (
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
          declinedOn={declinedAt ? proposalDateLabel(declinedAt) : null}
          onDownload={downloadPdf}
          pdfState={pdfState}
          onAsk={askQuestion}
        />
      )}

      {quote && step === 2 && (
        <main className="mx-auto w-full max-w-[880px] px-4 pb-[calc(48px+env(safe-area-inset-bottom))] pt-7 sm:px-6 sm:pb-[calc(64px+env(safe-area-inset-bottom))] sm:pt-10">
          <h1 className="sr-only">Confirm and sign</h1>
          {/* The bar under the header: back, the proposal number, what is
              being signed for and its price, and the download. */}
          <div className="mb-8 flex items-start justify-between gap-4 sm:gap-8">
            <div className="min-w-0">
              <button
                onClick={backToQuote}
                className={`-my-1.5 mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-[15px] font-medium text-[#0a1628] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back
              </button>
              {/* The number stays visible on the screen where they sign. */}
              {quote.number ? (
                <p className="text-[13px] font-[550] uppercase tracking-[0.1em] text-[#4b5563]">
                  Proposal #{quote.number}
                </p>
              ) : null}
              {/* The NAME is the one the customer picked on the page
                  (shownPlanName: "Pay yearly"), which the PDF and the
                  confirmation email also print. The signed record keeps the
                  stored name ("Pay Annually"); only the office reads that. */}
              {/* THE PRICE COMES FROM WHICHEVER SHAPE THIS QUOTE IS.
                  A chosen tier has its own; a configured plan is resolved
                  from the options; a single-price quote has only
                  proposal.price — and that last one was missing, so the
                  signature screen named the job and left the customer to
                  sign without the number in front of them. */}
              <p className="mt-1 text-[18px] font-semibold tracking-[-0.01em] text-[#0a1628] sm:text-[19px]">
                {chosen ? shownPlanName(chosen) : plan}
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
              {offer && signingFirstMonth !== null && signingPrice && (
                <p className="mt-1 text-[14px] font-semibold text-[#1669AE]">
                  {firstMonthLine(offer, signingFirstMonth)}, then {signingPrice.amount}
                  {signingPrice.unit}
                </p>
              )}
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
            {/* Always "(optional)" now. The email field that used to sit in
                here was the one REQUIRED thing in an optional section; it has
                moved next to the signature.
                ABOVE the agreement: the optional details first, then the
                agreement, then the signature, then Submit. Signing is the
                last thing done, right above the button that sends it. */}
            <h2 className="mb-3 font-display text-base font-bold">
              Getting started{" "}
              <span className="text-sm font-normal text-[#6b7280]">
                (optional)
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-sm text-[#6b7280]">
                Gate code, pets, anything we should know
                <input
                  className={`${field} mt-1`}
                  value={accessNotes}
                  onChange={(e) => setAccessNotes(e.target.value)}
                />
              </label>
              {/* Asked as a question, and about how SOON rather than "preferred
                  start date" — a form label invites a form answer, and this is
                  the field where someone quietly decides whether they're
                  starting this week or thinking about next month. */}
              <div>
                <label htmlFor="preferred-start" className="block text-sm text-[#6b7280]">
                  How soon would you like us to start?
                </label>
                <StartDatePicker
                  id="preferred-start"
                  value={preferredStart}
                  min={today}
                  onChange={setPreferredStart}
                />
              </div>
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

          <section className="mb-5 rounded-[12px] border border-[#e6e9ee] bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-bold">
              Service agreement
            </h2>

            {/* The chosen plan's own terms, in front of someone at the moment
                they tick "I've read and agree". */}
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
                Before we start
              </h3>
              {planTerms.map((t, i) => (
                <p key={i} className={`text-sm leading-relaxed text-[#374151] ${i ? "mt-2" : ""}`}>
                  {plainDashes(t)}
                </p>
              ))}
              {showsConditionTerm(jobKindOf(quote.proposal?.jobKind)) && (
                <p
                  className={`text-sm leading-relaxed text-[#374151] ${planTerms.length ? "mt-2" : ""}`}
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
            {/* A 24px box of our own: the native one is 16px on a phone, too
                small to find and hit at the one tick that matters. */}
            <label className="flex cursor-pointer items-start gap-3.5 text-sm leading-relaxed text-[#1f2937]">
              <span className="relative mt-px flex h-6 w-6 shrink-0">
                <input
                  type="checkbox"
                  checked={agree.all}
                  onChange={(e) => setAgree({ all: e.target.checked })}
                  className={`peer h-6 w-6 cursor-pointer appearance-none rounded-[6px] border-2 border-[#9aa4b2] bg-white transition-colors checked:border-[#1669AE] checked:bg-[#1669AE] hover:border-[#1669AE] ${QUOTE_FOCUS}`}
                />
                <Check
                  aria-hidden="true"
                  strokeWidth={3}
                  className="pointer-events-none absolute left-1 top-1 h-4 w-4 text-white opacity-0 peer-checked:opacity-100"
                />
              </span>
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
            </div>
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
                className="btn-primary mt-4 h-[52px] gap-2 px-6 text-[16px]"
              >
                <Phone className="h-5 w-5" /> {PHONE_DISPLAY}
              </a>
            </div>
          ) : (
            <button
              onClick={submit}
              disabled={!canSubmit || busy}
              className="btn-primary flex h-[52px] w-full gap-3 px-6 text-[16px] disabled:cursor-not-allowed sm:ml-auto sm:h-12 sm:w-fit"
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
        </main>
      )}

      {declineSheet}
    </div>
  );
};
