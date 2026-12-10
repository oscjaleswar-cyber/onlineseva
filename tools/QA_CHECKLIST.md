# Tools Studio — browser acceptance checklist

Target branch: `feature/tools-center-photo-resizer`

This checklist separates source-code checks from real browser acceptance. A JavaScript syntax pass does not prove that file parsing, preview, export, printing, or mobile interaction works.

## Global checks

- [x] 24 catalogue entries are present.
- [x] 24 launch targets are present in the page.
- [x] The 16 JavaScript files currently in `tools/js` parse without syntax errors.
- [x] Static `$("<id>")` references found in those scripts resolve to IDs in `index.html`.
- [ ] Open every tool in a real browser and verify its controls.
- [ ] Test each output with a harmless sample file and reopen the downloaded result.
- [ ] Test narrow/mobile layout and keyboard navigation.
- [ ] Test CDN-unavailable and invalid-file error messages.
- [ ] Confirm browser console has no uncaught errors.

## Per-tool acceptance

| # | Tool | Browser test to perform | Current known limit | Status |
|---:|---|---|---|---|
| 1 | Easy Card By EzySeva | Front-only and front+back image; verify A4 pages and duplex alignment | Uses user-provided artwork; no card-data extraction | Pending |
| 2 | AgriStack Farmer ID Card | Synthetic/redacted sample PDF, manual field correction, photo, front/back unofficial profile PDF; confirm no QR is added | Best-effort text extraction; photo supplied separately; visibly marked unofficial; no government QR or verification | Pending |
| 3 | Corp Tools Pro | Crop coordinates, 1–9 copies, A4 output boundaries | Basic crop sheet; not an identity verification service | Pending |
| 4 | Aadhaar Tricolour Smart Card | Redacted sample e-Aadhaar PDF, page selection, CR80 output dimensions | Current version fits a rendered PDF page into CR80; not official PVC issuance or verification | Pending |
| 5 | Digital Signature & Green Tick | PDF with and without signature form fields | Detects fields only; no cryptographic verification or authenticity verdict | Pending |
| 6 | PDF Text Editor Pro | Add text to first/last page, colour, alignment, invalid page number | Adds overlay text; cannot replace existing embedded text; built-in font may not support Odia | Pending |
| 7 | Pro Passport Photo Maker | Each preset, photo count, A4 sheet dimensions | Center crop only; no AI background removal or official-compliance guarantee | Pending |
| 8 | Photo Resizer | px/mm/cm/in/%; ratio lock; JPG/PNG/WEBP export | Browser canvas size limits apply | Pending |
| 9 | Photo Compressor | Preset/custom KB; verify resulting file size and clarity | Target size is best-effort; exact target is not guaranteed | Pending |
| 10 | Signature Resizer | Dimensions, white background, size limit | Target size may be unreachable at chosen dimensions | Pending |
| 11 | Job Application Photo & Sign | Separate photo/sign inputs, dimensions, KB limits, both downloads | JPEG output; user must confirm application-specific requirements | Pending |
| 12 | PDF Compressor | Compare original/output size and reopen output | Structural re-save only; already-compressed PDFs may not shrink | Pending |
| 13 | PDF Editor | Add text/line/highlight and export | Annotation overlay only; no secure redaction or editing existing text | Pending |
| 14 | Merge PDF | Merge 2+ PDFs and verify page order | Password-protected or damaged PDFs may fail | Pending |
| 15 | Split PDF | Extract a single page and a page range | Check range validation and resulting page order | Pending |
| 16 | Delete PDF Pages | Delete one and multiple pages; verify remaining pages | Check invalid/empty selection handling | Pending |
| 17 | Rotate PDF | Rotate one page and all pages; verify orientation | Confirm rotation values persist after reopening | Pending |
| 18 | Pic to PDF Converter | JPG/PNG inputs, multiple images, page order | Large images may use substantial browser memory | Pending |
| 19 | PDF to Pic Converter | Multi-page PDF, PNG/JPG, ZIP download | Scanned pages are rendered; resolution depends on chosen setting | Pending |
| 20 | Image Format Converter | JPG/PNG/WEBP conversions and transparent PNG handling | JPG output uses a white background | Pending |
| 21 | Words to PDF | Multi-page text, long lines, blank lines, page breaks | Built-in font may not support Odia/non-Latin scripts | Pending |
| 22 | PDF to Words / Text Extractor | Selectable-text PDF and scanned PDF | Text extraction only; no OCR | Pending |
| 23 | QR Code Generator | Text, URL, phone and UPI payloads; PNG download | QR encodes supplied text; it does not validate payment or ownership | Pending |
| 24 | Text Case Converter | Upper/lower/title/sentence and copy actions | Case conversion may vary for language-specific casing | Pending |

## Latest source review — 10 Dec 2026

