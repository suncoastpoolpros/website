import { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  CheckCircle,
  Check,
  AlertCircle,
  Trash2,
  Calculator,
  FilePlus2,
  ChevronDown,
  X,
  Link2,
  Building2,
  ArrowRight,
  Repeat,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  FieldShell,
  fieldClass,
  selectClass,
  textareaClass,
  hintClass,
  labelClass,
  selectTone,
} from "./adminStackedFields";
import { ADMIN_BELOW_HEADER, ADMIN_COLUMN } from "./adminTheme";
import { BuilderActionBar } from "./BuilderActionBar";
import { PreviewPanel } from "./PreviewPanel";
import { useProposalDraft } from "@/lib/useAdminDraft";
import {
  sendProposal,
  saveQuoteOnly,
  previewProposal,
  reserveProposalNumber,
  formatPrice,
  tierDelta,
  type EmailOverrides,
  composeCustomerName,
  addressToOf,
  type CustomerInfo,
  type PricingMode,
  splitTierIncludes,
  type ProposalData,
  type ProposalPreview,
  type Tier,
} from "@/lib/adminApi";
import { blobToBase64 } from "@/lib/adminMedia";
import {
  proposalDateLabel,
  proposalFilename,
  renderProposalPdf,
} from "@/lib/proposalPdf";
import { toTitleCase, formatUsPhone } from "@/lib/textFormat";
import { BUILDER_OFFERS, offerEndLabel, type DoorHangerOffer } from "@/lib/doorHangerOffer";
import {
  billedOnceTotal,
  firstMonthLine,
  firstMonthOfferName,
  firstMonthOfferOf,
  firstMonthPrice,
  firstMonthYearlyNote,
} from "@/lib/quotePage";
import { Section, PreviewBlock, PreviewRow, CollapsibleSection} from "./adminUi";
import { PhotoPicker } from "./PhotoPicker";
import { EmailReview } from "./EmailReview";
import { SANITIZATION_TYPES } from "./sanitization";
import { SCOPE_TEMPLATES } from "./scopeTemplates";
import { CADENCES, cadenceOf } from "./serviceCadence";
import { suggestGallonsRange } from "./poolVolume";
import {
  JOB_KINDS,
  jobAssurances,
  jobKindOf,
  showsExtrasTable,
  trustHeading,
  type JobKind,
} from "./jobKinds";
import { ADDON_PRESETS } from "./addonPresets";
import { defaultPriceConditions, isDefaultPriceConditions } from "./proposalTerms";
import {
  benefitsFootnote,
  BENEFITS_HEADING,
  includedBenefits,
} from "./proposalBenefits";
import {
  EXTRAS_COL_THEIRS,
  extrasIntroFor,
  EXTRAS_COL_YOURS,
  EXTRAS_HEADING,
  EXTRAS_INCLUDED_LABEL,
  EXTRAS_NOTE,
  includedExtras,
} from "./includedExtras";
import {
  PRESET_VERSION,
  buildTiers,
  syncFilterService,
  syncTierPrices,
  upgradeTierWording,
} from "./tierPresets";
import {
  FILTER_TYPES,
  inclusionQuestion,
  supportsFilterService,
} from "./filterService";

// Plain input (no floating label) for the add-on rows.
const addonInput = fieldClass;

