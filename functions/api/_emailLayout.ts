/**
 * The customer emails' shared layout: the proposal email and the "you're all
 * set" confirmation look the same because they are drawn by the same code.
 *
 * Tables and inline styles throughout, because that is what mail apps honour;
 * the one <style> block holds only the phone rules, and the email still fits
 * and reads properly where a mail app throws that block away (the Gmail app
 * does for non-Gmail accounts).
 *
 * FLUID, NOT 560px FIXED. The card is 100% wide up to 560px. Outlook on
 * Windows ignores max-width, so it gets a 560px table of its own: the
 * [if mso] wrapper.
 *
 * THE HEADER NEVER FORCES THE CARD WIDER THAN THE SCREEN. At normal widths it
 * is one line. Squeezed (a 320px phone in a mail app that ignores the phone
 * rules, or a six-digit proposal number), the business name and the word
 * "Proposal" may fold onto a second line rather than push the card sideways;
 * "#1017" itself never breaks. With the phone rules applied, the word
 * "Proposal" drops below 380px and the number alone remains.
 *
 * THE LOGO is a PNG at a permanent address (mail apps do not show SVG, and
 * images in public/ are cached for a year, so a new logo means a new file
 * name, never a changed file). The name beside it is live text, so it still
 * shows when a mail app is holding images back.
 *
 * THE BUTTON is the site's primary button (.btn-primary): the blue gradient
 * #3b86f7 > #1f6feb > #1a63d8, a 1px #1553c4 border, 8px radius, white 600
 * text, 48px tall. A mail app that drops gradients (or the shadow) shows solid
 * #1f6feb. Outlook on Windows draws its own rounded button from the VML
 * block, in solid #1f6feb, since it ignores the padding and radius of a link.
 *
 * NO HTML COMMENTS except those Outlook wrappers: anything else is sent to the
 * customer in the message source. Notes belong in this comment.
 *
 * Underscore-prefixed, like _quotes.ts: a shared module, not a route.
 */

// Business details as the emails print them. Kept in sync with
// src/lib/contact.ts by scripts/check-mirrors.mjs (functions can't import
// from the client src tree).
export const EMAIL_BIZ = {
  name: 'Suncoast Pool Pros',
  phoneDisplay: '(727) 295-3621',
  phoneHref: 'tel:+17272953621',
  websiteDisplay: 'suncoastpoolpros.com',
  websiteHref: 'https://suncoastpoolpros.com',
  email: 'service@suncoastpoolpros.com',
  // The wave mark as a PNG, 88x56 for a 44x28 slot. A new logo is a NEW file
  // name; the old email-logo.png stays, because sent emails still load it.
  mark: 'https://suncoastpoolpros.com/email-mark-v1.png',
};

