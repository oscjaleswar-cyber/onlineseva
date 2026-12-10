# Tools Studio (isolated feature branch)

This folder is an isolated workspace for the 24 document/photo tools requested for Online Solution.

## Current implementation
- `index.html`: responsive Tools Studio catalogue and Photo Resizer workspace.
- `css/tools.css`: independent styles; does not modify the main website stylesheet.
- `js/tools.js`: catalogue filtering and browser-based Photo Resizer.
- `data/tools.json`: 24-item status manifest.

Only Photo Resizer is currently implemented. The other 23 tools are marked planned and must not be presented as working until implemented and tested.

## Photo Resizer features
- JPG, PNG and WEBP input.
- Pixel, mm, cm, inch and percentage dimensions.
- Aspect-ratio lock.
- DPI-based physical-unit conversion.
- JPG, PNG and WEBP export.
- Browser-side processing; no upload endpoint is used.
- Photo Compressor: target-size JPG/WEBP compression with repeated quality and dimension adjustment; target size is best-effort, not guaranteed.
- Signature Resizer: fit an image into chosen dimensions with a white background and file-size target.
- Passport Photo Maker: center-crop common sizes and create a 300-DPI A4 print sheet; no AI background removal.

## Safety and correctness notes
- No paid API or external processing API is used by the current Photo Resizer.
- Digital signature verification must rely on real cryptographic signature validation and a trusted certificate chain. A decorative green tick must never be used as proof of validity.
- Aadhaar and Farmer ID workflows must use user-provided documents only and must not imply official verification or bypass protected services.
- Do not add secret keys or service-role credentials to frontend files.
- Admin pricing and enable/disable controls require database-backed authorization and server-side enforcement before being considered production-ready.
- Existing authentication and admin/customer portal files have not been modified by this feature branch.
- Do not deploy until all requested tools, integrations, permissions, tests and the final review are complete.
