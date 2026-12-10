import React, { useEffect, useRef, useState } from 'react';
import { Phone, Mail, Printer } from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Footer } from '@/components/Footer';
import {
  PHONE_DISPLAY,
  PHONE_HREF,
  EMAIL,
  EMAIL_HREF,
  BUSINESS_NAME,
  ADDRESS_LINE,
  ADDRESS_CITY_STATE_ZIP,
} from '@/lib/contact';
import { usePageMeta } from '@/lib/usePageMeta';
import { cardBodyType, eyebrowType, sectionPadBottom } from '@/lib/designTokens';

const LAST_UPDATED = '10-27-2026';

// Each block is one clause. `lead` renders a bolded inline label before the text
// (used for the bulleted definition-style items in the original document).
type Block =
  | { type: 'p'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'list'; items: Array<{ lead?: string; text: string }> };

interface Section {
  id: string;
  number: number;
  title: string;
  blocks: Block[];
}

const SECTIONS: Section[] = [
      {
        id: 'authorization',
        number: 1,
        title: 'Service Authorization',
        blocks: [
          {
            type: 'p',
            text: 'By submitting our customer onboarding form, approving an estimate, or otherwise providing written or electronic acceptance of service, you authorize SUNCOAST POOL PROS LLC ("Company," "we," or "us") to provide professional swimming pool maintenance at the service address provided.',
          },
          {
            type: 'p',
            text: 'Electronic submission of our onboarding form constitutes electronic acceptance of this Service Agreement.',
          },
          { type: 'subheading', text: 'Who this Agreement applies to:' },
          {
            type: 'list',
            items: [
              {
                lead: 'Direct Enrollment:',
                text: 'This Agreement applies to customers who enroll directly with Suncoast Pool Pros — by submitting our onboarding form, approving an estimate, or providing written or electronic acceptance.',
              },
              {
                lead: 'Service Without a Signed Agreement:',
                text: 'Where we service a pool without a signed agreement or an accepted Service Proposal — for example where service began informally, or has continued from an earlier arrangement — your request for service and your continued acceptance of it constitute your agreement to these terms, and they bind you in the same way. Acceptance by conduct does not, by itself, entitle you to any particular service inclusion: the flat-rate chemical coverage, the annual filter service, and the "Always Blue" guarantee apply only where they are set out in a Service Proposal you accepted, or have otherwise been confirmed to you in writing.',
              },
              {
                lead: 'Acquired or Transferred Accounts:',
                text: 'Accounts we take over from another service provider are not automatically bound by this Agreement. Until the customer affirmatively accepts it, the account is serviced on a month-to-month transitional basis, and the flat-rate chemical inclusions and "Always Blue" guarantee in this Agreement do not apply. Service inclusions we introduce after an account transfers — such as an annual filter service — apply to that account only where set out in a Service Proposal the customer accepted, or otherwise confirmed to them in writing.',
              },
              {
                lead: 'Condition of Transferred Pools:',
                text: 'Because a transferred pool\'s prior care and condition are outside our knowledge and control, an acquired pool may require an initial assessment and, if needed, a one-time recovery or balancing service, quoted and approved before work proceeds. The flat-rate and guarantee terms take effect once the customer accepts this Agreement and the pool is confirmed to be in standard, balanced condition.',
              },
            ],
          },
          { type: 'subheading', text: 'Condition of the pool at start of service:' },
          {
            type: 'list',
            items: [
              {
                lead: 'Pre-Existing Conditions:',
                text: 'Any condition of the pool, its surfaces, or its equipment that exists before our first service visit — including surface staining, scale, etched or deteriorating finishes, worn or aging equipment, prior water-chemistry damage, or deferred maintenance — is considered pre-existing, whether or not it was visible or known at the time service began. Suncoast Pool Pros is not responsible for pre-existing conditions or for issues that develop from them.',
              },
              {
                lead: 'Baseline Documentation:',
                text: 'We may document the pool\'s condition at or near the start of service through photos, notes, or water-test results. Our service records — including visit logs, chemical readings, and photos — serve as the primary record of the pool\'s condition and the services performed.',
              },
            ],
          },
        ],
      },
      {
        id: 'weekly',
        number: 2,
        title: 'Routine Weekly Service',
        blocks: [
          {
            type: 'p',
            text: 'What your flat rate covers is set out in the Service Proposal you accepted, and where this Agreement and that Proposal differ, your Service Proposal governs. If you did not receive a Service Proposal — for example where your account transferred to us with a route acquired from another provider, or where service began informally — this section describes our recurring service in general terms only and does not by itself add an inclusion to your account. The chemical, salt-system and filter-service coverage described below applies only where it is set out in a Service Proposal you accepted, or has otherwise been confirmed to you in writing; where it has not, those items are not included in your rate.',
          },
          { type: 'subheading', text: 'Recurring service generally includes:' },
          {
            type: 'list',
            items: [
              {
                lead: '100% All-Inclusive Chemical & Salt Management:',
                text: 'Testing and balancing of the standard and specialty maintenance chemicals a standard, balanced pool requires — including Liquid/Tab Chlorine, Muriatic Acid, Shock, Salt, Stabilizer, Phosphate Removers, and routine algaecide — in the normal quantities needed to keep that pool clear.',
              },
              {
                lead: 'Full Salt System Maintenance:',
                text: 'Routine inspections and periodic acid-washing/cleaning of the salt cell to ensure optimal chlorine production.',
              },
              { text: 'Surface skimming and debris removal' },
              { text: 'Brushing pool walls, steps, and tile line' },
              { text: 'Emptying skimmer, pump, and cleaner baskets' },
            ],
          },
          {
            type: 'p',
            text: 'Service schedules may occasionally adjust due to weather, holidays, safety conditions, or operational needs.',
          },
          { type: 'subheading', text: 'Recurring weekly service does not include:' },
          {
            type: 'list',
            items: [
              {
                lead: 'Equipment Repairs:',
                text: 'Troubleshooting, diagnostics, parts replacement, or labor for mechanical failures (e.g., failed motors, leaking housings, or expired salt cells).',
              },
              {
                lead: 'Filter Components:',
                text: 'Replacement of filter media, cartridges, grids, or internal filter components — except where your Service Proposal states that an annual filter service is included, in which case that service covers the items named in it. Filter housing parts, and DE grid replacement including torn grids, are not included in any case.',
              },
              {
                lead: 'Extreme Corrective Actions:',
                text: '"Green-to-Clean" recoveries or heavy debris removal required due to storms, "Acts of God," construction runoff, or pool neglect prior to start of service.',
              },
              { text: 'Any service outside routine weekly maintenance without prior approval' },
            ],
          },
          {
            type: 'p',
            text: 'Chemical & Salt Coverage Exceptions: Suncoast Pool Pros provides all chemicals, salt, and cell maintenance required for the operation of a standard, balanced pool. To honor this flat-rate model, the following exceptions apply:',
          },
          {
            type: 'list',
            items: [
              {
                lead: 'Customer Interference:',
                text: 'If the Customer or a third party adds salt, chemicals, or foreign substances to the water without our written consent, a Restoration Fee will apply to return the pool to balance.',
              },
              {
                lead: 'Excessive Dilution:',
                text: 'Extreme chemical loss caused by leaving a fill-hose running, pool draining/refilling, or structural leaks is not covered under the flat rate.',
              },
              {
                lead: 'Equipment Failure:',
                text: 'Imbalances caused by malfunctioning customer equipment (broken pumps or old/expired filters) are not covered until the equipment is repaired/replaced.',
              },
              {
                lead: 'Severe Algae & Heavy Treatment:',
                text: 'The flat rate covers algaecide, shock, and chlorine in the routine quantities a standard, balanced pool requires. Severe, recurring, or chemical-resistant algae blooms — including black, mustard, or green algae, and blooms driven by heat, heavy rainfall, high bather load, shade, debris, water features, or circulation limitations — can require specialty algaecides, copper- or polymer-based treatments, metal sequestrants, clarifiers, or chlorine in quantities well beyond routine maintenance. Any treatment beyond routine levels is billed separately at current market rates, quoted per treatment and approved by the Customer before work proceeds.',
              },
              {
                lead: 'Exclusive Control:',
                text: 'To maintain our "Always Blue" guarantee, Suncoast Pool Pros must maintain exclusive control over water chemistry.',
              },
            ],
          },
        ],
      },
      {
        id: 'specialty',
        number: 3,
        title: 'One-Time & Specialty Services',
        blocks: [
          {
            type: 'p',
            text: 'For customers not enrolled in recurring weekly maintenance (e.g., One-Time Cleanups, "Green-to-Clean" recoveries, or Storm Cleanups):',
          },
          {
            type: 'list',
            items: [
              {
                lead: 'Prepayment Required:',
                text: 'Full payment for the estimated labor and initial service call is required in advance to secure a service date. Work will not commence until payment is confirmed.',
              },
              {
                lead: 'Chemicals & Materials:',
                text: 'Unlike our recurring weekly service, chemicals and salt are not included in a flat rate for one-time jobs. Any chemicals required to stabilize the water will be billed separately at current market rates upon completion of the visit.',
              },
              {
                lead: 'Scope of Work:',
                text: 'Service is strictly limited to the specific tasks outlined in the approved estimate.',
              },
              {
                lead: 'No Ongoing Guarantee:',
                text: 'A one-time service visit does not constitute an ongoing maintenance agreement or a guarantee of future water clarity once the technician leaves the site.',
              },
            ],
          },
        ],
      },
      {
        id: 'billing-terms',
        number: 4,
        title: 'Billing & Payment Terms',
        blocks: [
          {
            type: 'list',
            items: [
              {
                lead: 'Recurring Weekly Service:',
                text: 'Service is billed monthly in advance unless otherwise agreed. Invoices not paid within 10 days of the due date may incur a $25 late fee. Accounts more than 15 days past due may be subject to service suspension until the balance is cleared.',
              },
              {
                lead: 'Annual Prepayment:',
                text: 'Where a full year of recurring service is prepaid, the twelfth month is provided free and applied at the end of the term — you pay for eleven months and the twelfth is on us. Prepaid service is not billed monthly during the term. Early cancellation is handled under the Cancellation Policy below.',
              },
              {
                lead: 'One-Time & Specialty Service:',
                text: 'Full payment for estimated labor and service calls is required in advance to secure a service date. Work will not commence until prepayment is confirmed. Any additional materials or chemicals used during the visit will be invoiced immediately upon completion and are due upon receipt.',
              },
              {
                lead: 'Payment Methods:',
                text: 'A valid payment method should remain on file unless other terms are agreed to. Certain payment methods may include processing fees reflecting actual transaction costs where permitted by law.',
              },
              {
                /*
                 * THE AUTO-PAY DISCOUNT HAS TO LIVE HERE.
                 *
                 * A proposal that quotes a lower rate for paying by bank
                 * transfer is making a pricing promise, and a promise the
                 * signed agreement does not contain is one the customer has
                 * no way to hold us to — and one we have no clean way to
                 * apply when the discount later has to come off. Stated as a
                 * DISCOUNT off the standard rate, never as a card surcharge:
                 * the money is the same, but a surcharge brings the card
                 * networks' rules with it (disclosure, a cap at our own
                 * discount rate, and no surcharging debit at all).
                 */
                lead: 'ACH Auto-Pay Discount:',
                text: 'Where a proposal offers a discounted rate for bank transfer (ACH) on auto-pay, that rate applies for as long as ACH auto-pay remains active on the account. Paying by card or by check is billed at the standard rate quoted — no card fee or surcharge is added. If ACH auto-pay is cancelled or fails repeatedly, billing reverts to the standard rate from the next invoice, and we will tell you before that happens. The discount does not apply to annual prepayment, which already carries the free twelfth month.',
              },
              {
                lead: 'Returned Payments:',
                text: 'Customer is responsible for any declined payment or returned payment fees.',
              },
              {
                lead: 'Invoice Disputes:',
                text: 'Any billing dispute must be raised in writing within 30 days of the invoice date. Invoices that are paid, or that are not disputed in writing within that period, are deemed accurate and accepted.',
              },
              {
                lead: 'Transparency:',
                text: 'We strive to maintain transparent pricing and consistent billing across all service types.',
              },
            ],
          },
        ],
      },
      {
        id: 'pricing',
        number: 5,
        title: 'Pricing Adjustments',
        blocks: [
          {
            type: 'p',
            text: 'Suncoast Pool Pros periodically reviews service pricing to reflect changes in chemical costs, labor, fuel, equipment, insurance, and general operating expenses. We reserve the right to adjust service pricing as necessary to maintain consistent service quality and operational standards.',
          },
          {
            type: 'p',
            text: 'Customers will receive at least 30 days written notice prior to any pricing adjustment. Written notice may be provided in accordance with the Communication & Written Notice section of this agreement.',
          },
          {
            type: 'p',
            text: 'Continued service after the notice period constitutes acceptance of the updated pricing.',
          },
        ],
      },
      {
        id: 'cancellation',
        number: 6,
        title: 'Cancellation Policy',
        blocks: [
          {
            type: 'p',
            text: 'Suncoast Pool Pros does not require long-term contracts.',
          },
          // Stated FIRST because it overrides the two clauses that follow. A
          // guarantee printed after "30 days' notice and billing continues"
          // would be read as subject to them, which would make it worthless.
          {
            type: 'p',
            // Fourteen days is the operative rule and the visit count is the
            // plain-English gloss, not the other way round — they coincide on
            // weekly service but NOT on bi-weekly, where the third visit falls
            // at day 28. Stating the visit count as the rule would silently
            // double the window for every bi-weekly customer.
            text: 'New customers who have accepted this Agreement have a two-week money-back guarantee. If you are not happy with the service, tell us within fourteen days of your first service visit — on weekly service, any time before your third visit — and we will cancel and refund everything you have paid us, in full, including an annual prepayment in its entirety. The 30-day notice requirement below does not apply within that period, and you are not charged for the visits already completed.',
          },
          {
            type: 'p',
            text: 'After that, the following applies:',
          },
          {
            type: 'p',
            text: 'A minimum 30-day written notice is required to cancel recurring service.',
          },
          {
            type: 'p',
            text: 'Service and billing will continue during the notice period to maintain scheduling consistency and route efficiency.',
          },
          {
            type: 'p',
            text: 'If you have prepaid for a year, you may cancel at any time and we refund every month you have not used, calculated at the standard monthly rate. Because the free twelfth month is applied at the end of the term, it is earned by completing the year. The 30-day notice period above counts as service used.',
          },
          {
            type: 'p',
            text: 'We may also end your service at any time, for any reason, by telling you in writing. We do not need to give a reason or advance notice. The 30-day notice requirement above applies only when you cancel.',
          },
          {
            type: 'p',
            text: 'If we end your service, you owe only for service provided up to the date it ends, and we refund anything you have prepaid for service you have not received. For an annual prepayment, the refund is calculated the same way as above.',
          },
        ],
      },
      // Placed after Cancellation, not after Billing, so sections 1–6 keep the
      // numbers the admin proposal code cites (e.g. "section 6" for the guarantee).
      {
        id: 'service-pauses',
        number: 7,
        title: 'Service Pauses',
        blocks: [
          {
            type: 'p',
            text: 'We may pause your pool service. While service is paused, we don\'t visit your pool and you won\'t be charged for new service. We may pause service when:',
          },
          {
            type: 'list',
            items: [
              { text: 'An invoice is more than 15 days past due' },
              {
                text: 'We\'ve tried to reach you several times about your pool or account and haven\'t heard back',
              },
              {
                text: 'Your pool needs a repair or replacement part that we\'ve quoted, and we can\'t keep your pool in good condition until the quote is approved. How soon we pause depends on the repair. Equipment that stops the pool from running, like a failed pump, may mean a pause right away. Less urgent repairs give you more time.',
              },
            ],
          },
          { type: 'subheading', text: 'How we\'ll tell you:' },
          {
            type: 'p',
            text: 'When we pause your service, we\'ll email you at the address on file. The email gives the reason and the date the pause starts, and when service will resume if we know it. We may also call or text you. Please keep your email address and phone number up to date with us. A pause still takes effect if our message doesn\'t reach you — for example, because the email bounced or there\'s no email address on file.',
          },
          { type: 'subheading', text: 'While service is paused:' },
          {
            type: 'list',
            items: [
              { text: 'Balances you already owe are still due. A pause doesn\'t cancel or waive them.' },
              {
                text: 'You\'re responsible for your pool while service is paused. A pause happens because a balance went unpaid, we couldn\'t reach you, or a needed repair wasn\'t approved, so we\'re not responsible for anything that happens to the pool during it. That includes algae, cloudy or green water, equipment damage, and pool-safety barriers. Please keep the pool safe and secured.',
              },
              {
                text: 'Our "Always Blue" guarantee doesn\'t cover anything that happens to your pool while service is paused.',
              },
              {
                text: 'We\'ll hold your spot on our route for 7 days. After that, your service day may change when service restarts.',
              },
            ],
          },
          { type: 'subheading', text: 'Restarting service:' },
          {
            type: 'p',
            text: `To restart, reply to our email or call us at ${PHONE_DISPLAY}. We'll restart service once the reason for the pause is resolved: payment is made, we've heard from you, or the quote is approved or we've agreed on another plan. If your pool turned green or its condition got worse while service was paused, it may need recovery work before regular service resumes. Green pools take a lot of work to bring back, so recovery work, including a "Green-to-Clean," isn't covered by your monthly rate and is billed separately. We'll quote it and get your approval before doing the work, and service stays paused until it's approved.`,
          },
          {
            type: 'p',
            text: 'Following up on late payments takes time away from caring for our customers\' pools. If your service was paused for a past-due invoice, we may require you to set up automatic payment and keep it on file before we restart service.',
          },
          { type: 'subheading', text: 'Ending service:' },
          {
            type: 'p',
            text: 'We may end your service while it\'s paused, or at any other time, as explained in the Cancellation Policy (section 6).',
          },
        ],
      },
      {
        id: 'communication',
        number: 8,
        title: 'Communication & Written Notice',
        blocks: [
          {
            type: 'p',
            text: 'For purposes of this agreement, "written notice" includes communication provided via email, text message (SMS), customer portal notification, invoice messaging, or other documented electronic communication.',
          },
          {
            type: 'p',
            text: 'Phone calls alone do not constitute written notice unless followed by written confirmation.',
          },
          {
            type: 'p',
            text: 'Customers are responsible for keeping contact information current so important service communications can be delivered.',
          },
        ],
      },
      {
        id: 'customer-responsibilities',
        number: 9,
        title: 'Customer Responsibilities',
        blocks: [
          { type: 'p', text: 'To ensure consistent service quality, customers agree to:' },
          {
            type: 'list',
            items: [
              { text: 'Provide safe, unobstructed access to the pool and equipment' },
              { text: 'Maintain proper water level between service visits' },
              { text: 'Avoid adding chemicals or treatments without notifying us' },
              {
                text: 'Inform us of landscaping, fertilizer application, construction, or exterior work that may impact water quality',
              },
              { text: 'Ensure electrical power to pool equipment remains operational' },
              { text: 'Maintain a functioning garden hose and water supply' },
              { text: 'Secure pets during service visits' },
              { text: 'Maintain pool equipment in operational condition' },
              {
                text: 'Notify us promptly of access changes, scheduling concerns, or exterior work',
              },
            ],
          },
          {
            type: 'p',
            text: 'Failure to meet these conditions may result in missed service, additional charges, or temporary suspension of service.',
          },
        ],
      },
      {
        id: 'equipment',
        number: 10,
        title: 'Equipment Condition & Repairs',
        blocks: [
          {
            type: 'p',
            text: 'Routine maintenance supports water clarity but cannot guarantee results when equipment problems exist.',
          },
          {
            type: 'list',
            items: [
              { text: 'Repair recommendations will be communicated when issues are identified.' },
              { text: 'Diagnostic visits may incur service charges.' },
              { text: 'Declined repairs may impact water clarity or equipment performance.' },
            ],
          },
          {
            type: 'p',
            text: 'Suncoast Pool Pros is not responsible for issues caused by aging equipment, improper installation, pre-existing damage, or declined repairs.',
          },
        ],
      },
      {
        id: 'repairs',
        number: 11,
        title: 'Repairs & Additional Services',
        blocks: [
          { type: 'p', text: 'Repairs, installations, cleanups, or specialty services:' },
          {
            type: 'list',
            items: [
              { text: 'Are quoted separately from routine maintenance or recurring weekly service' },
              { text: 'Require approval before work begins' },
              { text: 'May require deposits for parts or larger projects' },
            ],
          },
          {
            type: 'p',
            text: 'Diagnostic service time may be billable even if repairs are declined.',
          },
        ],
      },
      {
        id: 'construction',
        number: 12,
        title: 'Construction, Pressure Washing & Exterior Work',
        blocks: [
          {
            type: 'p',
            text: 'Construction, remodeling, pressure washing, landscaping, painting, roofing, or similar exterior work near the pool can significantly impact water quality, water chemistry, and equipment operation.',
          },
          {
            type: 'p',
            text: 'These activities may introduce debris, dust, plaster, chemicals, or contaminants into the pool.',
          },
          {
            type: 'p',
            text: 'Suncoast Pool Pros is not responsible for water clarity issues, chemical imbalance, or equipment strain resulting from such activities. Additional cleaning, chemicals, or service visits required will be billed separately.',
          },
          {
            type: 'p',
            text: 'Customers are encouraged to notify us in advance of planned exterior work whenever possible.',
          },
        ],
      },
      {
        id: 'weather',
        number: 13,
        title: 'Weather, Storms & Environmental Factors',
        blocks: [
          {
            type: 'p',
            text: 'Florida weather conditions — including heavy rain, storms, hurricanes, high winds, or landscaping debris — may significantly impact pool conditions.',
          },
          {
            type: 'list',
            items: [
              { text: 'Water chemistry may fluctuate' },
              { text: 'Debris or contaminants may enter the pool' },
              { text: 'Additional chemicals or service may be required' },
            ],
          },
          {
            type: 'p',
            text: 'Additional service required due to environmental factors may incur additional charges.',
          },
        ],
      },
      {
        id: 'water-level',
        number: 14,
        title: 'Water Level, Surfaces & Structural Conditions',
        blocks: [
          {
            type: 'p',
            text: 'Customers are responsible for maintaining proper water level at all times.',
          },
          { type: 'p', text: 'We are not responsible for:' },
          {
            type: 'list',
            items: [
              { text: 'Damage caused by low water levels' },
              { text: 'Pool leaks or structural issues' },
              { text: 'Underground plumbing failures' },
              { text: 'Pre-existing equipment conditions' },
              {
                text: 'Surface staining, scale, etching, discoloration, or delamination arising from pool age, construction materials, metals, source water, or water-chemistry history predating our service',
              },
            ],
          },
          {
            type: 'p',
            text: 'Cosmetic and surface conditions of this kind typically develop over months or years. They are not caused by routine professional maintenance and are excluded from our responsibility.',
          },
        ],
      },
      {
        id: 'access',
        number: 15,
        title: 'Access & Safety',
        blocks: [
          { type: 'p', text: 'Service may be postponed if conditions are unsafe, including:' },
          {
            type: 'list',
            items: [
              { text: 'Severe weather' },
              { text: 'Electrical hazards' },
              { text: 'Aggressive animals' },
              { text: 'Unsafe or obstructed access' },
            ],
          },
          {
            type: 'p',
            text: 'Missed visits due to safety conditions may not always be rescheduled the same week.',
          },
        ],
      },
      {
        id: 'liability',
        number: 16,
        title: 'Limitation of Liability',
        blocks: [
          { type: 'p', text: 'While reasonable care is exercised in all services:' },
          {
            type: 'list',
            items: [
              { text: 'We are not responsible for pre-existing pool or equipment issues.' },
              {
                text: 'Liability is limited to the most recent monthly service charge where permitted by law.',
              },
              { text: 'Indirect or consequential damages are excluded where legally allowed.' },
            ],
          },
        ],
      },
      {
        id: 'satisfaction',
        number: 17,
        title: 'Customer Satisfaction, Claims & Disputes',
        blocks: [
          {
            type: 'p',
            text: 'Customer satisfaction is extremely important to us. If concerns arise, please contact us directly first so we can work toward a fair resolution.',
          },
          { type: 'subheading', text: 'Claims notice window:' },
          {
            type: 'list',
            items: [
              {
                lead: 'Prompt Written Notice:',
                text: 'Any concern about the quality or completeness of a service visit must be reported to us in writing within 14 days of that visit. Concerns not raised within this window are waived, and the services for that period are deemed performed and accepted.',
              },
              {
                lead: 'Payment as Acceptance:',
                text: 'Payment for recurring service without a written complaint constitutes acknowledgment that the services during the paid period were performed satisfactorily. A Customer may not accept and pay for service over an extended period and later assert that the pool was neglected or improperly serviced during that same period.',
              },
              {
                lead: 'Opportunity to Cure:',
                text: 'Before pursuing any claim or payment chargeback, the Customer agrees to provide written notice describing the issue and to allow us 30 days and reasonable access to investigate and correct it.',
              },
              {
                lead: 'Claim Deadline:',
                text: 'To the fullest extent permitted by law, any claim arising out of or relating to services under this Agreement must be brought within one (1) year of the service visit giving rise to the claim.',
              },
            ],
          },
        ],
      },
      {
        id: 'governing-law',
        number: 18,
        title: 'Governing Law',
        blocks: [
          {
            type: 'p',
            text: 'This Agreement is governed by and construed in accordance with the laws of the State of Florida, without regard to its conflict-of-law provisions.',
          },
          {
            type: 'p',
            text: 'Any dispute arising out of or relating to this Agreement shall be subject to the exclusive jurisdiction and venue of the state and federal courts located in Pinellas County, Florida.',
          },
        ],
      },
      {
        id: 'severability',
        number: 19,
        title: 'Severability & Non-Waiver',
        blocks: [
          {
            type: 'p',
            text: 'If any provision of this Agreement is found to be invalid, unlawful, or unenforceable, that provision will be limited or removed to the minimum extent necessary, and the remaining provisions will continue in full force and effect.',
          },
          {
            type: 'p',
            text: 'Our failure to enforce any provision of this Agreement is not a waiver of that provision or of our right to enforce it later.',
          },
        ],
      },
      {
        id: 'entire-agreement',
        number: 20,
        title: 'Entire Agreement & Updates',
        blocks: [
          {
            type: 'p',
            text: 'This Agreement, together with any estimates, invoices, or written terms expressly referenced herein, constitutes the entire agreement between you and Suncoast Pool Pros LLC regarding the services described, and supersedes any prior or contemporaneous discussions, representations, or agreements. Any changes to this Agreement must be made in writing as described in the Communication & Written Notice section.',
          },
          {
            type: 'p',
            text: 'We may update this Agreement from time to time as our services, costs, or legal requirements evolve. Customers will receive at least 30 days written notice of material updates, provided in accordance with the Communication & Written Notice section. Continued service after the notice period constitutes acceptance of the updated Agreement.',
          },
        ],
      },
      {
        id: 'force-majeure',
        number: 21,
        title: 'Force Majeure',
        blocks: [
          {
            type: 'p',
            text: 'Suncoast Pool Pros LLC is not liable for any delay, interruption, or failure to perform service caused by events beyond our reasonable control, including but not limited to severe weather, hurricanes, floods, fires, natural disasters, "Acts of God," power or water outages, supply shortages, labor disruptions, or government actions.',
          },
          {
            type: 'p',
            text: 'In such events, we will make reasonable efforts to resume service as soon as conditions safely allow.',
          },
        ],
      },
      {
        id: 'assignment',
        number: 22,
        title: 'Assignment',
        blocks: [
          {
            type: 'p',
            text: 'Suncoast Pool Pros LLC may assign or transfer this Agreement, in whole or in part, to a successor or affiliated entity, including in connection with a sale or reorganization of the business. The Customer may not assign or transfer this Agreement without our prior written consent.',
          },
        ],
      },
      {
        id: 'acceptance',
        number: 23,
        title: 'Agreement Acceptance',
        blocks: [
          {
            type: 'p',
            text: 'By submitting onboarding information, approving service, or continuing recurring service, you acknowledge that:',
          },
          {
            type: 'list',
            items: [
              { text: 'You have read this Service Agreement' },
              { text: 'You understand the policies outlined above' },
              { text: 'You agree to these terms of service with Suncoast Pool Pros' },
            ],
          },
          {
            type: 'p',
            text: 'Electronic submission of our onboarding form constitutes legally binding electronic acceptance of this agreement.',
          },
        ],
      },
];

