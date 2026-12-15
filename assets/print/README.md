# Door hanger QR codes

One code per hanger. Each comes as an SVG (vector, for the printer) and a PNG (2000+ px).

| Files | Offer | Encodes exactly | Size |
|---|---|---|---|
| `door-hanger-qr.svg` / `.png` | 50% off the first month | `https://suncoastpoolpros.com/in-your-area?utm_source=door-hanger&utm_medium=print&utm_campaign=spring-2027` | Version 8, 49 x 49 modules |
| `free-first-month-qr.svg` / `.png` | First month free | `https://suncoastpoolpros.com/free-first-month?utm_source=door-hanger&utm_medium=print&utm_campaign=free-first-month-2027` | Version 9, 53 x 53 modules |

- Error correction level Q, no logo.
- Solid black on white, with the 4-module white quiet zone built into every file. Don't crop it, and keep the area around the code white when it's placed on the hanger.
- At 1 inch, each module is about 0.45 mm (version 8) or 0.42 mm (version 9). Don't print either one smaller than 1 inch.
- Print the plain address under each code: `suncoastpoolpros.com/in-your-area` or `suncoastpoolpros.com/free-first-month`.

Both pages are drawn by `src/pages/DoorHangerPage.tsx`. Each offer's wording lives in `src/lib/doorHangerOffer.ts`. Change an offer there; the URLs and these codes never change.
