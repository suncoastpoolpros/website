/**
 * Pre-written scope-of-work blocks for the proposal builder. The admin picks one
 * from a dropdown to drop a detailed, professional description into the scope
 * field, then edits as needed. Add/adjust wording here — it's the single source
 * for the dropdown.
 *
 * Templates BUILD from the pool rather than being fixed text. A static list
 * promised a salt-cell check on chlorine pools and "backwashing" on cartridge
 * filters, which aren't backwashed at all — you pull and rinse the elements.
 * Wrong detail in a scope of work is worse than no detail: it tells the
 * customer the quote wasn't written for their pool.
 *
 * The same rule applies to FREQUENCY, not just to equipment — see filterLine.
 * A recurring template lists what happens on a visit, so anything in it is a
 * promise about every visit.
 */
import { isSaltwater } from './sanitization';

export type ScopeContext = {
  /** pool.sanitization — Saltwater | Chlorine | Bromine | Unknown */
  sanitization: string;
  /** pool.filterType — Cartridge | DE | Sand | Other */
  filterType: string;
};

import type { JobKind } from './jobKinds';
import type { ServiceCadence } from './serviceCadence';

export type ScopeTemplate = {
  label: string;
  /**
   * What kind of job this template describes.
   *
   * Picking a template is already the operator saying what this is, so the
   * document's trust block follows from it rather than from remembering a
   * separate toggle — which is how every one-time quote ended up carrying the
   * weekly-service promises. See jobKinds.ts.
   */
  kind: JobKind;
  /**
   * How often we come, on the two templates that say so in their prose.
   *
   * Same argument as `kind`, applied to the other thing a template already
   * decides: inserting "Bi-Weekly Pool Cleaning" is the operator stating the
   * cadence, and the pricing card should not need them to state it twice. The
   * alternative — reading the cadence back out of the scope text — is a regex
   * against prose the operator is free to rewrite.
   *
   * Absent on the one-time templates: a green-to-clean has no cadence, and
   * giving it one would put "Weekly service" under a single-job price.
   */
  cadence?: ServiceCadence;
  /**
   * The template's Name: the heading above the scope on the quote page and
   * in the PDF ("Weekly pool cleaning service"). Inserting the template puts
   * it in the quote's own Name field, where it can be edited.
   */
  name: string;
  /** The line under the quote page's title. Also seeded into the quote. */
  serviceLine: string;
  /**
   * The intro line this template used to open its text with, before the Name
   * took over that job. A stored quote that starts with it is known to be
   * this template, so it gets this Name and service line, and the old line
   * is not printed twice.
   */
  legacyIntro: string;
  build: (ctx: ScopeContext) => string;
};

/**
 * How the filter is actually serviced on this pool.
 *
 * SPLIT INTO WHAT HAPPENS EVERY VISIT AND WHAT HAPPENS WHEN IT IS DUE. Both of
 * these templates describe a recurring visit, so listing "pull and rinse the
 * cartridge elements" as a bullet promised that on every single visit — and
 * that is not the job. The pressure reading is checked every time; the filter
 * is opened when that reading says it needs opening.
 *
 * It was wrong for all four types, not just cartridge: a DE filter is
 * backwashed and recharged every four to eight weeks (the value stack prices it
 * that way), and sand is the same. Promising any of them weekly is a service
 * nobody performs and a customer could reasonably expect to see.
 */
const filterLine = ({ filterType }: ScopeContext, detailed: boolean): string => {
  const service = (() => {
    switch (filterType) {
      case 'Cartridge':
        return 'pull, rinse and inspect the cartridge elements for tears or collapse';
      case 'DE':
        return 'backwash it and recharge with fresh DE';
      case 'Sand':
        return 'backwash it and check the media';
      default:
        return 'open, clean and inspect the filter to suit the system';
    }
  })();
  /**
   * The cartridge trigger is a REAL NUMBER because we have one: 8 to 12 psi
   * over clean is when the elements come out. A customer who knows their own
   * gauge can check it, and a threshold they can check is the difference
   * between a schedule and a claim.
   *
   * NOT applied to DE or sand. No threshold has been given for those, and
   * inventing a plausible one is exactly the error this file exists to prevent.
   */
  const trigger =
    filterType === 'Cartridge'
      ? 'when pressure climbs 8 to 12 psi over that baseline'
      : 'when that reading says it is due';
  const why = detailed ? 'a rising reading is caught before flow drops off, and ' : '';
  return `• Check filter pressure against its clean baseline every visit: ${why}we ${service} ${trigger}.`;
};

/** Only on a salt pool; a chlorine pool has no cell to check. */
const saltLine = ({ sanitization }: ScopeContext): string[] =>
  isSaltwater(sanitization)
    ? ['• Check the salt cell and chlorine generator output, cleaning the cell as needed.']
    : [];

