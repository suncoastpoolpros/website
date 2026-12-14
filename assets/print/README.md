# Door hanger QR code

`door-hanger-qr.svg` (vector, for the printer) and `door-hanger-qr.png` (2052 x 2052 px) encode exactly:

```
https://suncoastpoolpros.com/in-your-area?utm_source=door-hanger&utm_medium=print&utm_campaign=spring-2027
```

- QR version 8 (49 x 49 modules), error correction level Q, no logo.
- Solid black on white, with the 4-module white quiet zone built into both files. Don't crop it, and keep the area around the code white when it's placed on the hanger.
- At 1 inch, each module is about 0.45 mm. Don't print it smaller than 1 inch.
- The plain address to print under it is `suncoastpoolpros.com/in-your-area`.

The page is `src/pages/InYourAreaPage.tsx`. The offer wording lives in `src/lib/doorHangerOffer.ts`. Change the offer there; the URL and this code never change.