const BIZ = EMAIL_BIZ;
const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`;
export const EMAIL_FONT = FONT;

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));

/**
 * The first name to greet someone by, from a full name, or '' when there is
 * none to use.
 *
 * A COMPANY NAME IS NOT SPLIT FOR A FIRST NAME. "Sunset Cove HOA" would greet
 * "Sunset", which reads like a mail-merge misfire, and commercial accounts are
 * a real part of the book. Anything carrying a company marker gets no name;
 * the cost of being wrong is a slightly formal opening.
 */
const COMPANY_MARKER =
  /\b(llc|inc|incorporated|corp|corporation|company|ltd|limited|lp|llp|hoa|coa|condo|condominium|association|properties|property|management|apartments|realty|resort|trust|group|holdings|rentals|villas|estates)\b/i;
export const firstNameOf = (full: string): string => {
  const t = full.trim();
  if (!t || COMPANY_MARKER.test(t)) return '';
  // "Timms, Jonathan" is surname-first, so the given name is after the comma.
  const source = t.includes(',') ? t.slice(t.indexOf(',') + 1).trim() : t;
  const first = source.split(/\s+/)[0].replace(/[,.]+$/, '');
  // A single initial ("J Timms") is not a name to greet someone by.
  if (first.length < 2) return '';
  // Capitalise the first letter only: lower-casing the rest would turn
  // McDonald into Mcdonald.
  return first.charAt(0).toUpperCase() + first.slice(1);
};

/** A body paragraph. The last one before the next row has no space below. */
export const emailParagraph = (t: string, last = false): string =>
  `<p style="margin:0 0 ${last ? 0 : 16}px 0;font-family:${FONT};font-size:16px;line-height:1.6;color:#374151;">${escapeHtml(t)}</p>`;

/** The blue button, as its own card row, 24px below the text. */
export const emailButtonRow = (href: string, label = 'View your proposal'): string => {
  const link = escapeHtml(href);
  return `<tr><td class="sc-row" align="center" style="padding:24px 32px 0 32px;">
          <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${link}" style="height:48px;v-text-anchor:middle;width:230px;" arcsize="17%" strokecolor="#1553c4" strokeweight="1px" fillcolor="#1f6feb"><w:anchorlock/><center style="color:#ffffff;font-family:'Segoe UI',Arial,sans-serif;font-size:16px;font-weight:600;">${escapeHtml(label)}</center></v:roundrect><![endif]-->
          <!--[if !mso]><!-- --><table role="presentation" class="sc-btn-wrap" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr><td align="center" bgcolor="#1f6feb" style="border-radius:8px;background-color:#1f6feb;">
            <a href="${link}" class="sc-btn" style="display:inline-block;height:46px;line-height:46px;padding:0 28px;border:1px solid #1553c4;border-radius:8px;background-color:#1f6feb;background-image:linear-gradient(180deg,#3b86f7 0%,#1f6feb 55%,#1a63d8 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,0.28),0 1px 2px rgba(9,16,29,0.35),0 4px 12px -4px rgba(31,111,235,0.55);font-family:${FONT};font-size:16px;font-weight:600;letter-spacing:-0.005em;color:#ffffff;text-decoration:none;white-space:nowrap;">${escapeHtml(label)}</a>
          </td></tr></table><!--<![endif]-->
        </td></tr>`;
};

/** The "Questions?" line every customer email ends its card with. */
export const EMAIL_QUESTIONS_TEXT = `Questions? Reply to this email or text ${BIZ.phoneDisplay}.`;

/** The three contact lines under the card, for the plain-text part. */
export const EMAIL_CONTACT_TEXT = `${BIZ.name}\n${BIZ.phoneDisplay}  |  ${BIZ.email}\n${BIZ.websiteDisplay}`;

export type EmailLayout = {
  /** The hidden inbox preview line. */
  preheader: string;
  /** The proposal number for the header's right side, or null to leave it empty. */
  number: number | null;
  heading: string;
  /** Plain-text paragraphs under the heading, escaped here. */
  intro: string[];
  /** Further card rows (already HTML) between the text and the Questions line. */
  rows: string;
};

export const renderEmail = (o: EmailLayout): string => {
  const heading = o.heading;
  const quiet = 'color:#8a95a3;text-decoration:none;';
  return `
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<style>
@media only screen and (max-width:480px){
.sc-outer{padding:16px 12px 24px 12px !important}
.sc-row{padding-left:22px !important;padding-right:22px !important}
.sc-head{padding-top:18px !important;padding-bottom:18px !important}
.sc-top{padding-top:26px !important}
.sc-h1{font-size:22px !important}
.sc-name{font-size:15px !important}
.sc-num{font-size:11px !important;padding-left:8px !important}
.sc-btn-wrap{width:100% !important}
.sc-btn{display:block !important;height:48px !important;line-height:48px !important;padding:0 !important;text-align:center !important}
}
@media only screen and (max-width:379px){
.sc-word{display:none !important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f4f6f9;">${escapeHtml(o.preheader)}${'&nbsp;&zwnj;'.repeat(60)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f6f9" style="background:#f4f6f9;">
    <tr><td class="sc-outer" align="center" style="padding:32px 12px;">
      <!--[if mso]><table role="presentation" width="560" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e6e9ee;border-radius:12px;border-collapse:separate;">
        <tr><td class="sc-row sc-head" style="padding:22px 32px;border-bottom:1px solid #e6e9ee;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="left" valign="middle">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td valign="middle" style="padding-right:10px;"><a href="${BIZ.websiteHref}" style="color:#0a1628;text-decoration:none;"><img src="${BIZ.mark}" width="44" height="28" alt="Suncoast Pool Pros" style="display:block;border:0;width:44px;height:28px;font-family:${FONT};font-size:10px;line-height:14px;font-weight:700;color:#0a1628;"></a></td>
                <td valign="middle" class="sc-name" style="font-family:${FONT};font-size:16px;line-height:1.2;font-weight:700;color:#0a1628;"><a href="${BIZ.websiteHref}" style="color:#0a1628;text-decoration:none;">Suncoast Pool Pros</a></td>
              </tr></table>
            </td>
            ${
              o.number
                ? `<td align="right" valign="middle" class="sc-num" style="padding-left:12px;font-family:${FONT};font-size:12px;line-height:1.2;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#5b6676;"><span class="sc-word">Proposal </span><span style="white-space:nowrap;">#${o.number}</span></td>`
                : ''
            }
          </tr></table>
        </td></tr>
        <tr><td class="sc-row sc-top" style="padding:32px 32px 0 32px;">
          <h1 class="sc-h1" style="margin:0 0 16px 0;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:700;color:#0a1628;">${escapeHtml(heading)}</h1>
          ${o.intro.map((t, i) => emailParagraph(t, i === o.intro.length - 1)).join('')}
        </td></tr>
        ${o.rows}
        <tr><td class="sc-row" align="center" bgcolor="#fafbfc" style="padding:18px 32px;border-top:1px solid #e6e9ee;background:#fafbfc;border-radius:0 0 11px 11px;font-family:${FONT};font-size:14px;line-height:1.6;color:#374151;">Questions? Reply to this email or text <a href="${BIZ.phoneHref}" style="color:#0a1628;font-weight:600;text-decoration:none;white-space:nowrap;">${escapeHtml(BIZ.phoneDisplay)}</a>.</td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
        <tr><td align="center" style="padding:18px 12px 0 12px;font-family:${FONT};font-size:12px;line-height:1.7;color:#8a95a3;">
          Suncoast Pool Pros<br>
          <a href="${BIZ.phoneHref}" style="${quiet}white-space:nowrap;">${escapeHtml(BIZ.phoneDisplay)}</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="mailto:${BIZ.email}" style="${quiet}">${BIZ.email}</a><br>
          <a href="${BIZ.websiteHref}" style="${quiet}">${BIZ.websiteDisplay}</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`.trim();
};