/*
 * Bullets are written "Lead: detail". The quote page sets everything up to the
 * colon in weight and the rest muted, and a bullet with no colon in weight
 * throughout. No em or en dashes: customer text never carries them.
 *
 * No intro line: the template's Name is the heading now, so the text starts
 * at the first bullet.
 */
export const SCOPE_TEMPLATES: ScopeTemplate[] = [
  {
    label: 'Weekly Pool Cleaning',
    name: 'Weekly pool cleaning service',
    serviceLine: 'Weekly full-service pool care, chemicals included.',
    legacyIntro: 'Weekly full-service pool maintenance, performed once per week:',
    kind: 'recurring',
    cadence: 'weekly',
    build: (ctx) =>
      [
        '• Test and balance water chemistry: chlorine, pH, total alkalinity, cyanuric acid and calcium hardness. This keeps the water safe to swim in and correctly balanced, so it is neither acidic enough to etch plaster and corrode metal nor hard enough to leave scale on tile and inside the heater.',
        '• Brush walls, steps and the waterline tile as needed: brushing helps stop algae getting a foothold and keeps the surface finish clean and even.',
        '• Skim the surface and empty the skimmer, pump and cleaner baskets.',
        '• Vacuum the pool floor as needed.',
        filterLine(ctx, true),
        ...saltLine(ctx),
        '• Check the water level and report anything that looks like a leak.',
        '• Inspect the equipment: pump, filter, heater and timer. We report any issues.',
        '• Send a GPS-stamped photo service report after every visit: it shows your chemical readings and any notes from your technician, such as whether the pool was shocked.',
        '',
        'Includes all routine chemicals. Service continues on a recurring weekly schedule with no long-term contract, and you can cancel anytime.',
      ].join('\n'),
  },
  {
    label: 'Bi-Weekly Pool Cleaning',
    name: 'Bi-weekly pool cleaning service',
    serviceLine: 'Every-other-week full-service pool care, chemicals included.',
    legacyIntro: 'Bi-weekly (every other week) full-service pool maintenance:',
    kind: 'recurring',
    cadence: 'biweekly',
    build: (ctx) =>
      [
        '• Test and balance water chemistry: we add the chemicals needed to keep the water safe, clear and correctly balanced between visits.',
        '• Brush walls, steps and the waterline tile as needed: brushing helps stop algae getting a foothold and protects the surface finish.',
        '• Skim the surface and empty the skimmer, pump and cleaner baskets.',
        '• Vacuum the pool floor as needed.',
        filterLine(ctx, false),
        ...saltLine(ctx),
        '• Inspect the equipment and report any issues.',
        '• Send a GPS-stamped photo service report after every visit.',
        '',
        'Includes routine chemicals. Recurring every-other-week schedule, no long-term contract.',
      ].join('\n'),
  },
  {
    label: 'Green Pool Recovery',
    name: 'Green pool recovery',
    serviceLine: 'One-time green-to-clean recovery.',
    legacyIntro: 'One-time green-to-clean pool recovery:',
    kind: 'recovery',
    build: () => `• On-site assessment of water condition, circulation and filtration.
• Test the water and apply an initial shock and sanitizer treatment to kill algae.
• Add specialty chemicals as needed: algaecide, clarifier or flocculant, then rebalance the water chemistry.
• Brush all surfaces and run the system through extended filtration cycles.
• Vacuum settled debris, clean or backwash the filter repeatedly, and remove debris as the water clears.
• Multiple visits over several days may be required, depending on severity.

Goal: return the pool to clear, swimmable, properly balanced water. We recommend starting recurring service afterward to keep it that way.`,
  },
  {
    label: 'One-Time Deep Clean',
    name: 'One-time deep clean',
    serviceLine: 'One-time deep clean.',
    legacyIntro: 'One-time deep clean and chemistry reset:',
    kind: 'recovery',
    build: () => `• Thorough brushing of walls, steps and waterline tile.
• Full surface skim and a complete vacuum of the pool floor.
• Empty and clean the skimmer and pump baskets; clean or backwash the filter.
• Test and fully balance the water chemistry.
• Inspect the equipment and provide a brief report on its overall condition.`,
  },
  {
    label: 'Equipment Repair / Installation',
    name: 'Equipment repair and installation',
    serviceLine: 'Equipment repair and installation.',
    legacyIntro: 'Equipment repair / installation:',
    kind: 'repair',
    build: () => `• Diagnose the reported issue and confirm the recommended repair or replacement.
• Supply and install [equipment, e.g. pump, filter, salt cell, heater, automation].
• Remove and dispose of the old equipment.
• Test the system for correct operation, pressure and flow, and verify there are no leaks.
• Review operation and any settings with you.

Parts and labor as detailed above. Manufacturer warranty applies to new equipment.`,
  },
  {
    label: 'Salt System Service',
    name: 'Salt system service',
    serviceLine: 'Salt system (chlorine generator) service.',
    legacyIntro: 'Salt system (chlorine generator) service:',
    kind: 'repair',
    build: () => `• Inspect the salt cell, control board and flow switch.
• Test the salt level and water chemistry; add salt as needed to reach the target range.
• Clean the salt cell to remove calcium scale and restore output.
• Verify generator output and adjust the settings for the pool's size and demand.
• Report on the cell's condition and expected remaining life.`,
  },
  {
    label: 'Filter Clean / Rebuild',
    name: 'Filter clean and rebuild',
    serviceLine: 'Filter cleaning and rebuild.',
    legacyIntro: 'Filter cleaning / rebuild:',
    kind: 'repair',
    /*
     * Names THIS pool's internals when the filter type is known. The generic
     * "cartridges/grids (or media for sand filters)" covered every filter by
     * covering none: a cartridge customer read about DE grids and sand media
     * on their own quote. Unknown type keeps the generic line: better vague
     * than wrong.
     */
    build: ({ filterType }) => {
      const internals =
        filterType === 'Cartridge'
          ? 'the cartridge elements'
          : filterType === 'DE'
            ? 'the DE grids'
            : filterType === 'Sand'
              ? 'the sand media bed'
              : 'the cartridges, grids or media as fitted';
      return `• Disassemble the filter and inspect the internal components.
• Deep-clean ${internals} to restore flow.
• Replace worn O-rings, gaskets or damaged elements as needed.
• Reassemble, restart the system, and confirm correct pressure and flow.`;
    },
  },
  {
    label: 'Commercial / HOA Service',
    name: 'Commercial pool service',
    serviceLine: 'Commercial and HOA pool maintenance.',
    legacyIntro: 'Commercial / HOA pool service:',
    kind: 'recurring',
    build: () => `• Scheduled maintenance visits at the agreed frequency, performed to Florida public-pool standards.
• Test and balance water chemistry each visit and maintain documented chemical logs.
• Brush, skim and vacuum; empty the baskets and clean or backwash the filter.
• Inspect pumps, filters, heaters and safety equipment; report any deficiencies promptly.
• Coordinate with property management on access, scheduling and any required repairs.`,
  },
];

