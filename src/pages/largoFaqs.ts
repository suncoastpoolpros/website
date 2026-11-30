// FAQ source of truth for the Largo page: the accordion and the FAQPage
// JSON-LD are both built from this list, so they can't drift. `link` turns one
// phrase of the answer into a link on the page; the schema keeps plain text.
export type LargoFaq = { q: string; a: string; link?: { text: string; to: string } };

export const largoFaqs: LargoFaq[] = [
  {
    q: 'What does pool service cost in Largo, and will my bill change?',
    a: "You pay one flat monthly rate with standard weekly chemicals included, and it doesn't change by season. The price depends on your pool, so we quote it after seeing it or from photos. Repairs, parts and green-pool recovery are quoted separately and approved by you before work starts.",
  },
  {
    q: 'Do you cover all of Largo?',
    a: 'Yes. Largo is in the middle of our routes. We cover Largo Central, Harbor Bluffs, East Bay, Highland Lakes, Ridgecrest, and the Walsingham and Belcher corridors, each on a set weekly day. Street not on the list? Call us.',
  },
  {
    q: 'My pool and equipment have some age on them. Is that a problem?',
    a: 'No. We service pools of every age in Largo. A worn bearing, a weeping seal or a filter on its last season usually gives a warning before it quits. We catch it, tell you, and you decide what to do.',
  },
  {
    q: 'Is switching from my current pool service a hassle?',
    a: "No. Tell us you're switching and we schedule your first visit so there's no gap. If the water has drifted, we rebalance it first. Most Largo customers are on our route within a week of the first call.",
  },
  {
    q: 'Do you handle equipment repairs, or just cleaning?',
    a: 'Both. Every weekly visit includes a check of the pump, filter, heater, valves and salt cell. If something is failing, you get an explanation and a quote before we touch it. We recommend replacing only when a repair no longer makes sense.',
    // The question itself is the accordion's button, which can't hold a link,
    // so the link sits on the answer's repair phrase.
    link: { text: 'an explanation and a quote before we touch it', to: '/services/pool-repair/' },
  },
  {
    q: 'Do I get the same tech each week?',
    a: "Routes stay consistent, so you see a familiar, background-checked tech who knows your equipment and your gate. Every visit is written up, so when someone covers the route, they have your pool's history.",
  },
  {
    q: 'What does the Always Blue Guarantee cover?',
    a: "Clear, balanced water all week. If it drifts while we're looking after it, we come back and correct it for free. Two conditions: we have to be the only ones adding chemicals, so please skip store-bought shock between visits, and it covers weekly maintenance, so leaks and equipment failures are excluded.",
  },
  {
    q: 'My pool has gone green. Can you still take it on?',
    a: 'Yes. We quote the recovery up front, bring the water back to clear, and then weekly service keeps it that way at one flat rate. We take over neglected pools across Largo regularly.',
    link: { text: 'quote the recovery up front', to: '/services/green-pool-cleanup/' },
  },
];