type SendStatus =
  | { kind: "idle" }
  /** Reserving the number and rendering the email for the review step. */
  | { kind: "preparing" }
  /** The review step is open. Nothing has been sent; nothing is saved. */
  | { kind: "review" }
  | { kind: "sending" }
  | { kind: "saving" }
  /** `stored: false` = emailed, but the quote was NOT saved. See the sent screen. */
  | { kind: "sent"; stored: boolean; email: string; attached: boolean }
  /** Saved without emailing — the link is the deliverable, so it's shown to copy. */
  | { kind: "saved"; url: string; name: string }
  | { kind: "error"; message: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * The proposal as it is stored and sent: "Proposal for …" resolved to text (so
 * a later change to how the default is worked out never renames a quote
 * already sent), and no plan cards on a one-price quote.
 *
 * The builder keeps the cards when the operator switches back to "One price",
 * so comparing shapes never loses edited wording. That is right for the draft
 * and wrong for the record: a sent quote carrying two plans it never offered
 * is how a one-price signature came to be refused. Every reader now checks
 * pricingMode as well; this keeps the stored quote honest on its own.
 */
const proposalAsSent = (data: ProposalData): ProposalData["proposal"] => ({
  ...data.proposal,
  addressTo: addressToOf(data).trim(),
  ...(data.proposal.pricingMode === "tiers" ? {} : { tiers: [] }),
  // Only a recurring quote carries the first-month offer (see firstMonthOfferOf).
  firstMonthOffer: firstMonthOfferOf(data.proposal),
});

export const ProposalBuilder = ({
  onCommercial,
}: {
  /** Hand this quote to the commercial builder, carrying the customer over. */
  onCommercial: (customer: CustomerInfo) => void;
}) => {
  const { data, setData, update, clearDraft } = useProposalDraft();

  /**
   * Edit a structured name field and recompose customer.name IN THE SAME
   * update. `name` is what everything downstream reads (PDF, email, D1,
   * filename), so it must never be a render behind the fields it is built
   * from.
   */
  const setNameParts = (patch: Partial<CustomerInfo>) =>
    setData((p) => {
      const customer = { ...p.customer, ...patch };
      return { ...p, customer: { ...customer, name: composeCustomerName(customer) } };
    });

  /**
   * A draft saved before the name was structured has only the composed string.
   * Seed the fields from it once — first word into first name, the rest into
   * last — so nothing typed disappears when this UI replaces the single input.
   * The operator is looking at the result and can fix an odd split; person
   * mode is the right guess because the old single field was labelled "Full
   * name". Runs once: emptyProposal seeds nameMode, so a fresh draft skips it.
   */
  const nameSeededRef = useRef(false);
  useEffect(() => {
    if (nameSeededRef.current) return;
    nameSeededRef.current = true;
    setData((p) => {
      if (p.customer.nameMode !== undefined) return p;
      const t = p.customer.name.trim();
      const first = t ? t.split(/\s+/)[0] : "";
      const last = t ? t.split(/\s+/).slice(1).join(" ") : "";
      return {
        ...p,
        customer: {
          ...p.customer,
          nameMode: "person",
          firstName: first,
          lastName: last,
          company: "",
        },
      };
    });
  }, [setData]);

  /**
   * Bring untouched preset wording up to date, once, when a draft is restored.
   *
   * A draft stores its plan cards, so improving a preset did nothing to a
   * proposal already in progress. The only remedy was "Reset to preset", which
   * replaces BOTH plans including anything typed by hand — too destructive to
   * press casually, so it wasn't, and superseded wording went out on real
   * quotes.
   *
   * upgradeTierWording only replaces text that still matches a previous preset
   * EXACTLY, so a hand-edited line is never touched. That makes it safe to run
   * without asking. The amber "reset" prompt stays for drafts that were edited
   * and therefore can't be upgraded automatically.
   *
   * Runs on mount only: afterwards the admin is editing, and re-running would
   * fight them.
   */
  const upgradedRef = useRef(false);
  useEffect(() => {
    if (upgradedRef.current) return;
    upgradedRef.current = true;
    setData((p) => {
      /*
       * "Build your own" was retired too (Dec 2026; never used). A draft saved
       * in it comes back as a one-price quote on its standard rate.
       */
      if ((p.proposal.pricingMode as string) === "build")
        return { ...p, proposal: { ...p.proposal, pricingMode: "single" } };
      if (p.proposal.pricingMode !== "tiers" || p.proposal.tiers.length === 0)
        return p;
      /*
       * Three-plan quotes were retired (Dec 2026; none had ever been sent).
       * A draft saved in that layout would open with an Essentials card this
       * form can no longer edit, so it comes back as the standard two plans,
       * rebuilt from its base rate.
       */
      if (
        p.proposal.tiers.some(
          (t) => (t as { essentials?: unknown }).essentials === true,
        )
      )
        return {
          ...p,
          proposal: {
            ...p.proposal,
            tiers: buildTiers(p.proposal.price, {
              type: p.pool.filterType,
              included: p.pool.filterServiceIncluded === "yes",
            }),
            presetVersion: PRESET_VERSION,
          },
        };
      const tiers = upgradeTierWording(p.proposal.tiers, {
        type: p.pool.filterType,
        included: p.pool.filterServiceIncluded === "yes",
      });
      // Reference-equal when nothing matched a legacy preset — skip the write so
      // an untouched draft isn't marked dirty just by being opened.
      const changed = tiers.some((t, i) => t !== p.proposal.tiers[i]);
      if (!changed) return p;
      /*
       * DO NOT stamp presetVersion here.
       *
       * upgradeTierWording only repairs lines that exactly match a previous
       * preset; it cannot touch anything edited, and it knows nothing about
       * the preset revisions it did not implement. Stamping the current
       * version because it fixed a tagline told the form the whole draft was
       * up to date, which permanently suppressed the amber "reset to preset"
       * prompt — so genuinely superseded wording it could NOT repair went out
       * unchallenged. The prompt is the safety net; leave it armed.
       */
      return { ...p, proposal: { ...p.proposal, tiers } };
    });
  }, [setData]);
  const [status, setStatus] = useState<SendStatus>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  // Abort controller + a cancelled flag so Cancel actually stops the send:
  // the fetch is aborted via the signal, and the flag bails out of the
  // pre-fetch steps (dynamic import / PDF generation) that can't be aborted.
  const abortRef = useRef<AbortController | null>(null);
  const cancelledRef = useRef(false);
  /**
   * The review step's state. The email as the sender composes it, the two lines
   * the operator may have reworded, and a flag for the re-render behind an edit.
   */
  const [preview, setPreview] = useState<ProposalPreview | null>(null);
  const [overrides, setOverrides] = useState<EmailOverrides>({});
  const [refreshing, setRefreshing] = useState(false);
  /** A failed send, shown inside the review dialog where the retry button is. */
  const [sendError, setSendError] = useState("");
  /**
   * The number reserved when the review opened, HELD across a cancel.
   *
   * Reserving is a counter bump with no undo, so re-reading the email twice
   * before sending would otherwise burn a number per look and leave gaps in a
   * sequence whose whole job is to be a reliable reference. Reserved here
   * rather than at send time because the review shows the subject line, and
   * "#1042" is most of what that line says.
   */
  const reservedNumberRef = useRef<number | null>(null);
  /** The in-flight re-render, so the next edit can abandon it. */
  const refreshAbortRef = useRef<AbortController | null>(null);
  // Photos live in component state only (not the localStorage draft) — base64
  // images would quickly exceed the storage quota. They're optional and baked
  // straight into the generated PDF.
  const [photos, setPhotos] = useState<string[]>([]);
  // Which plan's editor is open, if any. Both start collapsed.
  const [editingTier, setEditingTier] = useState<number | null>(null);
  // The live preview opens in a panel from the action bar; focus goes back to
  // its Preview button on close.
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  // Clear wipes the whole draft, so it asks first.
  const [confirmClear, setConfirmClear] = useState(false);

  // Drop a pre-written service description into the scope field. Appends (with a
  // blank line) when scope already has text, so templates can be combined and
  // nothing the admin typed gets clobbered.
  const jobKind: JobKind = jobKindOf(data.proposal.jobKind);
  const cadence = cadenceOf(data.proposal.cadence);
  /**
   * Whether "What are you quoting?" has actually been ANSWERED — from the raw
   * draft value, because jobKindOf coerces an unset draft to 'recurring',
   * which is the correct reading of an old stored quote and the wrong reading
   * of a form nobody has touched yet.
   *
   * Nothing below the chooser renders until this is true (and recurring also
   * needs its cadence picked). A fresh draft starts with nothing selected: a
   * default that is right 80% of the time is a default that ships wrong
   * documents the other 20%, silently — a salesperson, or sun on the screen,
   * never notices the answer they didn't give. Requiring the tap costs two
   * seconds; unwinding a proposal built on the wrong template does not.
   */
  const rawKind = data.proposal.jobKind;
  const kindChosen =
    rawKind === "recurring" || rawKind === "recovery" || rawKind === "repair";
  const chooserComplete =
    kindChosen && (rawKind !== "recurring" || cadence !== null);

  /**
   * The pool has moved on since a scope template was inserted. Null when no
   * template was inserted, or when the stamp still matches — a hand-written
   * scope is never nagged about.
   */
  const scopeStale = useMemo(() => {
    const stamp = data.proposal.scopePool;
    if (!stamp || !data.proposal.scope.trim()) return null;
    const [filterType = "", sanitization = ""] = stamp.split("|");
    const same =
      filterType === data.pool.filterType &&
      sanitization === data.pool.sanitization;
    return same ? null : { filterType, sanitization };
  }, [
    data.proposal.scopePool,
    data.proposal.scope,
    data.pool.filterType,
    data.pool.sanitization,
  ]);

  /** Bracket placeholders the templates ship, still unedited. */
  const scopePlaceholders = useMemo(
    () => data.proposal.scope.match(/\[[^\]\n]{3,80}\]/g) ?? [],
    [data.proposal.scope],
  );

  /**
   * Set what this job is, and keep the quote page's "Please note" box in step:
   * recurring service gets the start-condition default, one-time jobs none.
   * Only text that is blank or still a default is replaced — anything the
   * operator wrote stays.
   */
  const setJobKind = (kind: JobKind) =>
    setData((p) => {
      const now = p.proposal.priceConditions ?? "";
      const untouched = isDefaultPriceConditions(now);
      return {
        ...p,
        proposal: {
          ...p.proposal,
          jobKind: kind,
          priceConditions: untouched ? defaultPriceConditions(kind) : now,
          // A one-time job has no frequency. Left in place, a "Weekly" picked
          // before switching to Repair printed under the repair's price on
          // the PDF, and came back unseen if the job went recurring again.
          // Nor a first-month offer: it is for new recurring accounts.
          ...(kind === "recurring" ? {} : { cadence: "", firstMonthOffer: null }),
        },
      };
    });

  const insertScopeTemplate = (label: string) => {
    const tpl = SCOPE_TEMPLATES.find((t) => t.label === label);
    if (!tpl) return;
    // Built from THIS pool: a chlorine pool gets no salt-cell line, and the
    // filter step describes what actually happens to that filter.
    const text = tpl.build({
      sanitization: data.pool.sanitization,
      filterType: data.pool.filterType,
    });
    const current = data.proposal.scope.trim();
    // The first template names the scope and writes the line under the quote
    // page's title. A second one keeps its own Name as a line above its
    // bullets, so the two lists stay told apart.
    update(
      "proposal",
      "scope",
      current ? `${current}\n\n${tpl.name}:\n${text}` : text,
    );
    if (!current) {
      update("proposal", "scopeTitle", tpl.name);
      update("proposal", "serviceLine", tpl.serviceLine);
    }
    /*
     * Remember which pool this text was built FROM.
     *
     * The scope is free text after insertion, so nothing re-tailors it when
     * the pool is corrected later — an inserted weekly scope keeps the old
     * filter's language and the salt-cell bullet forever, while the Difference
     * block beside it rebuilds. Stamping the pool lets the form say so
     * instead of letting the two halves of one page disagree in silence.
     */
    update(
      "proposal",
      "scopePool",
      `${data.pool.filterType}|${data.pool.sanitization}`,
    );
    // Picking a template IS the operator saying what this job is, so it moves
    // the answer at the top of the form with it. Without this the two could
    // disagree — a green-recovery scope under the weekly-service promises,
    // which is the exact mismatch the question exists to prevent. Only on the
    // FIRST template: once scope has text the operator is combining templates,
    // and the second one should not silently reclassify the document.
    if (!current) setJobKind(tpl.kind);
    // And the cadence with it, for the same reason and under the same
    // first-template rule. Only the weekly, twice-weekly and bi-weekly
    // templates carry one, so inserting a green-to-clean never puts a
    // frequency on a one-off job. The vacation rental (and commercial)
    // templates keep whatever "How often" is picked; inserted onto a one-time
    // job, there is none, and the chips ask for it before the form returns.
    if (!current && tpl.cadence) update("proposal", "cadence", tpl.cadence);
  };

  // --- Additional-services (add-on) line items ---
  const addAddOn = (label = "", price = "") =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        addOns: [...p.proposal.addOns, { label, price }],
      },
    }));
  const updateAddOn = (idx: number, field: "label" | "price", value: string) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        addOns: p.proposal.addOns.map((a, i) =>
          i === idx ? { ...a, [field]: value } : a,
        ),
      },
    }));
  const removeAddOn = (idx: number) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        addOns: p.proposal.addOns.filter((_, i) => i !== idx),
      },
    }));

  // --- Filter service ---
  // Changing the filter type (or the inclusion answer) re-tailors the plan
  // wording immediately, so a quote can't go out promising cartridge elements to
  // a DE pool. syncFilterService only rewrites lines it generated itself, so
  // anything typed by hand survives.
  const setFilterType = (type: string) =>
    setData((p) => {
      // A type that can't carry the service (Other/blank) can't have it
      // included, and changing type re-opens the question rather than carrying
      // the previous pool's answer over to a different filter.
      const answer = supportsFilterService(type)
        ? p.pool.filterServiceIncluded
        : "";
      const filter = { type, included: answer === "yes" };
      const next = { ...p, pool: { ...p.pool, filterType: type, filterServiceIncluded: answer } };
      return {
        ...next,
        proposal: {
          ...p.proposal,
          tiers: syncFilterService(p.proposal.tiers, filter),
        },
      };
    });

  const setFilterIncluded = (answer: string) =>
    setData((p) => {
      const next = { ...p, pool: { ...p.pool, filterServiceIncluded: answer } };
      return {
        ...next,
        proposal: {
          ...p.proposal,
          tiers: syncFilterService(p.proposal.tiers, {
            type: p.pool.filterType,
            included: answer === "yes",
          }),
        },
      };
    });

  // --- Pricing tiers ---
  // Switching to tiers seeds both plans from the preset, using whatever base
  // rate is already typed. Switching back leaves `tiers` untouched, so toggling
  // to compare and back never loses edited wording.
  const setPricingMode = (mode: PricingMode) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        pricingMode: mode,
        tiers:
          mode === "tiers" && p.proposal.tiers.length === 0
            ? buildTiers(p.proposal.price, {
                type: p.pool.filterType,
                included: p.pool.filterServiceIncluded === "yes",
              })
            : p.proposal.tiers,
        presetVersion:
          mode === "tiers" && p.proposal.tiers.length === 0
            ? PRESET_VERSION
            : p.proposal.presetVersion,
      },
    }));

  /**
   * The pricing shape as ONE value, because the operator thinks in one.
   *
   * Underneath it is pricingMode ('single' | 'tiers'); the chips read and
   * write this instead.
   */
  const planShape: "single" | "two" =
    data.proposal.pricingMode === "tiers" ? "two" : "single";

  /**
   * The door hanger offer chips: none, or one of the hangers' offers
   * (BUILDER_OFFERS). Picking one copies it as it stands today
   * (src/lib/doorHangerOffer.ts) onto this quote, so changing an offer later
   * never changes a quote already sent. Recurring jobs only.
   */
  const firstMonthOffer = firstMonthOfferOf(data.proposal);
  /** The hanger offer this quote carries, matched by its code; undefined for none (or one no longer listed). */
  const pickedOffer = firstMonthOffer
    ? BUILDER_OFFERS.find((o) => o.offerCode === firstMonthOffer.code)
    : undefined;
  const setFirstMonthOffer = (o: DoorHangerOffer | null) =>
    update(
      "proposal",
      "firstMonthOffer",
      o ? { percentOff: o.firstMonthPercentOff, code: o.offerCode } : null,
    );
  /** What the first month comes to on this quote's monthly price, for the hint. */
  const offerFirstMonth = (() => {
    if (!firstMonthOffer) return null;
    if (data.proposal.pricingMode !== "tiers")
      return firstMonthPrice(firstMonthOffer, data.proposal.price, false);
    const monthly = data.proposal.tiers.find(
      (t) => t.name.trim() && billedOnceTotal(t) === null,
    );
    return monthly ? firstMonthPrice(firstMonthOffer, monthly.price, false) : null;
  })();
  /** Past the offer's last day (local date). The box still works: honouring it late is the operator's call. */
  const offerEnded = (() => {
    if (!pickedOffer) return false;
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return today > pickedOffer.endDate;
  })();

  /*
   * Neither shape touches existing `tiers`: switching to one price and back
   * leaves the cards exactly as they were, so the operator can compare shapes
   * without paying for it in lost wording. "Two plans" seeds the cards from
   * the preset only when there are none yet (see setPricingMode).
   */
  const setPlanShape = (next: "single" | "two") => {
    if (next === planShape) return;
    setPricingMode(next === "two" ? "tiers" : "single");
  };

  const updateTier = (idx: number, patch: Partial<Tier>) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        tiers: p.proposal.tiers.map((t, i) =>
          i === idx ? { ...t, ...patch } : t,
        ),
      },
    }));

  // Exactly one plan carries the ribbon — two "recommended" plans recommend
  // nothing.
  const setRecommended = (idx: number) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        tiers: p.proposal.tiers.map((t, i) => ({
          ...t,
          recommended: i === idx,
        })),
      },
    }));

  /**
   * The base rate is the only place a price is typed. Editing it re-derives both
   * plans, so the cards can never sit showing a rate the proposal no longer
   * quotes — which is exactly what happened when they were independent fields.
   */
  const setBasePrice = (value: string) =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        price: value,
        tiers: syncTierPrices(
          p.proposal.tiers,
          // The OLD base rate (proposal.price): syncTierPrices builds its
          // "before" snapshot from it to tell untouched preset text from edits.
          p.proposal.price,
          value,
          {
            type: p.pool.filterType,
            included: p.pool.filterServiceIncluded === "yes",
          },
        ),
      },
    }));

  const resetTiers = () =>
    setData((p) => ({
      ...p,
      proposal: {
        ...p.proposal,
        tiers: buildTiers(p.proposal.price, {
          type: p.pool.filterType,
          included: p.pool.filterServiceIncluded === "yes",
        }),
        presetVersion: PRESET_VERSION,
      },
    }));

  // An unanswered filter question can't be sent: the quote would silently omit
  // a promise that was meant to be there, and nothing downstream would flag it.
  // Tiers exist but were generated before the current preset revision.
  const presetsOutdated =
    data.proposal.pricingMode === "tiers" &&
    data.proposal.tiers.length > 0 &&
    data.proposal.presetVersion < PRESET_VERSION;

  /**
   * Drafts saved before this was a tri-state hold a boolean. `false === 'no'` is
   * false, so such a draft rendered with neither button lit AND no prompt — a
   * silent dead state. Anything that isn't 'yes'/'no' is treated as unanswered,
   * which also forces a re-answer on a draft whose `true` was a default nobody
   * actually chose.
   */
  const filterAnswer =
    data.pool.filterServiceIncluded === "yes"
      ? "yes"
      : data.pool.filterServiceIncluded === "no"
        ? "no"
        : "";

  const filterAnswered =
    !supportsFilterService(data.pool.filterType) || filterAnswer !== "";

  /**
   * A NAME IS NOT REQUIRED. A pool is quoted from its address, and the common
   * case is a text message from a number you have never spoken to — insisting
   * on a name there is what made those leads unquotable, which is the whole
   * problem this builder was meant to solve.
   *
   * Every quote still needs ONE way to identify it: an email address to send
   * to, or a service address to save against. Neither path can produce a row
   * that is blank in the list.
   */
  /*
   * AN UNFILLED TEMPLATE PLACEHOLDER BLOCKS SENDING. "[equipment, e.g. pump,
   * filter…]" is an instruction to the operator, and it reached the customer
   * word for word, on the page and in the PDF, as an obviously unfinished
   * quote. It was a warning; now it is a stop, on both ways out.
   */
  const placeholdersFilled = scopePlaceholders.length === 0;

  /*
   * A QUOTE WITHOUT A PRICE CANNOT GO. Nothing checked this, so a blank price
   * went out as a page with no number on it ("your price is in the proposal
   * attached to your email", on an email with nothing attached), and two plans
   * with no base rate went out as two plans with no amounts that the customer
   * could still choose and sign for. PoolLogic then refused the customer for
   * want of a rate.
   *
   * Two plans also need two distinct names: the name is what the customer's
   * choice is recorded as, so two plans called the same thing would be one
   * choice, and a blank name drops the plan from the page.
   *
   * The reason, without its "to send" ending, or '' when the price is ready.
   */
  const priceBlocker = useMemo(() => {
    const p = data.proposal;
    if (p.pricingMode !== "tiers") return p.price.trim() ? "" : "Enter the price";
    const names = p.tiers.map((t) => t.name.trim());
    if (names.length === 0 || names.some((n) => !n)) return "Name both plans";
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length)
      return "Give the two plans different names";
    if (p.tiers.some((t) => !t.price.trim()))
      // A base rate that is not a number ("Call for pricing") prices the
      // monthly plan as typed and leaves the yearly plan blank.
      return "Enter the base rate as a number, e.g. 165/mo,";
    return "";
  }, [data.proposal]);
  const priceReady = priceBlocker === "";

  const canSend = useMemo(
    () =>
      EMAIL_RE.test(data.customer.email.trim()) &&
      filterAnswered &&
      placeholdersFilled &&
      priceReady,
    [data.customer.email, filterAnswered, placeholdersFilled, priceReady],
  );

  /**
   * Saving a link needs no email address — that's the whole reason it exists.
   * A texted lead often hasn't given one, and demanding it was what made them
   * unquotable.
   */
  const canSaveLink = useMemo(
    () =>
      data.customer.address.trim() !== "" &&
      filterAnswered &&
      placeholdersFilled &&
      priceReady,
    [data.customer.address, filterAnswered, placeholdersFilled, priceReady],
  );

  /**
   * Record the quote and hand back its link, without emailing anyone.
   *
   * Reserves a number the same way sending does, so a texted quote is numbered
   * like any other and its downloadable PDF carries the same number as the
   * record. No PDF is rendered here — the approve page regenerates it on
   * demand, so there's nothing to attach.
   */
  const handleSaveLink = async () => {
    if (!canSaveLink || status.kind === "saving" || status.kind === "sending")
      return;
    cancelledRef.current = false;
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus({ kind: "saving" });
    try {
      const proposalNumber = await reserveProposalNumber(controller.signal);
      if (cancelledRef.current) return;
      // Same as sending: "Proposal for …" is stored as text.
      const { url } = await saveQuoteOnly(
        {
          ...data,
          proposal: proposalAsSent(data),
          proposalNumber,
          photos,
        },
        controller.signal,
      );
      // Done with this customer: clear the form and its saved draft so the next
      // proposal starts blank. The link screen keeps what it needs to show.
      setStatus({ kind: "saved", url, name: data.customer.name.trim() });
      clearDraft();
      setPhotos([]);
    } catch (err) {
      if (
        cancelledRef.current ||
        (err instanceof DOMException && err.name === "AbortError")
      )
        return;
      /**
       * Name the reason. saveQuoteOnly throws the server's error code, and
       * every branch here is a different action for the operator — remove a
       * photo, type an address, check a binding. "Please try again" told them
       * none of that, and retrying an oversized payload just fails again.
       */
      const reason = String(err);
      setStatus({
        kind: "error",
        message: reason.includes("storage_unavailable")
          ? "Quote storage isn’t connected, so there’s no link to create. Check the D1 binding."
          : reason.includes("payload_too_large")
            ? "Those photos are too large to save. Remove one or two and try again."
            : reason.includes("customer_address_required")
              ? "Add the service address. A quote needs it to be saved without a name."
              : "Couldn’t create the link. Please try again.",
      });
    }
  };

  /**
   * Step one of sending: show the operator the email.
   *
   * The builder's live preview is the PDF, so until this existed the covering
   * message was the one thing you posted to a customer without having read it —
   * and its two most wrong-able lines, the greeting and the subject, were the
   * two with no field on the form.
   *
   * NOTHING IS COMMITTED HERE. No quote row, no PDF, no email; the PDF is built
   * after the operator says yes, because it's the slow part and rendering it to
   * proofread a paragraph would make every send wait on work that a reword
   * throws away. The one thing this does take is the proposal number, and it
   * keeps it (see reservedNumberRef).
   */
  const openReview = async (nextOverrides: EmailOverrides = overrides) => {
    if (!canSend || status.kind === "sending" || status.kind === "preparing")
      return;
    cancelledRef.current = false;
    const controller = new AbortController();
    abortRef.current = controller;
    setSendError("");
    setStatus({ kind: "preparing" });
    try {
      if (reservedNumberRef.current == null) {
        reservedNumberRef.current = await reserveProposalNumber(
          controller.signal,
        );
        if (cancelledRef.current) return;
      }
      const next = await previewProposal(
        {
          ...data,
          proposalNumber: reservedNumberRef.current,
          overrides: nextOverrides,
        },
        controller.signal,
      );
      if (cancelledRef.current) return;
      setPreview(next);
      setStatus({ kind: "review" });
    } catch (err) {
      if (
        cancelledRef.current ||
        (err instanceof DOMException && err.name === "AbortError")
      )
        return;
      setStatus({
        kind: "error",
        message:
          "Could not render the email to review. Check the connection and try again.",
      });
      console.error("preview proposal failed", err);
    } finally {
      abortRef.current = null;
    }
  };

  /**
   * Re-render the open review after an edit.
   *
   * Separate from openReview because it must NOT drop the operator back out of
   * the dialog while it works: it leaves `status` on 'review' and shows a small
   * "Updating" badge instead. A failed re-render leaves the last good email on
   * screen rather than an empty frame — the wording shown is then stale, but
   * the fields it came from are right there to compare against.
   */
  const refreshPreview = async (nextOverrides: EmailOverrides) => {
    // Its OWN controller, and the previous one is abandoned first: two edits in
    // quick succession would otherwise race, and a slow first response landing
    // after a fast second would put the wording you just replaced back on
    // screen. Also kept off abortRef, which belongs to the send.
    refreshAbortRef.current?.abort();
    const controller = new AbortController();
    refreshAbortRef.current = controller;
    setRefreshing(true);
    try {
      const next = await previewProposal(
        {
          ...data,
          proposalNumber: reservedNumberRef.current,
          overrides: nextOverrides,
        },
        controller.signal,
      );
      setPreview(next);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        console.error("refresh preview failed", err);
      }
    } finally {
      // Only the newest request owns the spinner — an aborted one clearing it
      // would say "up to date" while a re-render is still in flight.
      if (refreshAbortRef.current === controller) {
        refreshAbortRef.current = null;
        setRefreshing(false);
      }
    }
  };

  /**
   * Step two: the operator has read it. Build the PDF and send.
   *
   * Uses the number reserved for the review rather than reserving another —
   * that number is already printed in the subject line they just approved.
   */
  const handleSend = async () => {
    if (!canSend || status.kind === "sending") return;
    cancelledRef.current = false;
    const controller = new AbortController();
    abortRef.current = controller;
    setSendError("");
    setStatus({ kind: "sending" });
    try {
      const proposalNumber = reservedNumberRef.current;
      // renderProposalPdf keeps the engine a lazy chunk fetched on first send,
      // and is the same call the customer's approve page makes to build their
      // download — so the two copies can't drift.
      // "Proposal for …" is stored as text, so a later change to how the
      // default is worked out never renames a quote already sent.
      const sent = {
        ...data,
        proposal: proposalAsSent(data),
      };
      const blob = await renderProposalPdf({
        data: sent,
        photos,
        dateLabel: proposalDateLabel(),
        proposalNumber,
      });
      if (cancelledRef.current) return;
      const pdfBase64 = await blobToBase64(blob);
      if (cancelledRef.current) return;
      const result = await sendProposal(
        {
          ...sent,
          proposalNumber,
          pdfBase64,
          // Stored alongside the quote so the customer's own re-download is the
          // same document, not a version with the photographs missing.
          photos,
          filename: proposalFilename(data.customer.name, proposalNumber),
          // The same two lines the operator just approved. Without these the
          // review would be a preview of an email that then goes out reworded.
          overrides,
        },
        controller.signal,
      );
      reservedNumberRef.current = null;
      setPreview(null);
      setOverrides({});
      setStatus({ kind: "sent", stored: result.stored, email: data.customer.email, attached: result.attached });
      // Sent and saved: clear the form and its draft so the next proposal starts
      // blank. Sent but NOT saved keeps everything — that screen's fix is to
      // send this same proposal again.
      if (result.stored) {
        clearDraft();
        setPhotos([]);
      }
    } catch (err) {
      // A cancel (flag set, or the fetch aborted) is not an error — stay idle.
      if (
        cancelledRef.current ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      // Back to the review, not out to the form: the email is still correct and
      // still approved, so the recovery is one more press of Send it.
      setStatus({ kind: "review" });
      setSendError(
        "Could not send the proposal. Check the connection and try again.",
      );
      console.error("send proposal failed", err);
    } finally {
      abortRef.current = null;
    }
  };

  /** Close the review without sending. The email, the overrides and the
   *  reserved number all survive, so re-opening is instant and costs nothing. */
  const closeReview = () => {
    if (status.kind === "sending") return;
    setSendError("");
    setStatus({ kind: "idle" });
  };

  /** Abort an in-flight send. Back to the review rather than the form: the
   *  email was already approved, so the operator is one press from retrying. */
  const handleCancelSend = () => {
    cancelledRef.current = true;
    abortRef.current?.abort();
    setSendError("");
    setStatus(preview ? { kind: "review" } : { kind: "idle" });
  };

  const startNew = () => {
    clearDraft();
    setPhotos([]);
    // A new proposal gets a new number and a freshly composed email — carrying
    // the last one's reworded greeting into the next customer's inbox is
    // exactly the mistake the review step exists to prevent.
    reservedNumberRef.current = null;
    setPreview(null);
    setOverrides({});
    setSendError("");
    setStatus({ kind: "idle" });
  };

  if (status.kind === "saved") {
    return (
      <div className={`${ADMIN_BELOW_HEADER} flex items-center justify-center px-6 py-16`}>
        <div className="w-full max-w-lg text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#b9d3ea] bg-[#edf5fc]">
            <Link2 className="h-8 w-8 text-[#1669AE]" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#0a1628]">
            Link ready
          </h2>
          <p className="mt-2 text-[#3d4a5c]">
            Nothing was emailed. Send this to{" "}
            {status.name || "them"} however you like. It opens
            with the full breakdown of the service, then the plans.
          </p>
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#e3e8ef] bg-white p-2 pl-4 text-left">
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#3d4a5c]">
              {status.url}
            </span>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(status.url);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                } catch {
                  window.prompt("Copy the link:", status.url);
                }
              }}
              className="btn-primary shrink-0 px-3 py-2 text-sm"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="mt-8 flex justify-center gap-3">
            <button
              onClick={startNew}
              className="btn-primary gap-2 px-5 py-3"
            >
              <FilePlus2 className="h-5 w-5" /> New proposal
            </button>

          </div>
        </div>
      </div>
    );
  }

  if (status.kind === "sent") {
    return (
      <div className={`${ADMIN_BELOW_HEADER} flex items-center justify-center px-6 py-16`}>
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#a7f3d0] bg-[#f6fefa]">
            <CheckCircle className="h-8 w-8 text-[#10b981]" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#0a1628]">
            Proposal sent
          </h2>
          <p className="mt-2 text-[#3d4a5c]">
            Emailed to <span className="text-[#0a1628]">{status.email}</span>{" "}
            {status.attached
              ? "with the PDF attached. A copy was BCC\u2019d to your inbox."
              : "with a link to their proposal page, where they can download the PDF. Your copy, with the PDF attached, is in your inbox."}
          </p>
          {/*
            The send succeeded and the quote did NOT save. Deliberately loud:
            the customer has a proposal you can't see, their email has no accept
            link, and nothing in Sent Quotes will ever show it. Before this the
            screen said "Proposal sent" and stopped, so the only failure worth
            acting on was the only one that looked identical to success.
          */}
          {!status.stored && (
            <div className="mt-6 rounded-xl border border-[#b9d3ea] bg-[#f4f8fc] p-4 text-left">
              <p className="font-semibold text-[#3d4a5c]">
                Sent, but not saved.
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#0a1628]">
                Storage was unavailable, so this proposal went out{" "}
                <strong>without an accept link</strong> and it will not appear
                in Sent Quotes. The customer has the PDF and can still reply.
                Check the D1 binding, then send again to give them a link they
                can accept from.
              </p>
            </div>
          )}
          <div className="mt-8 flex justify-center gap-3">
            <button
              onClick={startNew}
              className="btn-primary gap-2 px-5 py-3"
            >
              <FilePlus2 className="h-5 w-5" /> New proposal
            </button>
            {/* Only when the form was kept — see the send handler. */}
            {!status.stored && (
              <button
                onClick={() => setStatus({ kind: "idle" })}
                className="rounded-[10px] border border-[#e3e8ef] px-5 py-3 font-semibold text-[#0a1628] hover:bg-[#f6f8fa]"
              >
                Back to this one
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /** Why Review & send can't be pressed yet ('' when it can): the bar's note. */
  const sendNote = canSend
    ? ""
    : !filterAnswered
      ? `Answer “${inclusionQuestion(data.pool.filterType)}” to send.`
      : !placeholdersFilled
        ? "Replace the [bracketed] placeholder in the scope to send."
        : !priceReady
          ? `${priceBlocker} to send.`
          : // Only the email is missing. No email is the texted lead, and
            // Create link is the way to quote them, so point at it.
            canSaveLink
            ? "No email? Create a link and text it."
            : "Add the address to create a link, or an email to send.";
  /** Why Create link can't be pressed yet: its tooltip, and the line under it on a phone. */
  const linkHint = canSaveLink
    ? ""
    : !filterAnswered
      ? "Answer the filter question to create a link."
      : !placeholdersFilled
        ? "Replace the [bracketed] placeholder in the scope to create a link."
        : !priceReady
          ? `${priceBlocker} to create a link.`
          : "Enter the service address to create a link.";
  const busy =
    status.kind === "saving" ||
    status.kind === "preparing" ||
    status.kind === "sending";
  const sendAction = {
    onClick: () => openReview(),
    disabled: !canSend || status.kind === "preparing" || status.kind === "sending",
    busy: status.kind === "preparing",
  };
  const linkAction = {
    onClick: handleSaveLink,
    disabled: !canSaveLink || busy,
    busy: status.kind === "saving",
  };

  return (
    // One column, mobile first. The bottom padding keeps the fixed action bar
    // (98px on a phone, 76px from 768px) clear of the last section.
    <div className="pb-[calc(150px+env(safe-area-inset-bottom))] pt-6 md:pb-[calc(120px+env(safe-area-inset-bottom))] md:pt-10">
      {/* The email, before it goes anywhere. Stays mounted through the send so
          the spinner and the Cancel sit where the operator is already looking,
          rather than under a second overlay that hides what they just read. */}
      {preview && (status.kind === "review" || status.kind === "sending") && (
        <EmailReview
          preview={preview}
          overrides={overrides}
          onOverridesChange={setOverrides}
          refreshing={refreshing}
          onRequestRerender={refreshPreview}
          toEmail={data.customer.email || "the customer"}
          attachmentName={proposalFilename(
            data.customer.name,
            reservedNumberRef.current,
          )}
          sending={status.kind === "sending"}
          error={sendError}
          onSend={handleSend}
          onCancel={status.kind === "sending" ? handleCancelSend : closeReview}
        />
      )}

      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,22,40,0.45)] px-6"
          role="dialog"
          aria-modal="true"
          aria-label="Clear this proposal"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#e3e8ef] bg-[#f6f8fa] p-6">
            <h2 className="font-display text-lg font-bold text-[#0a1628]">Clear this proposal?</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3d4a5c]">
              Every field and any photos you added go. There&apos;s no undo.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  startNew();
                }}
                className="min-h-11 rounded-[10px] bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-500"
              >
                Yes, clear it
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmClear(false)}
                className="min-h-11 rounded-[10px] border border-[#e3e8ef] bg-white px-4 text-sm font-semibold text-[#3d4a5c] hover:bg-[#f6f8fa]"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={ADMIN_COLUMN}>
        {/* Title row: Home and Lock are in the shared header. Clear stays on
            the title's row at every width, and quiet, so it never reads as
            Lock's twin. */}
        <div className="mb-6 flex items-start justify-between gap-3 sm:mb-8">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-[#0a1628]">
              New Proposal
            </h1>
            <p className="text-sm text-[#5b6676]">
              Draft saves automatically as you type.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium text-[#5b6676] transition-colors hover:bg-[#fdf1f1] hover:text-[#b42323] sm:text-sm"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear
          </button>
        </div>

          {/* ---- Form ---- */}
          <div className="space-y-3.5 sm:space-y-5">
            {/* FIRST, above the customer, because it decides what the whole
                document says — not a preference buried near the pricing. The
                operator answers it once and every downstream section follows.
                Three rather than two: a repair and a green-to-clean are both
                "one-time", but they are sold against completely different
                worries — a price that moves versus a part you did not need. */}
            <Section stacked title="What are you quoting?">
              <div
                role="radiogroup"
                aria-label="What are you quoting?"
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                {/* TITLE-ONLY. The three labels explain themselves, and the
                    explanatory sentences made a three-way tap read like a
                    form to study — this is the one control an operator hits
                    on every quote, often on a phone in the sun. The hints
                    stay in JOB_KINDS (they document the kinds) but are not
                    rendered here. The icon carries the selected state as
                    strongly as the border, so the answer reads at a glance
                    from across a truck cab. */}
                {JOB_KINDS.map((k) => {
                  const picked = rawKind === k.key;
                  const Icon =
                    k.key === "recurring"
                      ? Repeat
                      : k.key === "recovery"
                        ? Sparkles
                        : Wrench;
                  return (
                    <button
                      key={k.key}
                      role="radio"
                      aria-checked={picked}
                      onClick={() => setJobKind(k.key)}
                      className={`group flex min-h-[62px] items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-[border-color,box-shadow,background-color] ${
                        picked
                          ? "border-[#1669AE] bg-[#edf5fc]"
                          : "border-[#e3e8ef] bg-white hover:border-[#cfd7e0] hover:shadow-[0_4px_14px_rgba(10,22,40,0.07)]"
                      }`}
                    >
                      <span
                        className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full transition-colors ${
                          picked
                            ? "bg-brand-blue text-white"
                            : "bg-[#f6f8fa] text-[#5b6676] group-hover:text-[#0a1628]"
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="font-display text-[15px] font-bold leading-tight text-[#0a1628]">
                        {k.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              {/* The cadence, asked ONLY once the answer is "recurring" — a
                  green-to-clean has no frequency, so showing the chips there
                  would be a question with no correct answer. It prints under
                  the rate on the plan cards and the PDF, because "$165/mo"
                  with nothing to divide it by was the most price-relevant
                  fact missing from the proposal. Inserting the Weekly,
                  Twice-Weekly or Bi-Weekly scope template sets this for you;
                  the Vacation Rental one keeps what is picked here. */}
              {rawKind === "recurring" && (
                <div
                  role="radiogroup"
                  aria-label="How often"
                  className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
                >
                  <span className={`${labelClass} basis-full`}>How often</span>
                  {CADENCES.map((c) => {
                    const picked = cadence === c.key;
                    return (
                      <button
                        key={c.key}
                        role="radio"
                        aria-checked={picked}
                        onClick={() => update("proposal", "cadence", c.key)}
                        className={`inline-flex min-h-11 items-center rounded-[10px] border px-4 text-[15px] transition-colors sm:min-h-10 ${
                          picked
                            ? "border-brand-blue bg-[#edf5fc] font-semibold text-[#0a1628]"
                            : "border-[#e3e8ef] bg-white text-[#3d4a5c] hover:border-[#cfd7e0]"
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {(rawKind === "recovery" || rawKind === "repair") && (
                <p className="text-xs leading-relaxed text-[#5b6676]">
                  The proposal drops the weekly-service promises and the monthly
                  comparison table, and answers what a one-off buyer actually
                  asks instead. Inserting a scope template moves this for you.
                </p>
              )}

              {/* The fourth answer, deliberately NOT a fourth chip. The three
                  above change which paragraphs print on this document; this one
                  changes which document you are filling in — many bodies of
                  water, a statutory classification, contract terms. Presenting
                  it as a peer of the other three would imply it is the same
                  kind of choice, and the form cannot honour that. */}
              {/* One line: it opens the Commercial Bid and carries over
                  whatever has been typed here. */}
              <button
                type="button"
                onClick={() => onCommercial(data.customer)}
                className="group flex min-h-11 w-full items-center gap-3 rounded-[12px] border border-[#e3e8ef] bg-white px-3.5 py-3 text-left transition-[border-color,box-shadow,background-color] hover:border-[#1669AE] hover:bg-[#f6f8fa] hover:shadow-[0_4px_14px_rgba(10,22,40,0.06)]"
              >
                <Building2 className="h-5 w-5 shrink-0 text-[#5b6676] group-hover:text-[#1669AE]" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-semibold text-[#0a1628]">
                  An HOA, condo association or commercial pool?
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8a95a3] transition-[color,translate] group-hover:translate-x-0.5 group-hover:text-[#1669AE]" aria-hidden="true" />
              </button>
              {/* The rest of the form waits for the answer — see
                  chooserComplete above. The hint names the missing step so an
                  untouched form never reads as broken. */}
              {!chooserComplete && (
                <p className="text-sm text-[#5b6676]">
                  {kindChosen
                    ? "Pick how often we'll come and the rest of the form opens."
                    : "Pick one and the rest of the form opens."}
                </p>
              )}
            </Section>

            {chooserComplete && (
              <>
            <Section stacked title="Customer">
              {/* WHO this is addressed to. A rental or HOA pool is often
                  managed by a company, and the document should carry the
                  company's name — while the email greeting must NOT then
                  open "Hello Blue," at Blue Horizon. The toggle states the
                  fact; the fields compose customer.name so everything
                  downstream (PDF, email, approve page) is unchanged. */}
              <div
                role="radiogroup"
                aria-label="Prepared for"
                className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
              >
                <span className={`${labelClass} basis-full`}>Prepared for</span>
                {(
                  [
                    { key: "person", label: "Person" },
                    { key: "company", label: "Company" },
                  ] as const
                ).map((m) => {
                  const picked = (data.customer.nameMode ?? "person") === m.key;
                  return (
                    <button
                      key={m.key}
                      role="radio"
                      aria-checked={picked}
                      onClick={() => setNameParts({ nameMode: m.key })}
                      className={`inline-flex min-h-11 items-center rounded-[10px] border px-4 text-[15px] transition-colors sm:min-h-10 ${
                        picked
                          ? "border-brand-blue bg-[#edf5fc] font-semibold text-[#0a1628]"
                          : "border-[#e3e8ef] bg-white text-[#3d4a5c] hover:border-[#cfd7e0]"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              {(data.customer.nameMode ?? "person") === "company" ? (
                <FieldShell id="c-company" label="Company name">
                  {/* No title-case blur here — "ABC Property Management LLC"
                      must not become "Llc". Companies are typed as they are. */}
                  <input
                    id="c-company"
                    className={fieldClass}
                    placeholder=" "
                    autoComplete="off"
                    value={data.customer.company ?? ""}
                    onChange={(e) => setNameParts({ company: e.target.value })}
                  />
                </FieldShell>
              ) : (
                <div className="grid grid-cols-1 items-end gap-[18px] sm:grid-cols-2">
                  <FieldShell id="c-first" label="First name">
                    <input
                      id="c-first"
                      className={fieldClass}
                      placeholder=" "
                      autoComplete="off"
                      autoCapitalize="words"
                      value={data.customer.firstName ?? ""}
                      onChange={(e) =>
                        setNameParts({ firstName: e.target.value })
                      }
                      onBlur={(e) =>
                        setNameParts({ firstName: toTitleCase(e.target.value) })
                      }
                    />
                  </FieldShell>
                  <FieldShell id="c-last" label="Last name">
                    <input
                      id="c-last"
                      className={fieldClass}
                      placeholder=" "
                      autoComplete="off"
                      autoCapitalize="words"
                      value={data.customer.lastName ?? ""}
                      onChange={(e) =>
                        setNameParts({ lastName: e.target.value })
                      }
                      onBlur={(e) =>
                        setNameParts({ lastName: toTitleCase(e.target.value) })
                      }
                    />
                  </FieldShell>
                </div>
              )}
              <FieldShell id="c-address-to" label="Address this proposal to">
                <input
                  id="c-address-to"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={addressToOf(data)}
                  onChange={(e) =>
                    update("proposal", "addressTo", e.target.value)
                  }
                />
              </FieldShell>
              <p className={hintClass}>
                The quote page reads &lsquo;Proposal for{" "}
                {addressToOf(data).trim() || "…"}&rsquo;. Clear it to show the
                proposal number alone.
              </p>
              <FieldShell id="c-addr" label="Service address">
                <input
                  id="c-addr"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  autoCapitalize="words"
                  value={data.customer.address}
                  onChange={(e) =>
                    update("customer", "address", e.target.value)
                  }
                  onBlur={(e) =>
                    update("customer", "address", toTitleCase(e.target.value))
                  }
                />
              </FieldShell>
              <div className="grid grid-cols-1 items-end gap-[18px] sm:grid-cols-2">
                <FieldShell id="c-email" label="Email">
                  <input
                    id="c-email"
                    type="email"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className={fieldClass}
                    placeholder=" "
                    autoComplete="off"
                    value={data.customer.email}
                    // A pasted "mailto:" link passes as an address and then
                    // goes nowhere — strip it as it lands.
                    onChange={(e) =>
                      update(
                        "customer",
                        "email",
                        e.target.value.replace(/^\s*mailto:/i, "").replace(/\?.*$/, ""),
                      )
                    }
                  />
                </FieldShell>
                <FieldShell id="c-phone" label="Phone">
                  <input
                    id="c-phone"
                    type="tel"
                    className={fieldClass}
                    placeholder=" "
                    autoComplete="off"
                    value={data.customer.phone}
                    onChange={(e) =>
                      update("customer", "phone", e.target.value)
                    }
                    onBlur={(e) =>
                      update("customer", "phone", formatUsPhone(e.target.value))
                    }
                  />
                </FieldShell>
              </div>

              {/* Sits with the customer, not down by the document settings: it's
                  the message TO this person, and it's written while they're
                  still in mind — right after typing their name. */}
              <FieldShell
                id="pr-emailnote"
                label="Personal note (email only, not on the PDF)"
              >
                <textarea
                  id="pr-emailnote"
                  rows={4}
                  className={textareaClass}
                  placeholder=" "
                  value={data.proposal.emailNote}
                  onChange={(e) =>
                    update("proposal", "emailNote", e.target.value)
                  }
                />
              </FieldShell>
              <p className={hintClass}>
                Appears in the email, under the heading and above the main
                paragraph. The PDF is the formal document and stays clean.
              </p>
              {data.proposal.emailNote.trim() && (
                <div className="rounded-xl border border-[#e3e8ef] bg-white p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                    In the email
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#0a1628]">
                    {data.proposal.emailNote.trim()}
                  </p>
                </div>
              )}
            </Section>

            <Section stacked title="Proposal and price">
              <FieldShell
                id="pr-template"
                label="Insert a service template"
              >
                <select
                  id="pr-template"
                  className={`${selectClass} ${selectTone("")}`}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) insertScopeTemplate(e.target.value);
                    e.currentTarget.selectedIndex = 0; // reset so the same one can be re-picked
                  }}
                >
                  <option value="">Choose a service to add details…</option>
                  {/* GROUPED by job kind, under the same words as the chips at
                      the top — the menu teaches the classification instead of
                      hiding behind suffixes. Deliberately NOT filtered by the
                      current answer: a fresh draft defaults to recurring, so a
                      filtered menu would hide Green Pool Recovery until the
                      chips were flipped — yet picking the template is supposed
                      to BE how the chips get flipped. And templates combine
                      across kinds (recover it, then keep it weekly), which a
                      filtered list would forbid. */}
                  {JOB_KINDS.map((k) => {
                    const group = SCOPE_TEMPLATES.filter(
                      (t) => t.kind === k.key,
                    );
                    return group.length ? (
                      <optgroup key={k.key} label={k.label}>
                        {group.map((t) => (
                          <option key={t.label} value={t.label}>
                            {t.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null;
                  })}
                </select>
              </FieldShell>
              <FieldShell id="pr-scope-title" label="Name">
                <input
                  id="pr-scope-title"
                  className={fieldClass}
                  placeholder=" "
                  value={data.proposal.scopeTitle ?? ""}
                  onChange={(e) =>
                    update("proposal", "scopeTitle", e.target.value)
                  }
                />
              </FieldShell>
              <p className={hintClass}>
                The heading above the scope on the quote page and the PDF, e.g.
                &lsquo;Weekly pool cleaning service&rsquo;. Filled in by the
                template.
              </p>
              <FieldShell id="pr-service-line" label="Service line">
                <input
                  id="pr-service-line"
                  className={fieldClass}
                  placeholder=" "
                  value={data.proposal.serviceLine ?? ""}
                  onChange={(e) =>
                    update("proposal", "serviceLine", e.target.value)
                  }
                />
              </FieldShell>
              <p className={hintClass}>
                One line under the quote page&rsquo;s title, e.g. &lsquo;Weekly
                full-service pool care, chemicals included.&rsquo;
              </p>
              <FieldShell id="pr-scope" label="Scope of work">
                <textarea
                  id="pr-scope"
                  rows={8}
                  className={textareaClass}
                  placeholder=" "
                  value={data.proposal.scope}
                  onChange={(e) => update("proposal", "scope", e.target.value)}
                />
              </FieldShell>
              {/* TWO THINGS THE SCOPE CANNOT FIX ITSELF.
                  It is free text after insertion, so nothing re-tailors it
                  when the pool changes, and nothing notices a bracket
                  placeholder that was never filled in. Both reach the customer
                  verbatim. Warnings rather than blocks: the operator may have
                  rewritten the scope deliberately, and a hard gate on free
                  text would fire on false positives forever. */}
              {scopeStale && (
                <p className="flex items-start gap-2 rounded-xl border border-[#b9d3ea] bg-[#f4f8fc] px-3 py-2 text-xs leading-relaxed text-[#3d4a5c]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    The pool changed after this scope was inserted. It still
                    describes a{" "}
                    {scopeStale.filterType || "filter type not yet set"} filter
                    {scopeStale.sanitization
                      ? ` on a ${scopeStale.sanitization} pool`
                      : ""}
                    . Re-insert the template, or edit the text to match.
                  </span>
                </p>
              )}
              {scopePlaceholders.length > 0 && (
                <p className="flex items-start gap-2 rounded-xl border border-[#b9d3ea] bg-[#f4f8fc] px-3 py-2 text-xs leading-relaxed text-[#3d4a5c]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Replace {scopePlaceholders.length > 1 ? "these placeholders" : "this placeholder"}{" "}
                    in the scope before sending: {scopePlaceholders.join(", ")}.
                    The customer would see {scopePlaceholders.length > 1 ? "them" : "it"} exactly as written.
                  </span>
                </p>
              )}
              <FieldShell
                id="pr-price"
                label={
                  data.proposal.pricingMode === "tiers"
                    ? "Base rate, which seeds the plans (e.g. 165/mo)"
                    : "Total price (e.g. $2,400 or $185/mo)"
                }
              >
                <input
                  id="pr-price"
                  className={fieldClass}
                  placeholder=" "
                  value={data.proposal.price}
                  onChange={(e) => setBasePrice(e.target.value)}
                />
              </FieldShell>
              <FieldShell
                id="pr-conditions"
                label="Price conditions (optional)"
              >
                <textarea
                  id="pr-conditions"
                  rows={2}
                  className={textareaClass}
                  placeholder=" "
                  value={data.proposal.priceConditions ?? ""}
                  onChange={(e) =>
                    update("proposal", "priceConditions", e.target.value)
                  }
                />
              </FieldShell>
              <p className={hintClass}>
                Shown on the quote as a &lsquo;Please note&rsquo; box above the
                price. Leave blank to hide.
              </p>

              {/* The pricing shapes, one row. */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: "single", label: "One price" },
                    { key: "two", label: "Two plans" },
                  ] as const
                ).map(({ key, label }) => {
                  const on = planShape === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPlanShape(key)}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors sm:min-h-10 ${
                        on
                          ? "border-[#1669AE] bg-[#edf5fc] text-[#0a1628]"
                          : "border-[#e3e8ef] text-[#3d4a5c] hover:border-[#1669AE] hover:text-[#0a1628]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                {data.proposal.pricingMode === "tiers" && (
                  <button
                    type="button"
                    onClick={resetTiers}
                    className="ml-auto inline-flex min-h-11 items-center text-sm font-semibold text-[#1669AE] hover:text-[#0a1628] sm:min-h-10"
                  >
                    Reset to preset
                  </button>
                )}
              </div>
              {/* Plan cards are stored in the draft, so editing the presets does
                  nothing to a proposal already in progress. This is the only
                  signal that the saved wording has been superseded. */}
              {presetsOutdated && (
                <p className="rounded-[10px] border border-[#b9d3ea] bg-[#f4f8fc] px-3 py-2 text-xs text-[#3d4a5c]">
                  The plan wording has been updated since this draft was
                  started. Reset to preset to pick it up. That replaces both
                  plans, including any edits you made here.
                </p>
              )}
              {/* The door hanger offer: new recurring accounts, monthly
                  billing only. */}
              {jobKind === "recurring" && (
                <div className="space-y-2 rounded-xl border border-[#e3e8ef] bg-white p-4">
                  <p id="pr-offer-label" className="text-sm font-semibold text-[#0a1628]">
                    Door hanger offer{" "}
                    <span className="font-normal text-[#5b6676]">(monthly billing only)</span>
                  </p>
                  <div role="group" aria-labelledby="pr-offer-label" className="flex flex-wrap gap-2">
                    {[null, ...BUILDER_OFFERS].map((o) => {
                      const on = o ? pickedOffer === o : !firstMonthOffer;
                      return (
                        <button
                          key={o?.offerCode ?? "none"}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setFirstMonthOffer(o)}
                          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors sm:min-h-10 ${
                            on
                              ? "border-[#1669AE] bg-[#edf5fc] text-[#0a1628]"
                              : "border-[#e3e8ef] text-[#3d4a5c] hover:border-[#1669AE] hover:text-[#0a1628]"
                          }`}
                        >
                          {o ? `${o.builderLabel} (${o.offerCode})` : "None"}
                        </button>
                      );
                    })}
                  </div>
                  {firstMonthOffer && !pickedOffer && (
                    <p className={hintClass}>
                      This quote carries {firstMonthOfferName(firstMonthOffer)}
                      {firstMonthOffer.code ? ` (${firstMonthOffer.code})` : ""}, an offer no longer listed here.
                    </p>
                  )}
                  {firstMonthOffer && (
                    <p className={hintClass}>
                      {offerFirstMonth !== null
                        ? `${firstMonthLine(firstMonthOffer, offerFirstMonth)}, then the regular rate. It shows on the quote page, the sign screen, the PDF and the confirmation email, and goes into PoolLogic's notes for the first invoice.`
                        : "Enter one monthly rate (e.g. 160/mo) and the first month is worked out from it. Until then the quote shows no offer."}
                      {data.proposal.pricingMode === "tiers"
                        ? " The yearly plan doesn't get it: its card says the offer is for monthly billing."
                        : ""}
                    </p>
                  )}
                  {firstMonthOffer && offerEnded && (
                    <p className="flex items-start gap-2 rounded-xl border border-[#b9d3ea] bg-[#f4f8fc] px-3 py-2 text-xs leading-relaxed text-[#3d4a5c]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        This offer ended {pickedOffer ? offerEndLabel(pickedOffer) : ""}. It
                        still goes on the quote if you leave it picked.
                      </span>
                    </p>
                  )}
                </div>
              )}
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border border-[#e3e8ef] bg-white p-4 ${
                  data.proposal.pricingMode === "tiers" ? "opacity-50" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={data.proposal.includeBenefits}
                  onChange={(e) =>
                    update("proposal", "includeBenefits", e.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-brand-blue"
                />
                <span className="text-sm text-[#0a1628]">
                  Show the &ldquo;{trustHeading(jobKind)}&rdquo; panel{" "}
                  <span className="text-[#5b6676]">
                    {data.proposal.pricingMode === "tiers"
                      ? "(always shown on a tiered proposal, because it defines the service both plans include)"
                      : "(recommended)"}
                  </span>
                </span>
              </label>
            </Section>

            {data.proposal.pricingMode === "tiers" && (
              <Section stacked title="Plans">
                <p className="text-xs leading-relaxed text-[#5b6676]">
                  {`The PDF shows the upgrade as “Everything in ${
                    data.proposal.tiers[0]?.name || "the first plan"
                  }, plus” its own extras, because both cards sit side by side there. The web page lists everything in each card instead: a phone stacks them with the recommended one first, where a backward reference would point at something not yet read.`}
                </p>
                {data.proposal.tiers.map((tier, i) => (
                  <div
                    key={i}
                    className="space-y-4 rounded-xl border border-[#e3e8ef] bg-white p-4"
                  >
                    {/* Collapsed by default: the presets are right for almost
                        every proposal, so the common case is reading them, not
                        rewriting them. The summary keeps the two things that DO
                        change per customer — which plan is recommended, and the
                        rate — visible without expanding anything. */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                        Plan {i + 1}
                      </span>
                      <span className="font-semibold text-[#0a1628]">
                        {tier.name.trim() || "Unnamed plan"}
                      </span>
                      {tier.price.trim() && (
                        <span className="text-sm text-[#1669AE]">
                          {formatPrice(tier.price)}
                        </span>
                      )}
                      <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-[#0a1628]">
                        <input
                          type="radio"
                          name="recommended-tier"
                          checked={tier.recommended}
                          onChange={() => setRecommended(i)}
                          className="h-4 w-4 accent-brand-blue"
                        />
                        Recommended
                      </label>
                      <button
                        type="button"
                        aria-expanded={editingTier === i}
                        onClick={() =>
                          setEditingTier(editingTier === i ? null : i)
                        }
                        className="inline-flex items-center gap-1 rounded-[10px] border border-[#e3e8ef] px-3 py-1.5 text-sm font-semibold text-[#3d4a5c] hover:bg-[#f6f8fa] hover:text-[#0a1628]"
                      >
                        {editingTier === i ? "Done" : "Edit"}
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${editingTier === i ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                    {editingTier === i && (
                      <div className="space-y-4">
                        <FieldShell id={`tier-name-${i}`} label="Plan name">
                          <input
                            id={`tier-name-${i}`}
                            className={fieldClass}
                            placeholder=" "
                            value={tier.name}
                            onChange={(e) =>
                              updateTier(i, { name: e.target.value })
                            }
                          />
                        </FieldShell>
                        {/* Read-only: both plans price off the base rate
                            above, so there's nothing to type here and no way
                            for the two to disagree. */}
                        <div className="rounded-xl border border-[#e3e8ef] bg-white px-4 py-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                            Price
                          </p>
                          {tier.price.trim() ? (
                            <>
                              <p className="text-lg font-bold text-[#0a1628]">
                                {formatPrice(tier.price)}
                              </p>
                              {tier.priceNote.trim() && (
                                <p className="text-xs font-semibold text-[#1669AE]">
                                  {tier.priceNote}
                                </p>
                              )}
                              {tier.billingNote?.trim() && (
                                <p className="text-xs text-[#5b6676]">
                                  {tier.billingNote}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="text-sm text-[#5b6676]">
                              Set the base rate above.
                            </p>
                          )}
                          <p className="mt-1 text-xs text-[#5b6676]">
                            Calculated from the base rate.
                          </p>
                        </div>
                        <FieldShell
                          id={`tier-tagline-${i}`}
                          label="One-line tagline"
                        >
                          <input
                            id={`tier-tagline-${i}`}
                            className={fieldClass}
                            placeholder=" "
                            value={tier.tagline}
                            onChange={(e) =>
                              updateTier(i, { tagline: e.target.value })
                            }
                          />
                        </FieldShell>
                        <FieldShell
                          id={`tier-includes-${i}`}
                          label={
                            i === 0
                              ? "What's included (one per line)"
                              : "What it adds (one per line)"
                          }
                        >
                          <textarea
                            id={`tier-includes-${i}`}
                            rows={6}
                            className={textareaClass}
                            placeholder=" "
                            value={tier.includes.join("\n")}
                            onChange={(e) => {
                              /*
                               * sharedCount is an INDEX into this list — the
                               * point where the rows both cards share end and
                               * this plan's own extras begin. Rewriting the
                               * list without moving it silently reclassified
                               * rows: add a line above the divide and the
                               * annual card's first perk became a shared row;
                               * delete one and a shared promise moved under
                               * "Everything in Pay Monthly, plus".
                               *
                               * Kept in range as well as shifted, so deleting
                               * more rows than the divide can absorb cannot
                               * leave it pointing past the end.
                               */
                              const next = e.target.value.split("\n");
                              const delta = next.length - tier.includes.length;
                              updateTier(i, {
                                includes: next,
                                ...(tier.sharedCount != null
                                  ? {
                                      sharedCount: Math.max(
                                        0,
                                        Math.min(
                                          next.length,
                                          tier.sharedCount + delta,
                                        ),
                                      ),
                                    }
                                  : {}),
                              });
                            }}
                          />
                        </FieldShell>
                        {i > 0 && (
                          <FieldShell
                            id={`tier-value-${i}`}
                            label="Value note (the break-even line)"
                          >
                            <textarea
                              id={`tier-value-${i}`}
                              rows={3}
                              className={textareaClass}
                              placeholder=" "
                              value={tier.valueNote}
                              onChange={(e) =>
                                updateTier(i, { valueNote: e.target.value })
                              }
                            />
                          </FieldShell>
                        )}
                        <FieldShell
                          id={`tier-fine-${i}`}
                          label="Fine print / limits"
                        >
                          <textarea
                            id={`tier-fine-${i}`}
                            rows={3}
                            className={textareaClass}
                            placeholder=" "
                            value={tier.finePrint}
                            onChange={(e) =>
                              updateTier(i, { finePrint: e.target.value })
                            }
                          />
                        </FieldShell>
                      </div>
                    )}
                  </div>
                ))}
              </Section>
            )}

            <Section stacked title="Additional services">
              <p className="-mt-1 text-sm text-[#5b6676]">
                Extras listed separately on the proposal. Add one, then set its
                price.
              </p>
              {/* An even grid: three across from 640px, two on a phone. */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ADDON_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      addAddOn(preset.label, preset.defaultPrice ?? "")
                    }
                    className="flex min-h-11 items-center rounded-[10px] border border-[#dfe4ea] bg-white px-3 py-2 text-left text-[14px] leading-[1.3] text-[#0a1628] transition-colors hover:border-[#1669AE] hover:bg-[#f6f8fa]"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
              {data.proposal.addOns.length > 0 && (
                <div className="space-y-2">
                  {/* Never wider than the screen: on a phone the name has
                      its own line and the price shares the next with the
                      remove button; from 640px it is one row. */}
                  {data.proposal.addOns.map((a, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[minmax(0,1fr)_48px] gap-2 sm:grid-cols-[minmax(0,1fr)_140px_40px]"
                    >
                      <label htmlFor={`addon-name-${i}`} className="sr-only">
                        Service {i + 1}
                      </label>
                      <input
                        id={`addon-name-${i}`}
                        className={`${addonInput} col-span-2 sm:col-span-1`}
                        placeholder="Service"
                        autoCapitalize="words"
                        value={a.label}
                        onChange={(e) =>
                          updateAddOn(i, "label", e.target.value)
                        }
                        onBlur={(e) =>
                          updateAddOn(i, "label", toTitleCase(e.target.value))
                        }
                      />
                      <label htmlFor={`addon-price-${i}`} className="sr-only">
                        Price for service {i + 1}
                      </label>
                      <input
                        id={`addon-price-${i}`}
                        inputMode="decimal"
                        className={addonInput}
                        placeholder="Price"
                        value={a.price}
                        onChange={(e) =>
                          updateAddOn(i, "price", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => removeAddOn(i)}
                        aria-label={`Remove service ${i + 1}`}
                        className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-[#dfe4ea] bg-white text-[#5b6676] hover:bg-[#f6f8fa] hover:text-[#0a1628] sm:h-[46px] sm:w-10"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => addAddOn()}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1669AE] hover:text-[#0a1628] sm:min-h-10"
              >
                + Custom line
              </button>
            </Section>

            <Section stacked title="Sanitization and equipment">
              <FieldShell id="p-san" label="Sanitization">
                <select
                  id="p-san"
                  className={`${selectClass} ${selectTone(data.pool.sanitization)}`}
                  value={data.pool.sanitization}
                  /* Re-syncs the tiers in the SAME update, the same
                     one-state-change rule as the filter controls; sync only
                     touches machine text, so an edited card is still safe. */
                  onChange={(e) =>
                    setData((p) => ({
                      ...p,
                      pool: { ...p.pool, sanitization: e.target.value },
                      proposal: {
                        ...p.proposal,
                        tiers: syncFilterService(
                          p.proposal.tiers,
                          {
                            type: p.pool.filterType,
                            included: p.pool.filterServiceIncluded === "yes",
                          },
                        ),
                      },
                    }))
                  }
                >
                  <option value="">Select…</option>
                  {SANITIZATION_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </FieldShell>
              <div className="grid grid-cols-1 items-end gap-[18px] sm:grid-cols-2">
                <FieldShell id="p-pump" label="Pump">
                  <input
                    id="p-pump"
                    className={fieldClass}
                    placeholder=" "
                    autoCapitalize="words"
                    value={data.pool.pump}
                    onChange={(e) => update("pool", "pump", e.target.value)}
                    onBlur={(e) =>
                      update("pool", "pump", toTitleCase(e.target.value))
                    }
                  />
                </FieldShell>
                <FieldShell id="p-heater" label="Heater">
                  <input
                    id="p-heater"
                    className={fieldClass}
                    placeholder=" "
                    autoCapitalize="words"
                    value={data.pool.heater}
                    onChange={(e) => update("pool", "heater", e.target.value)}
                    onBlur={(e) =>
                      update("pool", "heater", toTitleCase(e.target.value))
                    }
                  />
                </FieldShell>
                {/* Filter type and its make/model sit together — with five fields
                    in a two-column grid the model field previously landed beside
                    Heater, pairing it with the wrong thing. */}
                <FieldShell id="p-filter-type" label="Filter type">
                  <select
                    id="p-filter-type"
                    className={`${selectClass} ${selectTone(data.pool.filterType)}`}
                    value={data.pool.filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <option value="">Select…</option>
                    {FILTER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </FieldShell>
                <FieldShell id="p-filter" label="Filter make & model">
                  <input
                    id="p-filter"
                    className={fieldClass}
                    placeholder=" "
                    autoCapitalize="words"
                    value={data.pool.filter}
                    onChange={(e) => update("pool", "filter", e.target.value)}
                    onBlur={(e) =>
                      update("pool", "filter", toTitleCase(e.target.value))
                    }
                  />
                </FieldShell>
              </div>
              {/* A required choice, not a dropdown with a default. This field
                  decides whether the quote promises a filter replacement, so it
                  must be answered deliberately — and two full-width buttons beat
                  a select on a phone: bigger targets, no truncated option text,
                  and "unanswered" is visible at a glance. */}
              {supportsFilterService(data.pool.filterType) && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#0a1628]">
                    {inclusionQuestion(data.pool.filterType)}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      {
                        value: "yes",
                        label: "Yes",
                        hint: "Included in the monthly cost",
                      },
                      {
                        value: "no",
                        label: "No",
                        hint: "Quoted separately when needed",
                      },
                    ].map((opt) => {
                      const on = filterAnswer === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setFilterIncluded(opt.value)}
                          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                            on
                              ? "border-[#1669AE] bg-brand-blue text-white ring-2 ring-[#1669AE]/40"
                              : "border-[#e3e8ef] bg-white text-[#3d4a5c] hover:border-[#1669AE] hover:text-[#0a1628]"
                          }`}
                        >
                          {/* A filled tick, not just a tint: the previous 25%
                              wash over a navy panel was easy to mistake for the
                              browser's focus ring. */}
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              on
                                ? "border-white bg-white text-brand-blue"
                                : "border-[#dfe4ea]"
                            }`}
                          >
                            {on && (
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            )}
                          </span>
                          <span>
                            <span className="block text-base font-semibold">
                              {opt.label}
                            </span>
                            <span
                              className={`block text-xs ${on ? "text-white/90" : "text-[#5b6676]"}`}
                            >
                              {opt.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {filterAnswer === "" && (
                    <p className="text-xs text-[#3d4a5c]">
                      Pick one. This decides whether the quote promises a
                      filter replacement.
                    </p>
                  )}
                </div>
              )}

              {/* Automation had its own field; it's rare enough on a sales
                  document that it lives here now when it's worth a mention. */}
              <FieldShell
                id="p-eqnotes"
                label="Equipment notes (automation, anything unusual)"
              >
                <textarea
                  id="p-eqnotes"
                  rows={2}
                  className={textareaClass}
                  placeholder=" "
                  value={data.pool.equipmentNotes}
                  onChange={(e) =>
                    update("pool", "equipmentNotes", e.target.value)
                  }
                />
              </FieldShell>
            </Section>

            {/* Shut by default: quotes are mostly written off site, without
                the dimensions. Opens itself when a restored draft already has
                any of them, so collapsing never hides typed data. */}
            <CollapsibleSection
              stacked
              title="Pool size and volume"
              hint="Optional"
              defaultOpen={Boolean(
                data.pool.gallons.trim() ||
                  data.pool.shape.trim() ||
                  data.pool.length.trim() ||
                  data.pool.width.trim() ||
                  data.pool.avgDepth.trim(),
              )}
            >
              <div className="grid grid-cols-1 items-end gap-[18px] sm:grid-cols-2">
                <FieldShell id="p-gal" label="Volume (gallons)">
                  <input
                    id="p-gal"
                    inputMode="numeric"
                    className={fieldClass}
                    placeholder=" "
                    value={data.pool.gallons}
                    onChange={(e) => update("pool", "gallons", e.target.value)}
                  />
                </FieldShell>
                <FieldShell id="p-shape" label="Shape">
                  <select
                    id="p-shape"
                    className={`${selectClass} ${selectTone(data.pool.shape)}`}
                    value={data.pool.shape}
                    onChange={(e) => update("pool", "shape", e.target.value)}
                  >
                    <option value="">Select…</option>
                    <option>Rectangle</option>
                    <option>Oval / Freeform</option>
                    <option>Round</option>
                    <option>Kidney</option>
                    <option>L-shape</option>
                    <option>Other</option>
                  </select>
                </FieldShell>
              </div>
              <div className="grid grid-cols-3 items-end gap-3">
                <FieldShell id="p-len" label="Length (ft)">
                  <input
                    id="p-len"
                    inputMode="decimal"
                    className={fieldClass}
                    placeholder=" "
                    value={data.pool.length}
                    onChange={(e) => update("pool", "length", e.target.value)}
                  />
                </FieldShell>
                <FieldShell id="p-wid" label="Width (ft)">
                  <input
                    id="p-wid"
                    inputMode="decimal"
                    className={fieldClass}
                    placeholder=" "
                    value={data.pool.width}
                    onChange={(e) => update("pool", "width", e.target.value)}
                  />
                </FieldShell>
                <FieldShell id="p-dep" label="Avg depth (ft)">
                  <input
                    id="p-dep"
                    inputMode="decimal"
                    className={fieldClass}
                    placeholder=" "
                    value={data.pool.avgDepth}
                    onChange={(e) => update("pool", "avgDepth", e.target.value)}
                  />
                </FieldShell>
              </div>
              {/* The dimensions above already say what the volume is — so say
                  it, as a RANGE, and let one tap put it in the field. Never a
                  bare number: see poolVolume.ts. Never auto-filled either —
                  the operator stays the author of what the document claims. */}
              {(() => {
                const range = suggestGallonsRange(data.pool);
                if (!range) return null;
                const label = `${range} gallons`;
                const applied = data.pool.gallons.trim() === label;
                return (
                  <p className="flex flex-wrap items-center gap-2 text-sm text-[#5b6676]">
                    <span>
                      These dimensions work out to about{" "}
                      <span className="font-semibold text-[#0a1628]">
                        {label}
                      </span>
                      .
                    </span>
                    {applied ? (
                      <span className="text-xs text-[#5b6676]">
                        In the volume field.
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => update("pool", "gallons", label)}
                        className="rounded-[10px] border border-[#e3e8ef] bg-white px-2.5 py-1 text-xs font-semibold text-[#0a1628] transition-colors hover:border-[#1669AE] hover:bg-[#f6f8fa]"
                      >
                        {data.pool.gallons.trim() ? "Replace volume" : "Use it"}
                      </button>
                    )}
                  </p>
                );
              })()}
              <a
                href="/tools/pool-volume-calculator/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1669AE] hover:text-[#0a1628]"
              >
                <Calculator className="h-4 w-4" /> Open the volume calculator
                (your draft is saved)
              </a>
            </CollapsibleSection>

            <Section stacked title="Photos">
              <PhotoPicker
                photos={photos}
                setPhotos={setPhotos}
                hint="Optional. Add pool or property photos to the proposal."
                dropZone
              />
            </Section>
              </>
            )}
          </div>
      </div>

      {chooserComplete && (
        <>
          <BuilderActionBar
            note={sendNote}
            error={status.kind === "error" ? status.message : ""}
            onPreview={() => setPreviewOpen(true)}
            previewButtonRef={previewButtonRef}
            send={sendAction}
            link={linkAction}
            linkHint={linkHint}
          />
          <PreviewPanel
            open={previewOpen}
            onClose={() => setPreviewOpen(false)}
            returnFocusRef={previewButtonRef}
            label="Proposal preview"
          >
            <ProposalPreview
              data={data}
              photos={photos}
              dateLabel={proposalDateLabel()}
            />
          </PreviewPanel>
        </>
      )}
    </div>
  );
};

// HTML mirror of the PDF, kept visually close so the preview is trustworthy.
const ProposalPreview = ({
  data,
  photos,
  dateLabel,
}: {
  data: ProposalData;
  photos: string[];
  dateLabel: string;
}) => {
  const { customer, pool, proposal } = data;
  const dims = [
    pool.length && `${pool.length} ft L`,
    pool.width && `${pool.width} ft W`,
    pool.avgDepth && `${pool.avgDepth} ft avg`,
  ]
    .filter(Boolean)
    .join(" × ");
  const tiered = proposal.pricingMode === "tiers" && proposal.tiers.length > 0;
  const previewKind = jobKindOf(proposal.jobKind);
  const filterOption = {
    type: pool.filterType,
    included: pool.filterServiceIncluded === "yes",
  };
  const extras = includedExtras(filterOption, pool.sanitization);
  const tiers = tiered ? proposal.tiers : [];
  const delta = tierDelta(tiers[0], tiers[1]);
  // The door hanger offer, as the PDF prints it.
  const offer = firstMonthOfferOf(proposal);
  const singleFirstMonth = firstMonthPrice(offer, proposal.price, false);
  return (
    <div className="overflow-hidden rounded-[12px] border border-stone-200 bg-white text-stone-800">
      <div className="flex items-center justify-between border-b-4 border-brand-blue bg-white px-6 py-5 text-[#0a1628]">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-[#5b6676]">
            Suncoast Pool Pros
          </div>
          <div className="mt-0.5 text-lg font-bold">Service Proposal</div>
        </div>
        <div className="text-right">
          <div className="text-[9px] uppercase tracking-wide text-[#5b6676]">
            Date
          </div>
          <div className="text-sm">{dateLabel}</div>
        </div>
      </div>
      <div className="space-y-5 px-6 py-5 text-sm">
        {/* The heading goes with its rows: a quote raised from an address
            alone printed "PREPARED FOR" over nothing at all. */}
        {[customer.name, customer.address, customer.email, customer.phone].some(
          (v) => v.trim(),
        ) && (
          <PreviewBlock label="Prepared For">
            <PreviewRow label="Name" value={customer.name} />
            <PreviewRow label="Service Address" value={customer.address} />
            <PreviewRow label="Email" value={customer.email} />
            <PreviewRow label="Phone" value={customer.phone} />
          </PreviewBlock>
        )}

        {/* Mirrors ProposalDocument exactly. A preview that shows the weekly
            promises while the PDF carries the one-time ones is worse than no
            preview — it is the operator approving a document they did not see. */}
        {(proposal.includeBenefits || tiered) && (
          <div className="rounded-[10px] border border-[#cfe3f2] bg-[#eef6fb] px-4 py-3">
            <div className="mb-2 text-sm font-bold text-brand-blue-dark">
              {previewKind === "recurring"
                ? BENEFITS_HEADING
                : trustHeading(previewKind)}
            </div>
            <ul className="space-y-1">
              {(previewKind === "recurring"
                ? includedBenefits(filterOption, pool.sanitization)
                : jobAssurances(previewKind)
              ).map((b, i) => (
                <li
                  key={i}
                  className="flex gap-2 py-[3px] text-[13px] font-semibold leading-relaxed text-stone-800"
                >
                  <span className="text-[#10b981]">✓</span>
                  {b}
                </li>
              ))}
            </ul>
            {/* Mirrors the PDF's excluded-filter disclosure so the operator
                previews exactly what the customer will read. */}
            {previewKind === "recurring" && !filterOption.included && (
              <p className="mt-3 border-t border-stone-200 pt-2 text-[11px] leading-relaxed text-stone-500">
                {benefitsFootnote(filterOption)}
              </p>
            )}
          </div>
        )}

        {showsExtrasTable(previewKind) &&
          (proposal.includeBenefits || tiered) &&
          extras.length > 0 && (
            <PreviewBlock label={EXTRAS_HEADING}>
              <p className="mb-2 text-[12px] leading-relaxed text-stone-700">
                {extrasIntroFor(filterOption.included)}
              </p>
              <div>
                <div className="flex gap-2 border-b border-stone-200 pb-1 text-[8px] uppercase tracking-wide text-stone-400">
                  <span className="flex-1" />
                  <span className="w-16 text-right">{EXTRAS_COL_THEIRS}</span>
                  <span className="w-12 text-right">{EXTRAS_COL_YOURS}</span>
                </div>
                {extras.map((x, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2 py-1 ${
                      i < extras.length - 1 ? "border-b border-stone-100" : ""
                    }`}
                  >
                    <span className="flex-1">
                      <span className="block text-[12px] font-semibold text-navy">
                        {x.label}
                      </span>
                      <span className="block text-[9px] text-stone-400">
                        {x.basis}
                      </span>
                    </span>
                    <span className="w-16 text-right text-[12px] text-stone-500 line-through">
                      {x.typical}
                    </span>
                    <span className="w-12 text-right text-[11px] font-bold text-[#10b981]">
                      {EXTRAS_INCLUDED_LABEL}
                    </span>
                  </div>
                ))}
                <p className="mt-1.5 text-[10px] italic leading-snug text-stone-400">
                  {EXTRAS_NOTE}
                </p>
              </div>
            </PreviewBlock>
          )}

        {(pool.gallons || dims || pool.shape || pool.sanitization) && (
          <PreviewBlock label="Pool — Size & Volume">
            <PreviewRow
              label="Volume"
              value={pool.gallons ? `${pool.gallons} gallons` : ""}
            />
            <PreviewRow label="Dimensions" value={dims} />
            <PreviewRow label="Shape" value={pool.shape} />
            <PreviewRow label="Sanitization" value={pool.sanitization} />
          </PreviewBlock>
        )}

        {(pool.pump ||
          pool.filterType ||
          pool.filter ||
          pool.heater ||
          pool.equipmentNotes) && (
          <PreviewBlock label="Equipment">
            <PreviewRow label="Pump" value={pool.pump} />
            <PreviewRow
              label="Filter"
              value={[pool.filterType, pool.filter]
                .filter((v) => v.trim())
                .join(" — ")}
            />
            <PreviewRow label="Heater" value={pool.heater} />
            <PreviewRow label="Notes" value={pool.equipmentNotes} />
          </PreviewBlock>
        )}

        {proposal.scope.trim() && (
          <PreviewBlock label="Scope of Work">
            <p className="whitespace-pre-line leading-relaxed text-stone-700">
              {proposal.scope.trim()}
            </p>
          </PreviewBlock>
        )}

        {tiered ? (
          <PreviewBlock label="Choose Your Plan">
            {/* Stacked on a phone — two 130px columns are unreadable, and the
                preview is checked on a phone at the poolside more than anywhere
                else. The PDF keeps its two columns; it has 520pt to play with. */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {tiers.map((tier, i) => (
                <div
                  key={i}
                  className={`rounded-[10px] border p-2.5 ${
                    tier.recommended
                      ? "border-brand-blue bg-[#f1f7fc]"
                      : "border-stone-200"
                  }`}
                >
                  {tier.recommended && (
                    <span className="mb-1.5 inline-block rounded bg-brand-blue px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
                      Recommended
                    </span>
                  )}
                  <div className="text-[13px] font-bold text-navy">
                    {tier.name.trim()}
                  </div>
                  {tier.tagline.trim() && (
                    <div className="text-[10px] leading-snug text-stone-500">
                      {tier.tagline.trim()}
                    </div>
                  )}
                  {tier.price.trim() && (
                    <div className="mt-1 text-base font-bold text-brand-blue-dark">
                      {formatPrice(tier.price)}
                    </div>
                  )}
                  {tier.priceNote.trim() ? (
                    <div className="text-[10px] font-bold text-brand-blue">
                      {tier.priceNote.trim()}
                    </div>
                  ) : null}
                  {tier.billingNote?.trim() ? (
                    <div className="text-[10px] text-stone-500">
                      {tier.billingNote.trim()}
                    </div>
                  ) : i > 0 && delta ? (
                    <div className="text-[10px] font-bold text-brand-blue">
                      {delta} more than {tiers[i - 1].name.trim()}
                    </div>
                  ) : null}
                  {(() => {
                    if (!offer) return null;
                    const yearly = billedOnceTotal(tier) !== null;
                    const first = firstMonthPrice(offer, tier.price, yearly);
                    return first !== null ? (
                      <div className="text-[10px] font-bold text-brand-blue">
                        {firstMonthLine(offer, first)}
                      </div>
                    ) : yearly ? (
                      <div className="text-[10px] text-stone-500">
                        {firstMonthYearlyNote(offer)}
                      </div>
                    ) : null;
                  })()}
                  {(tier.includes.some((x) => x.trim()) || i > 0) && (
                    <div className="my-1.5 h-px bg-stone-200" />
                  )}
                  {/* MIRRORS THE PDF, and has to keep doing so — this is the
                      only look the operator gets at the document before it is
                      sent, so anything the preview quietly omits is something
                      nobody checks. */}
                  {(() => {
                    const ladder = i > 0 && !!tiers[i - 1]?.name?.trim();
                    const sp = splitTierIncludes(
                      tier,
                      ladder ? (tiers[i - 1]?.includes ?? []) : [],
                    );
                    const shown = sp.extras.length ? sp.extras : sp.shared;
                    const row = (item: string, j: number) => (
                      <div
                        key={j}
                        className="flex gap-1.5 text-[10px] leading-snug text-stone-700"
                      >
                        <span className="text-[#10b981]">•</span>
                        <span>{item}</span>
                      </div>
                    );
                    return (
                      <>
                        {ladder && (
                          <div className="mb-1 text-[10px] font-bold text-navy">
                            Everything in {tiers[i - 1].name.trim()}, plus:
                          </div>
                        )}
                        {shown.map(row)}
                      </>
                    );
                  })()}
                </div>
              ))}
            </div>
            {tiers.some((t) => t.finePrint.trim()) && (
              <div className="mt-2 space-y-0.5">
                {tiers
                  .filter((t) => t.finePrint.trim())
                  .map((t, i, arr) => (
                    <p
                      key={i}
                      className="text-[9px] leading-snug text-stone-400"
                    >
                      {arr.length > 1 && (
                        <span className="font-semibold text-stone-500">
                          {t.name.trim()}:{" "}
                        </span>
                      )}
                      {t.finePrint.trim()}
                    </p>
                  ))}
              </div>
            )}
            {tiers.map((tier, i) =>
              tier.valueNote.trim() ? (
                <div
                  key={i}
                  className={`mt-2 rounded-[10px] border px-3 py-2 text-[11px] leading-relaxed ${
                    tier.recommended
                      ? "border-[#f0dcb4] bg-[#fff8ec] text-[#8a5a10]"
                      : "border-[#d4e6f4] bg-[#f1f7fc] text-brand-blue-dark"
                  }`}
                >
                  {tier.valueNote.trim()}
                </div>
              ) : null,
            )}
          </PreviewBlock>
        ) : proposal.price.trim() ? (
          <div className="flex items-center justify-between rounded-[10px] border border-[#d6e6f3] bg-[#f1f6fb] px-4 py-3">
            <span className="text-stone-500">Total</span>
            <span className="text-right">
              <span className="block text-lg font-bold text-brand-blue-dark">
                {formatPrice(proposal.price)}
              </span>
              {offer && singleFirstMonth !== null && (
                <span className="block text-[11px] font-bold text-brand-blue">
                  {firstMonthLine(offer, singleFirstMonth)}
                </span>
              )}
            </span>
          </div>
        ) : null}

        {proposal.addOns.some((a) => a.label.trim() || a.price.trim()) && (
          <PreviewBlock label="Additional Services">
            {proposal.addOns
              .filter((a) => a.label.trim() || a.price.trim())
              .map((a, i) => (
                <div key={i} className="flex justify-between gap-3">
                  <span className="text-stone-700">
                    {a.label.trim() || "—"}
                  </span>
                  <span className="font-medium text-stone-800">
                    {formatPrice(a.price)}
                  </span>
                </div>
              ))}
          </PreviewBlock>
        )}

        <div className="rounded-[10px] border border-[#bfe7c6] bg-[#eefaf0] px-4 py-3 text-[13px] leading-relaxed text-[#1d7a33]">
          To accept, open your proposal link and choose your start date.
          <span className="block text-[12px] text-[#2f7a3f]">
            The PDF they download from their proposal page prints the full link here.
          </span>
        </div>

        {photos.length > 0 && (
          <>
            <div className="flex items-center gap-3 pt-1 text-[10px] font-bold uppercase tracking-wide text-stone-400">
              <span className="h-px flex-1 bg-stone-200" />
              Page 2
              <span className="h-px flex-1 bg-stone-200" />
            </div>
            <PreviewBlock label="Photos">
              <div className="flex flex-wrap gap-2">
                {photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Photo ${i + 1}`}
                    className="h-20 w-28 rounded border border-stone-200 object-cover"
                  />
                ))}
              </div>
            </PreviewBlock>
          </>
        )}
      </div>
    </div>
  );
};