// Highlights unfilled [placeholders] (one level of nesting) so a draft clause
// can't go live looking finished. Text without brackets renders unchanged.
const PLACEHOLDER = /(\[(?:[^[\]]|\[[^\]]*\])*\])/;

const withPlaceholders = (text: string) =>
  text.split(PLACEHOLDER).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded bg-[#ff720f]/30 px-1 text-white">
        {part}
      </mark>
    ) : (
      part
    )
  );

const renderBlock = (block: Block, i: number) => {
  switch (block.type) {
    case 'subheading':
      return (
        <p key={i} className="text-white font-semibold mt-6 mb-3">
          {withPlaceholders(block.text)}
        </p>
      );
    case 'list':
      return (
        <ul key={i} className="space-y-2.5 mb-4">
          {block.items.map((item, j) => (
            <li key={j} className="flex gap-3 text-gray-300 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue-light" />
              <span>
                {item.lead && <span className="font-semibold text-white">{item.lead} </span>}
                {withPlaceholders(item.text)}
              </span>
            </li>
          ))}
        </ul>
      );
    case 'p':
    default:
      return (
        <p key={i} className="text-gray-300 leading-relaxed mb-4">
          {withPlaceholders(block.text)}
        </p>
      );
  }
};

export const ServiceAgreementPage = () => {
  const [activeId, setActiveId] = useState(SECTIONS[0].id);
  const observerRef = useRef<IntersectionObserver | null>(null);

  usePageMeta({
    title: 'Service Agreement — Suncoast Pool Pros | St. Petersburg, FL',
    description:
      'The Suncoast Pool Pros service agreement: weekly pool service terms, what’s covered under the flat rate, billing, and the Always Blue Guarantee.',
    canonicalPath: '/service-agreement/',
  });

  useEffect(() => {
    // Keep this legal page out of search results so it doesn't compete with
    // the marketing pages. Remove the tag again on unmount.
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, follow';
    document.head.appendChild(robots);
    return () => {
      document.head.removeChild(robots);
    };
  }, []);

  // Scroll-spy: highlight the TOC entry for whichever section is nearest the
  // top of the viewport. The rootMargin biases the "active" zone to the upper
  // third so a section lights up as its heading scrolls into view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
    );
    observerRef.current = observer;
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const handleTocClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
  };

  return (
    <div className="force-static-motion min-h-screen bg-[#07111c] relative selection:bg-[#ff720f] selection:text-white">
      <div className="absolute md:fixed inset-0 bg-mesh opacity-40 pointer-events-none" />

      <div className="relative z-10">
        <LandingHeader />

        {/* Hero */}
        <section className="page-container max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-10">
          <p className="text-brand-blue-light font-semibold tracking-[0.15em] uppercase text-sm mb-2">
            Suncoast Pool Pros LLC
          </p>
          <h1 className="font-display font-bold tracking-tight text-white text-4xl sm:text-5xl leading-[1.05] mb-4">
            Service Agreement
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <p className="text-gray-400 text-sm">Last updated: {LAST_UPDATED}</p>
            <button
              type="button"
              onClick={() => window.print()}
              className="print:hidden group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-gray-300 backdrop-blur-[10px] transition-colors hover:border-brand-blue/50 hover:text-white hover:bg-white/[0.07]"
            >
              <Printer className="w-4 h-4 text-brand-blue-light transition-transform group-hover:-translate-y-0.5" />
              Print / Save PDF
            </button>
          </div>
          <p className="text-gray-300 leading-relaxed max-w-2xl">
            This Service Agreement governs the pool maintenance services provided by
            Suncoast Pool Pros LLC. Please review it carefully — by submitting our
            onboarding form or continuing service, you agree to the terms below.
          </p>
        </section>

        {/* TOC sidebar + content */}
        <section className={`page-container max-w-5xl mx-auto px-4 sm:px-6 ${sectionPadBottom}`}>
          <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-10">
            {/* Table of contents */}
            <nav aria-label="Sections" className="mb-8 lg:mb-0">
              <div className="lg:sticky lg:top-24">
                <p className={`${eyebrowType} text-gray-500 mb-3 px-3`}>
                  On this page
                </p>
                <ul className="space-y-0.5 max-h-[70vh] overflow-y-auto no-scrollbar">
                  {SECTIONS.map((section) => {
                    const active = section.id === activeId;
                    return (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          onClick={(e) => handleTocClick(e, section.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                            active
                              ? 'text-white bg-white/[0.05]'
                              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
                          }`}
                        >
                          <span className="text-gray-500 mr-1.5">{section.number}.</span>
                          {section.title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </nav>

            {/* Content */}
            <div className="min-w-0">
              <div className="space-y-12">
                {SECTIONS.map((section) => (
                  <article key={section.id} id={section.id} className="scroll-mt-24">
                    <h2 className="font-display font-bold text-white text-xl sm:text-2xl mb-4 flex items-baseline gap-3">
                      <span className="text-brand-blue-light text-2xl sm:text-3xl font-bold">
                        {section.number}.
                      </span>
                      {section.title}
                    </h2>
                    <div>{section.blocks.map((block, i) => renderBlock(block, i))}</div>
                  </article>
                ))}
              </div>

              {/* Contact footer card */}
              <div className="glass-panel rounded-[16px] p-6 sm:p-8 mt-6 text-center">
                <p className={`${cardBodyType} text-gray-400 mb-4`}>
                  Questions about this agreement? Reach out anytime.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a href={PHONE_HREF} className="btn btn-glass w-full sm:w-auto">
                    <Phone className="w-[18px] h-[18px]" />
                    {PHONE_DISPLAY}
                  </a>
                  <a
                    href={EMAIL_HREF}
                    className="btn btn-glass w-full sm:w-auto"
                  >
                    <Mail className="w-[18px] h-[18px]" />
                    {EMAIL}
                  </a>
                </div>
                <p className="text-[13.5px] leading-[1.5] text-gray-500 mt-5">
                  {BUSINESS_NAME} LLC · {ADDRESS_LINE}, {ADDRESS_CITY_STATE_ZIP}
                </p>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
};
