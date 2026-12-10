# Tools Studio — isolated feature branch

This folder contains the 24-tool workspace for Online Seva Kendra. Work is isolated on `feature/tools-center-photo-resizer`; the live site has not been deployed or changed.

## Implementation status

All 24 catalogue entries now have a workspace or browser-side handler. The catalogue manifest is `data/tools.json`. Core processing is local in the user's browser; PDF/image files are not uploaded to an application server by these tools.

### Photo tools
- Photo Resizer: pixel, mm, cm, inch and percentage dimensions; aspect-ratio lock; DPI and JPG/PNG/WEBP export.
- Photo Compressor: target-size image compression (best effort; exact size is not guaranteed).
- Signature Resizer: resize/crop and white-background output with target-size attempt.
- Passport Photo Maker: common-size layouts and A4 sheet; no AI background-removal claim.
- Job Application Photo & Sign: process photo and signature separately.
- Image Format Converter: JPG, PNG and WEBP.

### PDF tools
- Merge, Split, Delete Pages and Rotate.
- PDF Editor: add text, line and highlight annotations; does not securely redact or alter existing text.
- PDF Compressor: re-save/structural optimisation; may not reduce already-compressed PDFs and does not promise 100 KB / 200 KB targets.
- Pic to PDF and PDF to Pic (ZIP export).
- Words to PDF and PDF to selectable-text TXT.
- PDF Text Editor Pro: add formatted text overlays; does not replace embedded text.
- Digital Signature Inspector: detects signature-related form fields only. It is NOT cryptographic signature verification, certificate-chain validation, revocation checking or proof of authenticity. No green tick is issued.

### Card and utility tools
- Easy Card: 54 × 86 mm image on A4 with 0.3 mm top offset; a separate reverse-side design is not generated.
- AgriStack and Aadhaar: prepare CR80 print layouts from user-provided PDF pages only. No government lookup, identity verification or card issuance.
- Corp Tools Pro: crop user-provided image and create an A4 crop sheet.
- QR Generator: text, URL, phone and UPI address.
- Text Case Converter.

## Important production notes
- Browser acceptance testing on real sample files and printers remains outstanding. Do not treat code implementation as a completed QA sign-off.
- External libraries are loaded from pinned CDN URLs; an internet connection is needed for those libraries.
- Password-protected or damaged PDFs may not be supported. PDF-to-text does not perform OCR on scanned pages.
- Aadhaar/Farmer ID files are handled locally. Do not add external identity-data APIs.
- No paid API is required by these browser-side implementations.
- Admin pricing and enable/disable controls still require database-backed authorization and server-side enforcement before production use.
- Keep the feature branch isolated. Do not deploy until browser testing, admin controls, security review and final approval are complete.
