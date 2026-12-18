/**
 * The commercial bid builder.
 *
 * Deliberately NOT a mode on ProposalBuilder. A commercial bid quotes many
 * bodies of water rather than one pool, carries a statutory classification that
 * changes what it may promise, prices by frequency instead of by plan, and
 * needs a page of contract terms a homeowner never sees. Sharing the file would
 * have meant an `if commercial` branch through every field of a builder that is
 * already 1,500 lines.
 *
 * WHAT IT SHARES with the residential builder, on purpose: the customer-facing
 * primitives (Section, FieldShell), the autosaved draft, the proposal number,
 * quote storage, and the review-before-send step. Those are about *sending a
 * document*, which is the same job whoever is reading it.
 *
 * The form order follows the document order, because the operator is usually
 * filling this in from a site survey and reading down their own notes: what the
 * property is, what water is on it, what we will do, what it costs, on what
 * terms.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Home,
  Link2,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { FieldShell, fieldClass, selectClass, textareaClass } from './adminFields';
import { ADMIN_COLUMN, ADMIN_CONTROL_SKIN } from './adminTheme';
import { useBusinessProfile, useCommercialDraft } from '@/lib/useAdminDraft';
import { commercialDateLabel, commercialFilename, renderCommercialPdf } from '@/lib/commercialPdf';
import { reserveProposalNumber, saveCommercialBid } from '@/lib/adminApi';
import { newWaterBody, type CustomerInfo, type WaterBody } from '@/lib/adminApi';
import { copyText } from '@/lib/clipboard';
import {
  addressPartsOf,
  BID_OPTIONS,
  bidTotals,
  composeAddress,
  moneyOrBlank,
  notCoveredLine,
  type AddressParts,
} from './commercialBid';
import { toTitleCase, formatUsPhone } from '@/lib/textFormat';
import { Section } from './adminUi';
import {
  CLASSIFICATIONS,
  CLASSIFICATION_DISCLAIMER,
  classificationFor,
  looksLikeZip,
  requiresDailyLog,
  tierFor,
  unitsProblem,
} from './commercialClassification';
import {
  exclusionsFor,
  FEED_OPTIONS,
  feedOf,
  logModelsFor,
  scopeFor,
  toggleFeed,
} from './commercialScope';
import { TERM_DEFAULTS } from './commercialTerms';

const BODY_KINDS = [
  { value: 'pool', label: 'Swimming pool' },
  { value: 'spa', label: 'Spa / hot tub' },
  { value: 'wading', label: 'Wading / kiddie pool' },
  { value: 'feature', label: 'Water feature / fountain' },
];

const FILTER_TYPES = ['Cartridge', 'DE', 'Sand', 'Regenerative DE', 'Other'];

/** The three columns a commercial bid is priced in. */
const FREQUENCIES = [
  { field: 'price2x' as const, label: '2× / week', short: '2×' },
  { field: 'price3x' as const, label: '3× / week', short: '3×' },
  { field: 'price5x' as const, label: '5× / week', short: '5×' },
];

const priceInput =
  `h-11 w-full border ${ADMIN_CONTROL_SKIN} px-3 text-[15px] placeholder-[#8a95a3] transition-[border-color,box-shadow]`;

/** The PDF's formatting (commercialBid.ts): a price, or a dash for none. */
const money = (n: number): string => moneyOrBlank(n) || '—';

/**
 * Which stored bid this draft is: the number and date printed on it, its row
 * (token) and, once made, its view-only link. Kept in localStorage beside the
 * draft (scpp_commercial_draft) because a ref alone was lost on a reload or a
 * trip to the other builder, and the next save then inserted a NEW row with a
 * new number and link while the board kept the old one, showing the old
 * price. Cleared only by "Clear", which starts a new bid.
 */
type BidRef = { token: string | null; number: number | null; dateLabel: string | null; url: string };
const BID_REF_KEY = 'scpp_commercial_bid_ref';
const EMPTY_BID_REF: BidRef = { token: null, number: null, dateLabel: null, url: '' };
const readBidRef = (): BidRef => {
  try {
    const v = JSON.parse(window.localStorage.getItem(BID_REF_KEY) || 'null') as Partial<BidRef> | null;
    if (!v || typeof v !== 'object') return EMPTY_BID_REF;
    return {
      token: typeof v.token === 'string' && v.token ? v.token : null,
      number: typeof v.number === 'number' ? v.number : null,
      dateLabel: typeof v.dateLabel === 'string' && v.dateLabel ? v.dateLabel : null,
      url: typeof v.url === 'string' ? v.url : '',
    };
  } catch {
    return EMPTY_BID_REF;
  }
};

/**
 * Under the classification pick: the rental test that moves a property into
 * or out of the class picked (514.0115, legal check Dec 17 2026). An exempt
 * class tells the board the days between are "up to you", so picking one for a
 * regulated pool is the costly mistake.
 */
const classHint = (key: string): string =>
  key === 'condo-small'
    ? 'Check the rentals first. If any unit is licensed as a vacation rental (regular Airbnb or VRBO stays under 30 days are the sign), pick “Condominium permitting short-term rentals” instead: the pool is regulated.'
    : key === 'condo-large'
      ? 'Check the condo documents first. If they allow rentals under 60 days, pick “Condominium permitting short-term rentals” instead: the pool is regulated.'
      : key === 'hoa-small'
        ? 'Check the rentals first. If any home is licensed as a vacation rental (regular Airbnb or VRBO stays under 30 days are the sign), pick “Apartments, hotel, … townhouses” instead: the pool is regulated.'
        : key === 'public-lodging'
          ? 'A homeowners’ or townhouse association of 32 units or fewer with no vacation rental homes is exempt: pick “Homeowners’ or property association, 32 units or parcels or fewer” instead.'
          : '';

