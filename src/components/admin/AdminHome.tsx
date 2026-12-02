/**
 * The /admin landing screen once unlocked: every tool as one row, in two
 * groups. Each builder keeps its own autosaved draft, so switching between
 * them here never disturbs work in progress on another.
 */
import { useEffect, useState } from 'react';
import { ArrowRight, Building2, ClipboardList, FileText, House, ListChecks, Plus } from 'lucide-react';
import type { DocKind } from './docKinds';
import { statusOf, type Statusable } from './quoteFormat';
import { ADMIN_BUTTON_PRIMARY, ADMIN_COLUMN, ADMIN_FOCUS, CONTAINER } from './adminTheme';

type Tool = { kind: DocKind; title: string; blurb: string; Icon: typeof FileText };

const GROUPS: Array<{ id: string; heading: string; tile: 'blue' | 'navy'; tools: Tool[] }> = [
  {
    id: 'create',
    heading: 'Create',
    tile: 'blue',
    tools: [
      {
        kind: 'proposal',
        title: 'Service Proposal',
        blurb: 'Quote a homeowner for weekly service, a cleanup or a repair.',
        Icon: FileText,
      },
      { kind: 'commercial', title: 'Commercial Bid', blurb: 'Quote an HOA, condo or property manager.', Icon: Building2 },
      {
        kind: 'inspection',
        title: 'First Service & Inspection',
        blurb: 'Report on a first visit: water chemistry, work done and what you recommend.',
        Icon: ClipboardList,
      },
    ],
  },
  {
    id: 'track',
    heading: 'Track and find',
    tile: 'navy',
    tools: [
      {
        kind: 'quotes',
        title: 'Sent Quotes',
        blurb: 'See what you’ve sent, who approved and who hasn’t answered.',
        Icon: ListChecks,
      },
      {
        kind: 'leads',
        title: 'New Homeowner Leads',
        blurb: 'Find recently sold homes with a pool near an address you pick.',
        Icon: House,
      },
    ],
  },
];

/**
 * The icon tiles: the one place the admin keeps a shadow at rest. Blue for the
 * tools that make something, navy for the ones that look things up; on row
 * hover (or keyboard focus) the outer shadow deepens, with no lift or scale.
 */
const TILE = {
  blue: 'bg-[linear-gradient(160deg,#2385d2_0%,#1669AE_60%,#115a97_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_1px_2px_rgba(10,22,40,.16),0_3px_8px_rgba(22,105,174,.16)] group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_2px_4px_rgba(10,22,40,.18),0_6px_14px_rgba(22,105,174,.24)] group-focus-visible:shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_2px_4px_rgba(10,22,40,.18),0_6px_14px_rgba(22,105,174,.24)]',
  navy: 'bg-[linear-gradient(160deg,#1c3350_0%,#0f2138_60%,#0a1628_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_1px_2px_rgba(10,22,40,.2),0_3px_8px_rgba(10,22,40,.16)] group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_2px_4px_rgba(10,22,40,.24),0_6px_14px_rgba(10,22,40,.24)] group-focus-visible:shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_2px_4px_rgba(10,22,40,.24),0_6px_14px_rgba(10,22,40,.24)]',
} as const;

/** Hover and keyboard focus look the same: a firmer border and a soft shadow. */
const ROW = `${CONTAINER.default} group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3.5 text-left transition-[border-color,box-shadow] duration-150 hover:border-[#cfd7e0] hover:shadow-[0_4px_14px_rgba(10,22,40,.07)] focus-visible:border-[#cfd7e0] focus-visible:shadow-[0_4px_14px_rgba(10,22,40,.07)] sm:gap-x-[18px] sm:px-5 sm:py-4 ${ADMIN_FOCUS}`;

/**
 * How many sent quotes are still waiting on the customer: the same rule as
 * the Quotes page's Awaiting tab (statusOf), so the two always agree. Zero
 * until it loads, and on any failure, so the tag simply doesn't show.
 */
const useAwaitingCount = (): number => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/admin/quotes', { signal: ctrl.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; quotes?: Statusable[] } | null) => {
        if (data?.ok && Array.isArray(data.quotes)) {
          setCount(data.quotes.filter((q) => statusOf(q) === 'awaiting').length);
        }
      })
      .catch(() => {
        /* no tag: the Quotes page itself reports a failed load */
      });
    return () => ctrl.abort();
  }, []);
  return count;
};

export const AdminHome = ({ onPick }: { onPick: (kind: DocKind) => void }) => {
  const awaiting = useAwaitingCount();

  return (
    <div className={`${ADMIN_COLUMN} pb-10 pt-6 sm:pt-9`}>
      {/* Title and the one shortcut. From 640px the button sits to the right of
          the title and its line; on a phone it runs full width under the title. */}
      <div className="mb-[18px] sm:mb-[22px] sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6">
        <h1 className="text-[26px] font-[650] leading-[1.2] tracking-[-0.025em] text-[#0a1628] sm:text-[28px]">
          Documents and tools
        </h1>
        <p className="mt-1.5 hidden text-[15px] leading-[1.5] text-[#5b6676] sm:block">Pick what you’re working on.</p>
        <button
          type="button"
          onClick={() => onPick('proposal')}
          className={`${ADMIN_BUTTON_PRIMARY} mt-[14px] h-12 w-full text-[16px] sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:h-11 sm:w-auto sm:self-center sm:px-[18px] sm:text-[15px]`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" strokeWidth={2.25} />
          New proposal
        </button>
      </div>

      {GROUPS.map((group, gi) => (
        <section key={group.id} aria-labelledby={`tools-${group.id}`} className={gi > 0 ? 'mt-4 sm:mt-[18px]' : undefined}>
          <h2
            id={`tools-${group.id}`}
            className="mb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#3d4a5c] sm:mb-2.5"
          >
            {group.heading}
          </h2>
          <ul className="space-y-2 sm:space-y-2.5">
            {group.tools.map(({ kind, title, blurb, Icon }) => {
              const tag = kind === 'quotes' && awaiting > 0 ? `${awaiting} awaiting reply` : null;
              return (
                <li key={kind}>
                  <button
                    type="button"
                    onClick={() => onPick(kind)}
                    aria-label={`Open ${title}`}
                    aria-describedby={tag ? `tool-${kind}-tag tool-${kind}-blurb` : `tool-${kind}-blurb`}
                    className={ROW}
                  >
                    <span
                      className={`grid h-[42px] w-[42px] place-items-center rounded-[12px] transition-shadow duration-150 sm:h-[46px] sm:w-[46px] sm:rounded-[13px] ${TILE[group.tile]}`}
                    >
                      <Icon className="h-[22px] w-[22px] text-white" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-[16.5px] font-[650] leading-[1.3] tracking-[-0.015em] text-[#0a1628]">
                          {title}
                        </span>
                        {tag && (
                          <span
                            id={`tool-${kind}-tag`}
                            className="rounded-full border border-[#e0e5eb] bg-white px-[9px] py-0.5 text-[12px] font-semibold leading-[1.4] text-[#5b6676]"
                          >
                            {tag}
                          </span>
                        )}
                      </span>
                      <span id={`tool-${kind}-blurb`} className="mt-0.5 block text-[14px] leading-[1.45] text-[#5b6676]">
                        {blurb}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-[18px] w-[18px] text-[#aab4c0] transition-[color,translate] duration-150 group-hover:text-[#1669AE] group-focus-visible:text-[#1669AE] motion-safe:group-hover:translate-x-[3px] motion-safe:group-focus-visible:translate-x-[3px]"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};