// ── Reading a stored quote ──────────────────────────────────────────────────

type ScopedProposal = {
  scope?: string;
  scopeTitle?: string;
  serviceLine?: string;
  jobKind?: string;
  cadence?: string;
};

/** The template a stored scope was inserted from, known by its old intro line. */
const legacyTemplate = (scope: string | undefined): ScopeTemplate | undefined => {
  const first = (scope ?? '').trim().split('\n')[0]?.trim() ?? '';
  return first ? SCOPE_TEMPLATES.find((t) => t.legacyIntro === first) : undefined;
};

/**
 * The scope's heading and the text to print under it.
 *
 * The quote's own Name when it has one. A quote stored before the Name field
 * opened its scope with the template's intro line instead: that line becomes
 * the heading (the template's Name when it is a known template, the line
 * itself without its colon otherwise) and is not printed again beneath it.
 * Anything else keeps its text whole under a plain heading.
 */
export const scopeHeading = (p: ScopedProposal): { title: string; body: string } => {
  const scope = (p.scope ?? '').trim();
  const own = (p.scopeTitle ?? '').trim();
  const [first = '', ...rest] = scope.split('\n');
  const opener = first.trim();
  const tpl = legacyTemplate(scope);
  const opensWithTitle = !!tpl || (/:$/.test(opener) && opener.length <= 80 && !/^[•·▪-]/.test(opener));
  if (own) return { title: own, body: opensWithTitle ? rest.join('\n').trim() : scope };
  if (tpl) return { title: tpl.name, body: rest.join('\n').trim() };
  if (opensWithTitle) return { title: opener.replace(/:$/, ''), body: rest.join('\n').trim() };
  return { title: 'Scope of work', body: scope };
};

/**
 * The line under the quote page's title: the quote's own, the known
 * template's, or one for its kind of job.
 */
export const serviceLineOf = (p: ScopedProposal): string => {
  const own = (p.serviceLine ?? '').trim();
  if (own) return own;
  const tpl = legacyTemplate(p.scope);
  if (tpl) return tpl.serviceLine;
  if (p.jobKind === 'recovery') return 'One-time deep clean.';
  if (p.jobKind === 'repair') return 'Equipment repair and installation.';
  if (p.cadence === 'biweekly') return 'Every-other-week full-service pool care, chemicals included.';
  if (p.cadence === 'weekly') return 'Weekly full-service pool care, chemicals included.';
  return 'Full-service pool care, chemicals included.';
};