export const CommercialBuilder = ({
  handoff = null,
  onHandoffApplied,
  onResidential,
}: {
  /** Customer typed into the residential builder before it turned out to be
   *  a commercial property. Null in every other case. */
  handoff?: CustomerInfo | null;
  onHandoffApplied: () => void;
  onResidential: () => void;
}) => {
  const { data, setData, update, clearDraft } = useCommercialDraft();
  // Its own store, so "Clear" wipes the bid and never our licence numbers.
  const { data: profile, update: updateProfile } = useBusinessProfile();
  const [confirmClear, setConfirmClear] = useState(false);
  const [building, setBuilding] = useState(false);
  const [buildError, setBuildError] = useState('');
  /**
   * This bid's identity: the number and date printed on it, its stored row
   * and its view-only link (see BidRef). Read from localStorage on mount and
   * written on every change, so it survives a reload or a trip to the other
   * builder exactly as the draft does, and "Clear" is the only thing that
   * starts a new bid.
   */
  const [initialRef] = useState(readBidRef);
  const bidRef = useRef<BidRef>(initialRef);
  const writeRef = (patch: Partial<BidRef>) => {
    bidRef.current = { ...bidRef.current, ...patch };
    try {
      window.localStorage.setItem(BID_REF_KEY, JSON.stringify(bidRef.current));
    } catch {
      /* Private mode: the identity lasts as long as this page does. */
    }
  };
  const [saved, setSaved] = useState(!!initialRef.token);
  /** The view-only link, once one has been made for this bid. */
  const [bidLink, setBidLink] = useState(initialRef.url);
  const [linking, setLinking] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  /**
   * One action at a time across Download and Create link. Two at once each
   * reserved a number and inserted a row: a PDF saying #1015 and a link
   * opening #1016. A ref, not state: it is set before the next click can read
   * it, where a state update is not.
   */
  const busyRef = useRef(false);

  /**
   * Apply a hand-off from the residential builder — ONLY into blank fields.
   *
   * A commercial draft in progress must survive somebody wandering in from the
   * other builder: overwriting "Sunset Cove Condominium Association" with a
   * half-typed name because a switch happened would lose real work, and the
   * operator would have no way to know what it used to say. Filling only the
   * gaps means the worst case is that nothing happens.
   */
  useEffect(() => {
    if (!handoff) return;
    setData((prev) => ({
      ...prev,
      property: {
        ...prev.property,
        name: prev.property.name.trim() || handoff.name,
        address: prev.property.address.trim() || handoff.address,
        email: prev.property.email.trim() || handoff.email,
        phone: prev.property.phone.trim() || handoff.phone,
      },
    }));
    onHandoffApplied();
  }, [handoff, onHandoffApplied, setData]);

  const classification = classificationFor(data.property.classification);
  const dailyLogDue = requiresDailyLog(data.property.classification);
  const tier = tierFor(data.property.classification);

  /**
   * The address in four boxes (Dec 17 2026): one box let AutoFill put the ZIP
   * in Units and split the address across lines. Each edit also rewrites the
   * one-line `address` the server, PoolLogic and the residential hand-off
   * read. A draft from before the boxes shows its one line split into them.
   */
  const addr: AddressParts = (() => {
    const parts = addressPartsOf(data.property);
    return { ...parts, state: parts.state || (data.property.state ?? '').trim().toUpperCase() };
  })();
  const setAddressPart = (key: keyof AddressParts, value: string) =>
    setData((prev) => {
      const fromPrev = addressPartsOf(prev.property);
      const parts = { ...fromPrev, state: fromPrev.state || (prev.property.state ?? ''), [key]: value };
      return { ...prev, property: { ...prev.property, ...parts, address: composeAddress(parts) } };
    });
  // A ZIP in the wrong box, or a unit count that contradicts the class: shown
  // under the field, and the bid won't build or link until it is fixed.
  const unitsIssue = unitsProblem(data.property.classification, data.property.unitCount);
  const titleIssue = looksLikeZip(data.property.contactTitle)
    ? 'Their title looks like a ZIP code. The ZIP goes in the address.'
    : '';
  const fieldIssue = unitsIssue || titleIssue;
  // A "fix it above" refusal follows the fields: it names whatever is still
  // wrong, and goes once nothing is.
  useEffect(() => {
    const tail = 'Fix it above before the bid goes out.';
    setBuildError((e) => (e.endsWith(tail) ? (fieldIssue ? `${fieldIssue} ${tail}` : '') : e));
  }, [fieldIssue]);

  // ---- water bodies ----
  const patchBody = (id: string, patch: Partial<WaterBody>) =>
    setData((prev) => ({
      ...prev,
      bodies: prev.bodies.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));

  const addBody = () =>
    setData((prev) => ({ ...prev, bodies: [...prev.bodies, newWaterBody()] }));

  const removeBody = (id: string) =>
    setData((prev) => ({
      ...prev,
      // Never drop to zero: a property with no water on it is not a bid, and an
      // empty state here would just be a button that says "add one back".
      bodies: prev.bodies.length > 1 ? prev.bodies.filter((b) => b.id !== id) : prev.bodies,
    }));

  // ---- exclusions ----
  // Seeded from the preset on first use rather than stored in emptyCommercial,
  // so a draft saved before the preset changed still shows the list it was
  // written against instead of silently gaining new lines.
  // The default list, or the one edited on this bid, less what this tier never shows.
  const exclusions = exclusionsFor(data.bid.exclusions, tier);
  const setExclusions = (next: string[]) => update('bid', 'exclusions', next);

  // ---- totals ----
  // The same arithmetic as the PDF and the bid page (commercialBid.ts).
  const totals = useMemo(() => bidTotals(data.bodies), [data.bodies]);

  const anyPriced = totals.twice + totals.thrice + totals.fivex > 0;

  const doClear = () => {
    clearDraft();
    setConfirmClear(false);
    // A new bid gets a new number, row and link. Without this, the next
    // property would be quoted under the last one's proposal number.
    bidRef.current = EMPTY_BID_REF;
    try {
      window.localStorage.removeItem(BID_REF_KEY);
    } catch {
      /* nothing stored */
    }
    setSaved(false);
    setBidLink('');
  };

  /**
   * This bid's number and date, reserved on first use and then held, so every
   * download and the link print the same ones. The number is only tried
   * again while nothing has been saved: once a row exists (even one saved
   * without a number, if the reservation failed), its number is the bid's.
   */
  const reserve = async (): Promise<{ proposalNumber: number | null; dateLabel: string }> => {
    if (bidRef.current.number == null && !bidRef.current.token) writeRef({ number: await reserveProposalNumber() });
    if (!bidRef.current.dateLabel) writeRef({ dateLabel: commercialDateLabel() });
    return { proposalNumber: bidRef.current.number, dateLabel: bidRef.current.dateLabel ?? commercialDateLabel() };
  };

  /** Save (or re-save) this bid's row, and keep its token (and link, once made). */
  const save = async (proposalNumber: number | null, dateLabel: string) => {
    const result = await saveCommercialBid({
      ...data,
      token: bidRef.current.token,
      proposalNumber,
      business: profile.business,
      dateLabel,
    });
    if (!result) return null;
    if ('alreadyAccepted' in result) {
      const on = result.alreadyAccepted
        ? ` on ${new Date(result.alreadyAccepted).toLocaleDateString('en-US', { dateStyle: 'long' })}`
        : '';
      setBuildError(
        `This bid was signed online${on}, so it stays exactly as signed: changes here are not saved and its link still shows the signed bid. Press Clear to start a new bid.`,
      );
      return null;
    }
    writeRef({ token: result.token, ...(bidRef.current.url && result.url ? { url: result.url } : {}) });
    setSaved(true);
    // Re-saving keeps the same link, now showing the corrected bid.
    if (bidRef.current.url) setBidLink(bidRef.current.url);
    return result;
  };

  /**
   * The view-only link a manager can forward to the board: the bid on any
   * screen, and the full PDF to print and sign. It saves the bid exactly as a
   * download does (same row, same number), then copies the link.
   */
  const createLink = async () => {
    if (busyRef.current) return;
    if (!data.property.name.trim()) {
      setBuildError('Add the property name first: it is what the link and the bid are filed under.');
      return;
    }
    if (fieldIssue) {
      setBuildError(`${fieldIssue} Fix it above before the bid goes out.`);
      return;
    }
    busyRef.current = true;
    setLinking(true);
    setBuildError('');
    try {
      const { proposalNumber, dateLabel } = await reserve();
      const result = await save(proposalNumber, dateLabel);
      if (!result?.url) {
        // save() has already explained a signed bid.
        setBuildError((e) => (e.startsWith('This bid was signed') ? e : 'Could not create the link. Check your connection and try again.'));
        return;
      }
      writeRef({ url: result.url });
      setBidLink(result.url);
      // No prompt if the clipboard refuses: the link is on screen with its own Copy.
      if (await copyText(result.url, { prompt: false })) {
        setLinkCopied(true);
        window.setTimeout(() => setLinkCopied(false), 2000);
      }
    } finally {
      busyRef.current = false;
      setLinking(false);
    }
  };

  const copyLink = async () => {
    if (await copyText(bidLink)) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  /**
   * Build the PDF and hand it to the browser.
   *
   * DOWNLOAD RATHER THAN SEND. A bid often goes into a board packet and comes
   * back countersigned, so the document ends in a signature block and is a file
   * you attach yourself. Since Dec 17 2026 the bid's link can also be signed
   * online (functions/api/bid/accept.ts); this is the paper route beside it.
   *
   * It still reserves a proposal number, so a commercial bid is numbered in the
   * same sequence as everything else and the number on the page matches the one
   * you will refer to on the phone.
   */
  const downloadPdf = async () => {
    if (busyRef.current) return;
    if (fieldIssue) {
      setBuildError(`${fieldIssue} Fix it above before the bid goes out.`);
      return;
    }
    busyRef.current = true;
    setBuilding(true);
    setBuildError('');
    try {
      const { proposalNumber, dateLabel } = await reserve();
      const blob = await renderCommercialPdf({
        data,
        business: profile.business,
        dateLabel,
        proposalNumber,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = commercialFilename(data.property.name, proposalNumber);
      document.body.appendChild(a);
      a.click();
      a.remove();
      /**
       * Recorded AFTER the file is in the operator's hands, and never allowed
       * to fail the download. The PDF is the deliverable; the row is so you can
       * answer "what did we quote this property, and when" in three months.
       * A storage outage should cost you the record, not the bid.
       */
      await save(proposalNumber, dateLabel);
      // Revoked on the next tick, not immediately: Safari has not finished
      // reading the blob when click() returns and lands on an empty file.
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setBuildError('Could not build the PDF. Check the fields and try again.');
      console.error('commercial pdf failed', err);
    } finally {
      busyRef.current = false;
      setBuilding(false);
    }
  };

  return (
    <div className="py-6 md:py-10">
      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,22,40,0.45)] px-6"
          role="dialog"
          aria-modal="true"
          aria-label="Clear this bid"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#e3e8ef] bg-[#f6f8fa] p-6">
            <h2 className="font-display text-lg font-bold text-[#0a1628]">Clear this bid?</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3d4a5c]">
              Every field, every body of water and all the pricing goes. There&apos;s no undo — and
              a commercial bid is usually half an hour of survey notes.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={doClear}
                className="rounded-[10px] bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500"
              >
                Yes, clear it
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="rounded-[10px] border border-[#e3e8ef] px-4 py-2 text-sm font-semibold text-[#3d4a5c] hover:bg-[#f6f8fa]"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={ADMIN_COLUMN}>
        {/* Title row: Home and Lock are in the shared header. */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0a1628]">Commercial Bid</h1>
            <p className="text-sm text-[#5b6676]">Draft saves automatically as you type.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#e3e8ef] px-3 py-2 text-sm text-[#3d4a5c] hover:bg-[#f6f8fa]"
            >
              <Trash2 className="h-4 w-4" /> Clear
            </button>
          </div>
        </div>

        <div className="space-y-8">
          {/* ---------------- Property ---------------- */}
          <Section title="Property">
            {/* The way back, for the same reason the way in exists. */}
            <button
              onClick={onResidential}
              className="group -mt-1 flex w-full items-start gap-3 rounded-[12px] border border-[#e3e8ef] bg-white px-4 py-3 text-left transition-[border-color,box-shadow,background-color] hover:shadow-[0_4px_14px_rgba(10,22,40,0.06)] hover:border-[#1669AE] hover:bg-[#f6f8fa]"
            >
              <Home className="mt-0.5 h-5 w-5 shrink-0 text-[#5b6676] group-hover:text-[#1669AE]" />
              <span className="flex-1">
                <span className="block text-sm font-semibold text-[#0a1628]">
                  A single home, not a property?
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[#5b6676]">
                  Use the Service Proposal instead — one pool, one rate, and a link the customer
                  signs. This bid stays saved here.
                </span>
              </span>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[#8a95a3] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1669AE]" />
            </button>

            <FieldShell id="cp-name" label="Association / company name">
              <input
                id="cp-name"
                className={fieldClass}
                placeholder=" "
                autoComplete="off"
                autoCapitalize="words"
                value={data.property.name}
                onChange={(e) => update('property', 'name', e.target.value)}
              />
            </FieldShell>
            <FieldShell id="cp-street" label="Street address">
              <input
                id="cp-street"
                className={fieldClass}
                placeholder=" "
                autoComplete="section-property address-line1"
                autoCapitalize="words"
                value={addr.street}
                onChange={(e) => setAddressPart('street', e.target.value)}
                onBlur={(e) => setAddressPart('street', toTitleCase(e.target.value))}
              />
            </FieldShell>
            <div className="grid grid-cols-[1fr_1fr] gap-5 sm:grid-cols-[1fr_88px_120px]">
              <div className="col-span-2 sm:col-span-1">
                <FieldShell id="cp-city" label="City">
                  <input
                    id="cp-city"
                    className={fieldClass}
                    placeholder=" "
                    autoComplete="section-property address-level2"
                    autoCapitalize="words"
                    value={addr.city}
                    onChange={(e) => setAddressPart('city', e.target.value)}
                    onBlur={(e) => setAddressPart('city', toTitleCase(e.target.value))}
                  />
                </FieldShell>
              </div>
              <FieldShell id="cp-state" label="State">
                <input
                  id="cp-state"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="section-property address-level1"
                  autoCapitalize="characters"
                  maxLength={2}
                  value={addr.state}
                  onChange={(e) => setAddressPart('state', e.target.value.toUpperCase())}
                />
              </FieldShell>
              <FieldShell id="cp-zip" label="ZIP">
                <input
                  id="cp-zip"
                  className={fieldClass}
                  placeholder=" "
                  inputMode="numeric"
                  autoComplete="section-property postal-code"
                  maxLength={10}
                  value={addr.zip}
                  onChange={(e) => setAddressPart('zip', e.target.value)}
                />
              </FieldShell>
            </div>
            <FieldShell id="cp-mgmt" label="Management company (optional)">
              <input
                id="cp-mgmt"
                className={fieldClass}
                placeholder=" "
                autoComplete="off"
                value={data.property.managementCompany}
                onChange={(e) => update('property', 'managementCompany', e.target.value)}
              />
            </FieldShell>

            {/* The entity signs; the person reads. Kept apart so the covering
                email can greet a human without addressing the association by
                its first word. */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FieldShell id="cp-contact" label="Contact name">
                <input
                  id="cp-contact"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  autoCapitalize="words"
                  value={data.property.contactName}
                  onChange={(e) => update('property', 'contactName', e.target.value)}
                  onBlur={(e) => update('property', 'contactName', toTitleCase(e.target.value))}
                />
              </FieldShell>
              <FieldShell id="cp-title" label="Their title">
                <input
                  id="cp-title"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={data.property.contactTitle}
                  onChange={(e) => update('property', 'contactTitle', e.target.value)}
                />
                {titleIssue && <p className="mt-1.5 text-sm leading-relaxed text-[#b42318]">{titleIssue}</p>}
              </FieldShell>
              <FieldShell id="cp-email" label="Email">
                <input
                  id="cp-email"
                  type="email"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={data.property.email}
                  onChange={(e) => update('property', 'email', e.target.value)}
                />
              </FieldShell>
              <FieldShell id="cp-phone" label="Phone">
                <input
                  id="cp-phone"
                  type="tel"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={data.property.phone}
                  onChange={(e) => update('property', 'phone', e.target.value)}
                  onBlur={(e) => update('property', 'phone', formatUsPhone(e.target.value))}
                />
              </FieldShell>
            </div>
          </Section>

          {/* ---------------- Classification ---------------- */}
          <Section title="What this property is under Florida law">
            <p className="-mt-2 text-sm leading-relaxed text-[#5b6676]">
              This decides what the bid may promise, so it is printed on the proposal. No competing
              bid tells the board this, and getting it wrong is how a document ends up promising
              compliance a three-visit week cannot deliver.
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr,160px]">
              <FieldShell id="cp-class" label="Classification">
                <select
                  id="cp-class"
                  className={selectClass}
                  value={data.property.classification}
                  onChange={(e) => update('property', 'classification', e.target.value)}
                >
                  <option value="">Select…</option>
                  {CLASSIFICATIONS.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </FieldShell>
              <FieldShell id="cp-units" label="Number of units">
                <input
                  id="cp-units"
                  name="unit-count"
                  className={fieldClass}
                  placeholder=" "
                  inputMode="numeric"
                  autoComplete="off"
                  value={data.property.unitCount}
                  onChange={(e) => update('property', 'unitCount', e.target.value)}
                />
              </FieldShell>
            </div>
            {unitsIssue && <p className="text-sm leading-relaxed text-[#b42318]">{unitsIssue}</p>}
            {/* An exempt class tells the board the days between are "up to you";
                on a short-let condo that is a regulated pool, so check first. */}
            {classHint(data.property.classification) && (
              <p className="text-sm leading-relaxed text-[#8a5a00]">{classHint(data.property.classification)}</p>
            )}

            {classification && (
              <div className="rounded-xl border border-[#e3e8ef] bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                  Qualifying test
                </p>
                <p className="mt-1 text-sm text-[#3d4a5c]">{classification.test}</p>
                <p className="mt-3 text-sm font-semibold text-[#0a1628]">{classification.status}</p>
                {classification.filing && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3d4a5c]">{classification.filing}</p>
                )}
                <ul className="mt-2 space-y-1.5">
                  {classification.obligations.map((o) => (
                    <li key={o} className="flex gap-2 text-sm leading-relaxed text-[#5b6676]">
                      <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#c3ccd6]" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-relaxed text-[#5b6676]">
                  {CLASSIFICATION_DISCLAIMER}
                </p>
              </div>
            )}

            {dailyLogDue && (
              <div className="flex items-start gap-3 rounded-xl border border-[#b9d3ea] bg-[#f4f8fc] px-4 py-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#1669AE]" />
                <div className="text-sm leading-relaxed text-[#0a1628]">
                  <strong className="font-semibold">This pool carries the daily testing duty.</strong>{' '}
                  pH and disinfectant must be tested and logged every 24 hours it is open, and the
                  duty sits with the owner. Two, three or five visits a week does not satisfy it —
                  so the bid must say who covers the other days. Price the 7× column to offer daily
                  service as well.
                </div>
              </div>
            )}
          </Section>

          {/* ---------------- Bodies of water ---------------- */}
          <Section title="Bodies of water">
            <p className="-mt-2 text-sm leading-relaxed text-[#5b6676]">
              Each one priced separately, so the board can add or drop the spa without renegotiating
              the whole bid — and so the document proves you surveyed the property.
            </p>

            <div className="space-y-5">
              {data.bodies.map((b, i) => (
                <div key={b.id} className="rounded-xl border border-[#e3e8ef] bg-white p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                      Body {i + 1}
                    </span>
                    {data.bodies.length > 1 && (
                      <button
                        onClick={() => removeBody(b.id)}
                        aria-label={`Remove ${b.label || `body ${i + 1}`}`}
                        className="rounded-[10px] p-1.5 text-[#5b6676] hover:bg-[#f6f8fa] hover:text-[#b83232]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FieldShell id={`b-${b.id}-label`} label="Label">
                      <input
                        id={`b-${b.id}-label`}
                        className={fieldClass}
                        placeholder=" "
                        autoComplete="off"
                        value={b.label}
                        onChange={(e) => patchBody(b.id, { label: e.target.value })}
                      />
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-kind`} label="Type">
                      <select
                        id={`b-${b.id}-kind`}
                        className={selectClass}
                        value={b.kind}
                        onChange={(e) => patchBody(b.id, { kind: e.target.value })}
                      >
                        {BODY_KINDS.map((k) => (
                          <option key={k.value} value={k.value}>
                            {k.label}
                          </option>
                        ))}
                      </select>
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-gal`} label="Gallons">
                      <input
                        id={`b-${b.id}-gal`}
                        className={fieldClass}
                        placeholder=" "
                        inputMode="numeric"
                        autoComplete="off"
                        value={b.gallons}
                        onChange={(e) => patchBody(b.id, { gallons: e.target.value })}
                      />
                    </FieldShell>
                    {/* No permit to record for an exempt pool of 32 units or fewer. */}
                    {tier !== 'EXEMPT_32_OR_FEWER' && (
                      <FieldShell id={`b-${b.id}-permit`} label="DOH permit no.">
                        <input
                          id={`b-${b.id}-permit`}
                          className={fieldClass}
                          placeholder=" "
                          autoComplete="off"
                          value={b.permitNumber}
                          onChange={(e) => patchBody(b.id, { permitNumber: e.target.value })}
                        />
                      </FieldShell>
                    )}
                    <FieldShell id={`b-${b.id}-ftype`} label="Filter type">
                      <select
                        id={`b-${b.id}-ftype`}
                        className={selectClass}
                        value={b.filterType}
                        onChange={(e) => patchBody(b.id, { filterType: e.target.value })}
                      >
                        <option value="">Select…</option>
                        {FILTER_TYPES.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-san`} label="Sanitizer">
                      <select
                        id={`b-${b.id}-san`}
                        className={selectClass}
                        value={b.sanitizer === 'bromine' ? 'bromine' : 'chlorine'}
                        onChange={(e) => patchBody(b.id, { sanitizer: e.target.value })}
                      >
                        <option value="chlorine">Chlorine (incl. salt)</option>
                        <option value="bromine">Bromine</option>
                      </select>
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-indoor`} label="Indoor or outdoor">
                      <select
                        id={`b-${b.id}-indoor`}
                        className={selectClass}
                        value={b.indoor === true ? 'indoor' : 'outdoor'}
                        onChange={(e) => patchBody(b.id, { indoor: e.target.value === 'indoor' })}
                      >
                        <option value="outdoor">Outdoor</option>
                        <option value="indoor">Indoor</option>
                      </select>
                    </FieldShell>
                    <FieldShell
                      id={`b-${b.id}-gpm`}
                      label={tier === 'EXEMPT_32_OR_FEWER' ? 'Design flow rate (GPM)' : 'Permitted flow (GPM)'}
                    >
                      <input
                        id={`b-${b.id}-gpm`}
                        className={fieldClass}
                        placeholder=" "
                        inputMode="numeric"
                        autoComplete="off"
                        value={b.permittedGpm}
                        onChange={(e) => patchBody(b.id, { permittedGpm: e.target.value })}
                      />
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-filter`} label="Filter make & model">
                      <input
                        id={`b-${b.id}-filter`}
                        className={fieldClass}
                        placeholder=" "
                        autoComplete="off"
                        value={b.filter}
                        onChange={(e) => patchBody(b.id, { filter: e.target.value })}
                      />
                    </FieldShell>
                    <FieldShell id={`b-${b.id}-feeders`} label="Feeder make & model">
                      <input
                        id={`b-${b.id}-feeders`}
                        className={fieldClass}
                        placeholder=" "
                        autoComplete="off"
                        value={b.feeders}
                        onChange={(e) => patchBody(b.id, { feeders: e.target.value })}
                      />
                    </FieldShell>
                  </div>

                  {/* What feeds this body. The bid's chemical-feed scope lines
                      are written from these ticks, so it only names equipment
                      the pad actually has (see commercialScope.ts). */}
                  <fieldset className="mt-4">
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                      Chemical feed on the pad
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {FEED_OPTIONS.map((o) => {
                        const on = feedOf(b).includes(o.key);
                        return (
                          <button
                            key={o.key}
                            type="button"
                            aria-pressed={on}
                            onClick={() => patchBody(b.id, { feed: toggleFeed(feedOf(b), o.key) })}
                            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                              on
                                ? 'border-brand-blue bg-[#edf5fc] font-semibold text-[#0a1628]'
                                : 'border-[#e3e8ef] bg-white text-[#3d4a5c] hover:border-[#cfd7e0]'
                            }`}
                          >
                            {on && <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-blue" strokeWidth={3} />}
                            {o.label}
                          </button>
                        );
                      })}
                    </div>
                    {feedOf(b).length === 0 && (
                      <p className="mt-2 text-xs leading-relaxed text-[#5b6676]">
                        Nothing ticked: the bid prints a general line about chemical feed equipment.
                      </p>
                    )}
                    {/* 64E-9.008(10)(e), legal check Dec 17 2026. */}
                    {tier === 'REGULATED' && feedOf(b).includes('hand') && (
                      <p className="mt-2 text-xs leading-relaxed text-[#b42318]">
                        A public pool or spa must have automatic chemical feeders. The bid will say the health
                        department can close it until they are installed.
                      </p>
                    )}
                    {tier === 'REGULATED' &&
                      feedOf(b).includes('tablet') &&
                      b.kind !== 'pool' &&
                      (b.sanitizer ?? 'chlorine') !== 'bromine' && (
                        <p className="mt-2 text-xs leading-relaxed text-[#b42318]">
                          Chlorine tablets aren&apos;t allowed on a public spa, wading pool or water feature.
                          Check the pad before this bid goes out: the bid promises to keep the tablets topped up.
                        </p>
                      )}
                  </fieldset>

                  <div className="mt-4">
                    <FieldShell id={`b-${b.id}-notes`} label="Notes from the survey" multiline>
                      <textarea
                        id={`b-${b.id}-notes`}
                        rows={2}
                        className={textareaClass}
                        placeholder=" "
                        value={b.notes}
                        onChange={(e) => patchBody(b.id, { notes: e.target.value })}
                      />
                    </FieldShell>
                  </div>

                  {/* Pricing sits with the body it prices, not in a separate
                      grid further down — the operator is deciding this while
                      looking at the equipment they just described. */}
                  <div className="mt-5 border-t border-[#e3e8ef] pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5b6676]">
                      Monthly rate for this body
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {FREQUENCIES.map((f) => (
                        <label key={f.field} className="block">
                          <span className="mb-1 block text-xs text-[#5b6676]">{f.label}</span>
                          <input
                            className={priceInput}
                            inputMode="decimal"
                            placeholder="—"
                            autoComplete="off"
                            value={b[f.field]}
                            onChange={(e) => patchBody(b.id, { [f.field]: e.target.value })}
                          />
                        </label>
                      ))}
                      <label className="block">
                        <span className="mb-1 block text-xs text-[#3d4a5c]">7× / week</span>
                        <input
                          className={priceInput}
                          inputMode="decimal"
                          placeholder="—"
                          autoComplete="off"
                          value={b.price7x}
                          onChange={(e) => patchBody(b.id, { price7x: e.target.value })}
                        />
                      </label>
                    </div>
                    <p className="mt-2 text-xs text-[#5b6676]">
                      The 7× column is the daily-service comparison. It prints beside the shared-log
                      option so the board can see what daily actually costs.
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={addBody}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#e3e8ef] px-4 py-2.5 text-sm font-semibold text-[#0a1628] hover:bg-[#f6f8fa]"
            >
              <Plus className="h-4 w-4" /> Add another body of water
            </button>

            {anyPriced && (
              <div className="rounded-xl border border-[#b9d3ea] bg-[#edf5fc] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1669AE]">
                  Property total, per month
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Total label="2× / week" value={money(totals.twice)} />
                  <Total label="3× / week" value={money(totals.thrice)} />
                  <Total label="5× / week" value={money(totals.fivex)} />
                  <Total label="7× / week" value={money(totals.daily)} muted />
                </div>
                {BID_OPTIONS.filter((o) => totals[o.total] > 0)
                  .map((o) => notCoveredLine(data.bodies, o))
                  .filter(Boolean)
                  .map((line) => (
                    <p key={line} className="mt-2 text-sm leading-relaxed text-[#8a5a00]">
                      {line} The bid says so. Price it there if it should be covered.
                    </p>
                  ))}
              </div>
            )}
          </Section>

          {/* ---------------- Daily log model ---------------- */}
          <Section title="Who covers the days we're not there">
            <p className="-mt-2 text-sm leading-relaxed text-[#5b6676]">
              The shared log prints when you price 2×, 3× or 5×; daily service prints only when you
              price the 7× column. When both print, pick the one you&apos;re recommending: the other
              stays visible with its price, so the choice sits with the board and is on the record.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {logModelsFor(tier).map((m) => {
                const picked = data.bid.logModel === m.key;
                return (
                  <button
                    key={m.key}
                    onClick={() => update('bid', 'logModel', m.key)}
                    aria-pressed={picked}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      picked
                        ? 'border-brand-blue bg-[#edf5fc]'
                        : 'border-[#e3e8ef] bg-white hover:border-[#cfd7e0]'
                    }`}
                  >
                    <h3 className="font-display text-sm font-bold text-[#0a1628]">{m.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5b6676]">{m.summary}</p>
                    <dl className="mt-3 space-y-1.5">
                      {m.split.map((s) => (
                        <div key={s.who} className="text-xs leading-relaxed">
                          <dt className="inline font-semibold text-[#3d4a5c]">{s.who}: </dt>
                          <dd className="inline text-[#5b6676]">{s.does}</dd>
                        </div>
                      ))}
                    </dl>
                  </button>
                );
              })}
            </div>
            {anyPriced && data.bid.logModel === 'daily' && !(totals.daily > 0) && (
              <p className="text-sm leading-relaxed text-[#8a5a00]">
                Daily service isn&apos;t priced, so the bid won&apos;t offer it. Add a 7× price above, or
                recommend the shared log.
              </p>
            )}
          </Section>

          {/* ---------------- Scope ---------------- */}
          <Section title="Scope of work">
            <p className="-mt-2 text-sm leading-relaxed text-[#5b6676]">
              Standard on every commercial bid and printed in full, the pad section first, because
              that is where these pools actually fail. The chemical-feed lines follow what you ticked
              under each body of water. Add anything specific to this property below.
            </p>
            <div className="space-y-3">
              {scopeFor(data.bodies, tier, data.bid).map((g) => (
                <details key={g.title} className="rounded-xl border border-[#e3e8ef] bg-white p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-[#0a1628]">
                    {g.title}{' '}
                    <span className="font-normal text-[#5b6676]">({g.items.length} items)</span>
                  </summary>
                  <p className="mt-2 text-xs leading-relaxed text-[#5b6676]">{g.rationale}</p>
                  <ul className="mt-3 space-y-2">
                    {g.items.map((it) => (
                      <li key={it} className="flex gap-2 text-sm leading-relaxed text-[#5b6676]">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#c3ccd6]" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
            <FieldShell id="cb-scopenotes" label="Additional scope for this property" multiline>
              <textarea
                id="cb-scopenotes"
                rows={3}
                className={textareaClass}
                placeholder=" "
                value={data.bid.scopeNotes}
                onChange={(e) => update('bid', 'scopeNotes', e.target.value)}
              />
            </FieldShell>
          </Section>

          {/* ---------------- Exclusions ---------------- */}
          <Section title="Exclusions">
            <p className="-mt-2 text-sm leading-relaxed text-[#5b6676]">
              Its own headed section on the proposal, not a footnote. Boards are coached to reject
              vague scope, so the bid that says plainly what it does <em>not</em> cover reads as the
              honest one — this is the page that wins on comparison.
            </p>
            <ul className="space-y-2">
              {exclusions.map((x, i) => (
                <li key={`${i}-${x.slice(0, 24)}`} className="flex items-start gap-2">
                  <input
                    aria-label={`Exclusion ${i + 1}`}
                    className={`${fieldClass} h-auto min-h-[44px] py-2.5`}
                    value={x}
                    onChange={(e) => {
                      const next = [...exclusions];
                      next[i] = e.target.value;
                      setExclusions(next);
                    }}
                  />
                  <button
                    onClick={() => setExclusions(exclusions.filter((_, j) => j !== i))}
                    aria-label={`Remove exclusion ${i + 1}`}
                    className="mt-1.5 rounded-[10px] p-2 text-[#5b6676] hover:bg-[#f6f8fa] hover:text-[#b83232]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              onClick={() => setExclusions([...exclusions, ''])}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#e3e8ef] px-4 py-2.5 text-sm font-semibold text-[#0a1628] hover:bg-[#f6f8fa]"
            >
              <Plus className="h-4 w-4" /> Add an exclusion
            </button>
          </Section>

          {/* ---------------- Terms ---------------- */}
          <Section title="Contract terms">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TermField
                id="ct-repair"
                label="Pre-authorised repair threshold ($)"
                hint="Repairs at or under this are done and reported; above it, quoted first."
                value={data.bid.repairThreshold}
                fallback={TERM_DEFAULTS.repairThreshold}
                onChange={(v) => update('bid', 'repairThreshold', v)}
              />
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#e3e8ef] bg-white px-4 py-3 sm:col-span-2">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 shrink-0 accent-[#1669AE]"
                  checked={data.bid.smallRepairsIncluded === true}
                  onChange={(e) => setData((prev) => ({ ...prev, bid: { ...prev.bid, smallRepairsIncluded: e.target.checked } }))}
                />
                <span className="text-sm leading-relaxed text-[#3d4a5c]">
                  <span className="font-semibold text-[#0a1628]">Small repairs included in the monthly rate</span>
                  <span className="block text-[#5b6676]">
                    Off: repairs under the threshold are added to that month&apos;s invoice, and the bid says so.
                  </span>
                </span>
              </label>
              <TermField
                id="ct-afterhours"
                label="After-hours multiplier (×)"
                hint="Applied to the standard visit rate for callouts you request."
                value={data.bid.afterHoursMultiplier}
                fallback={TERM_DEFAULTS.afterHoursMultiplier}
                onChange={(v) => update('bid', 'afterHoursMultiplier', v)}
              />
              <TermField
                id="ct-notice"
                label="Notice to cancel (days)"
                value={data.bid.noticeDays}
                fallback={TERM_DEFAULTS.noticeDays}
                onChange={(v) => update('bid', 'noticeDays', v)}
              />
              <TermField
                id="ct-escalator"
                label="Annual escalator cap (%)"
                hint="Silence here means absorbing three years of cost."
                value={data.bid.escalatorPct}
                fallback={TERM_DEFAULTS.escalatorPct}
                onChange={(v) => update('bid', 'escalatorPct', v)}
              />
              <TermField
                id="ct-chem"
                label="Chemical adjustment band (%)"
                hint="Chemicals are included; this is the move that lets you revisit."
                value={data.bid.chemicalBandPct}
                fallback={TERM_DEFAULTS.chemicalBandPct}
                onChange={(v) => update('bid', 'chemicalBandPct', v)}
              />
              <TermField
                id="ct-deepcleans"
                label="Deep cleans a year, per filter"
                hint="Backwashing and rinses are always included; this caps full teardowns."
                value={data.bid.deepCleansPerYear ?? ''}
                fallback={TERM_DEFAULTS.deepCleansPerYear}
                onChange={(v) => update('bid', 'deepCleansPerYear', v)}
              />
              <TermField
                id="ct-extraclean"
                label="Each extra deep clean ($)"
                hint="Blank: the bid says extras are quoted before the work is done."
                value={data.bid.extraDeepCleanPrice ?? ''}
                fallback="Quoted"
                onChange={(v) => update('bid', 'extraDeepCleanPrice', v)}
              />
              <TermField
                id="ct-payment"
                label="Payment terms"
                value={data.bid.paymentTerms}
                fallback={TERM_DEFAULTS.paymentTerms}
                onChange={(v) => update('bid', 'paymentTerms', v)}
              />
              <TermField
                id="ct-valid"
                label="Bid valid for (days)"
                value={data.bid.bidValidDays}
                fallback={TERM_DEFAULTS.bidValidDays}
                onChange={(v) => update('bid', 'bidValidDays', v)}
              />
            </div>
            <p className="text-xs leading-relaxed text-[#5b6676]">
              Leave any of these blank to use the value shown in grey.
            </p>
          </Section>

          {/* ---------------- Covering email ---------------- */}
          <Section title="Covering email">
            <FieldShell id="cb-emailnote" label="Personal note — email only, not on the PDF" multiline>
              <textarea
                id="cb-emailnote"
                rows={4}
                className={textareaClass}
                placeholder=" "
                value={data.bid.emailNote}
                onChange={(e) => update('bid', 'emailNote', e.target.value)}
              />
            </FieldShell>
            <p className="-mt-2 text-xs leading-relaxed text-[#5b6676]">
              Written to be forwarded. A commercial covering note lands in front of a board, not one
              person, so keep it to what happens next.
            </p>
          </Section>

          {/* ---------------- Our own details ---------------- */}
          <Section title="Your licensing & certification">
            <div className="-mt-2 flex items-start gap-3 rounded-xl border border-[#e3e8ef] bg-white px-4 py-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1669AE]" />
              <p className="text-sm leading-relaxed text-[#5b6676]">
                Filled in once and kept: <strong className="text-[#3d4a5c]">Clear</strong> never
                touches this. Anything left blank is left off the document, and the section
                disappears when both are blank.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FieldShell id="bp-lic" label="Florida licence number">
                <input
                  id="bp-lic"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={profile.business.licenseNumber}
                  onChange={(e) => updateProfile('business', 'licenseNumber', e.target.value)}
                />
              </FieldShell>
              <FieldShell id="bp-cert" label="Service technician certification no.">
                <input
                  id="bp-cert"
                  className={fieldClass}
                  placeholder=" "
                  autoComplete="off"
                  value={profile.business.certificationNumber}
                  onChange={(e) => updateProfile('business', 'certificationNumber', e.target.value)}
                />
              </FieldShell>
            </div>
          </Section>

          {/* ---------------- Build ---------------- */}
          <div className="pb-4">
            {buildError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-3 rounded-xl border border-[#f0c8c8] bg-[#fdf1f0] px-4 py-3 text-sm text-[#d64545]"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#d64545]" />
                <span>{buildError}</span>
              </div>
            )}
            <button
              onClick={downloadPdf}
              disabled={building || linking}
              className="btn-primary flex w-full gap-3 py-4 text-lg disabled:cursor-not-allowed"
            >
              {building ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" /> Building the proposal…
                </>
              ) : (
                <>
                  <Download className="h-5 w-5" /> Download the proposal
                </>
              )}
            </button>
            {/* The bid's link: for a manager to forward to the board instead
                of an attachment. It shows the bid, can be accepted and signed
                on the page (since Dec 17 2026), and offers the full PDF to
                print and sign on paper. */}
            <button
              type="button"
              onClick={createLink}
              disabled={linking || building}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#cfd7e0] bg-white px-4 py-3 text-base font-semibold text-[#0a1628] transition-colors hover:border-brand-blue hover:bg-[#f6f9fc] disabled:cursor-wait disabled:opacity-70"
            >
              {linking ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <Link2 className="h-5 w-5 text-brand-blue" />
              )}
              {bidLink ? 'Update the link' : 'Create a link to share'}
            </button>
            {bidLink && (
              <div className="mt-3 rounded-[12px] border border-[#d4e6f4] bg-[#f1f7fc] p-3">
                <label htmlFor="cp-bid-link" className="text-xs font-semibold text-[#3d4a5c]">
                  Link to the bid{linkCopied ? ' (copied)' : ''}
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="cp-bid-link"
                    readOnly
                    value={bidLink}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-w-0 flex-1 rounded-[10px] border border-[#cfd7e0] bg-white px-3 text-sm text-[#0a1628]"
                  />
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#cfd7e0] bg-white px-3 text-sm font-semibold text-[#0a1628] hover:border-brand-blue"
                  >
                    {linkCopied ? <Check className="h-4 w-4 text-brand-blue" /> : <Copy className="h-4 w-4" />}
                    {linkCopied ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={bidLink}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#cfd7e0] bg-white px-3 text-sm font-semibold text-[#0a1628] hover:border-brand-blue"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open
                  </a>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5b6676]">
                  The manager can forward this to the board. They pick a frequency and sign right on the page, or
                  download the full PDF to print and sign. Saving again (a download or Update the link) changes what
                  it shows, and the link stays the same, until it is signed: a signed bid never changes.
                </p>
              </div>
            )}
            <p className="mt-2 text-center text-xs leading-relaxed text-[#5b6676]">
              {saved
                ? 'Saved to Sent Quotes. Downloading again updates that record rather than adding another.'
                : 'Share a link the property can read and sign online (it picks a frequency and signs, like a residential quote), or attach the PDF for them to sign on paper.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Total = ({ label, value, muted }: { label: string; value: string; muted?: boolean }) => (
  <div>
    <div className={`text-xs ${muted ? 'text-[#5b6676]' : 'text-[#5b6676]'}`}>{label}</div>
    <div
      className={`font-display text-lg font-bold tabular-nums ${
        muted ? 'text-[#5b6676]' : 'text-[#0a1628]'
      }`}
    >
      {value}
    </div>
  </div>
);

/** A terms field whose default is its placeholder, so an untouched field keeps
 *  tracking the preset rather than freezing today's value into the draft. */
const TermField = ({
  id,
  label,
  hint,
  value,
  fallback,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  fallback: string;
  onChange: (v: string) => void;
}) => (
  <div>
    <FieldShell id={id} label={label}>
      <input
        id={id}
        className={fieldClass}
        placeholder={fallback}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldShell>
    {hint && <p className="mt-1.5 text-xs leading-relaxed text-[#5b6676]">{hint}</p>}
  </div>
);