- [x] Rechecked all 16 JavaScript files for syntax errors.
- [x] Rechecked static element lookups against the HTML: no missing IDs.
- [x] Rechecked HTML IDs: no duplicates.
- [x] Rechecked the 24 launcher entries and all 24 workspace targets.
- [x] Fixed Signature Resizer so its aspect-ratio checkbox controls whether the image is fitted proportionally or stretched to exact dimensions.
- [x] Fixed stale/invalid file selections in Photo Resizer, Photo Compressor, Signature Resizer, Passport Photo Maker and Image Format Converter so an earlier file cannot be processed accidentally after a failed selection.\n- [x] Photo Resizer now preserves the selected dimensions when switching measurement units or DPI instead of resetting to the source image size.\n- [x] Job Application Photo & Sign now clears previous selections and releases their object URLs when either input is cleared or replaced by an invalid file.\n- [x] Signature Resizer now catches canvas/export errors and restores its button state instead of leaving an unhandled async failure.
- [x] PDF tools now show a clear recovery message when required PDF/ZIP CDN libraries are unavailable instead of silently doing nothing.\n- [x] Signature Inspector, PDF Text Editor Pro and PDF-to-Image Converter now reject non-PDF selections before processing.
- [x] PDF-to-Text Extractor now validates the selected file type and reports a clear message if PDF.js fails to load.\n- [x] Text Case Converter now handles browsers without Clipboard API by giving a manual-copy fallback instead of throwing.\n- [x] Easy Card validates selected artwork type/size and reports a missing PDF library; Corp Tools validates image type/size, clears stale selections, checks integer crop bounds, limits the A4 grid to 9 copies, and handles canvas/PDF export errors.\n- [x] Aadhaar print-layout tool validates page input and reports missing PDF libraries.\n- [x] Image Format Converter now handles unavailable canvas and unsupported browser export formats; QR generation resets stale download state before each attempt.\n- [x] Corrected escaped MIME-type regexes in Easy Card and Corp Tools so JPG/PNG/WEBP validation parses and matches correctly.\n- [x] Passport Photo Maker validates the selected photo count and photo dimensions, and prevents an A4 sheet layout from exceeding page width or height.
- [x] Fixed over-escaped regular expressions in AgriStack PDF text extraction and field validation; the extraction patterns now use digit, whitespace and non-digit classes as intended.
- [x] Exercised the corrected AgriStack extraction patterns against synthetic mobile, Aadhaar, Farmer ID, name and land-area strings (5/5 pattern checks passed).\n- [ ] Run real browser processing tests with synthetic/redacted samples; source checks do not prove that CDN libraries, previews, downloads or PDF output work in a browser.

- [x] Photo Resizer, Passport Photo Maker, Signature Resizer and Job Application Photo & Sign ignore stale asynchronous image loads after a file is replaced or cleared, and release stale object URLs.
- [x] PDF file inputs are temporarily locked during processing in Merge, Split, Delete Pages, Rotate, PDF Editor, PDF Compressor, Pic to PDF, PDF to Pic, Signature Inspector and PDF Text Editor Pro; they unlock again after success or failure.
- [x] Re-ran source QA after these fixes: all 16 JavaScript files parse, no missing static HTML IDs, no duplicate HTML IDs, and all 24 catalogue entries remain present.

- [x] Image Format Converter and PDF-to-Text Extractor temporarily lock their file inputs during processing and restore the controls after completion or errors.

- [x] Card tools now validate the Aadhaar PDF size/type, lock PDF/image inputs during export, and ignore stale Corp Tools image loads; AgriStack now limits PDF parsing to 50 MB / 200 pages and validates optional photo format/size.

- [x] Words to PDF validates text length and font-size bounds, wraps long titles, enforces a 100-page limit, and restores its button state after export errors.

- [x] Photo Resizer, Photo Compressor, Signature Resizer, Passport Photo Maker, Job Application Photo & Sign and Image Format Converter reject decoded images above 50 megapixels before canvas processing.

- [x] Tool Studio launcher opens one workspace at a time, exposes aria-controls/expanded state, and synchronizes close-button state; reduced-motion preference is respected.
- [x] Tool Studio CSS adds keyboard focus indicators, clearer file-picker controls, mobile form spacing, textarea styling, and readable status wrapping.
- [x] PDF page rendering is capped at 30 megapixels per output page; Pic to PDF checks decoded image dimensions (50 MP) and supports WebP conversion without requiring createImageBitmap.
- [x] Merge PDF is capped at 500 combined pages; Split, Delete Pages, Rotate, PDF Editor, PDF Compressor, PDF Text Editor Pro and Signature Inspector reject PDFs over 500 pages.

- [x] Photo Resizer export is capped at 50 megapixels; card-tool image decoding is capped at 50 megapixels and card PDF page rendering at 30 megapixels.

## Safety and privacy checks

- Use synthetic or fully redacted sample files during QA; do not place real Aadhaar, Farmer ID, phone, or other personal details in screenshots or test reports.
- Keep identity-document processing local in the browser. Do not add external identity lookup or verification APIs.
- Never describe a generated print layout as an official government-issued or verified identity card.
- Keep admin pricing/enable-disable controls out of scope until database-backed authorization and server-side enforcement are implemented.

## Release gate

Do not deploy or merge to the default branch until all browser acceptance items are checked, critical issues are fixed, and the owner explicitly approves release.
