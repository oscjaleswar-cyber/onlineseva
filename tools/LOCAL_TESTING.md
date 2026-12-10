# Test Tools Studio locally — no deployment

This guide tests the feature branch without publishing it to Netlify or changing the live website.

## 1. Get the branch files

1. Open the GitHub repository: `oscjaleswar-cyber/onlineseva`.
2. Select branch `feature/tools-center-photo-resizer` from the branch selector.
3. Use **Code → Download ZIP** and extract the ZIP on the Windows computer.
4. Keep the extracted folder structure unchanged.

## 2. Start a local web server

1. Open the extracted repository folder in File Explorer (the folder containing the `tools` directory).
2. Click the address bar, type `cmd`, and press Enter.
3. Run:

```bat
py -m http.server 8000
```

If `py` is unavailable, try:

```bat
python -m http.server 8000
```

4. Keep the Command Prompt window open.
5. Open `http://localhost:8000/tools/` in Chrome.

This serves only the extracted local files. It does not deploy or modify the live website. Internet access is still needed for the external PDF/image libraries loaded from CDNs.

## 3. Safe test files

Use synthetic images and PDFs or fully redacted samples only. Do not use real Aadhaar numbers, Farmer IDs, phone numbers, signatures, or customer documents in screenshots or test reports.

Suggested tests:
- Photo tools: a test JPG, PNG and WEBP; try both valid and invalid selections.
- PDF tools: a harmless 2–3 page sample PDF with selectable text.
- Card tools: synthetic front/back images and a redacted sample PDF.
- QR: use a test URL or dummy text, not a real payment request.
- AgriStack: use synthetic field labels and dummy values; confirm extracted fields can be corrected manually.

## 4. Browser test record

For each tool, check:
- The tool opens from the 24-tool catalogue.
- Valid input is accepted and invalid input produces a readable error.
- Preview/status updates correctly.
- The downloaded output opens and has the expected dimensions/pages/content.
- The tool still works after selecting a different file.
- The layout remains usable at a narrow/mobile viewport.
- Chrome DevTools Console has no uncaught errors.

The detailed acceptance cases are in `tools/QA_CHECKLIST.md`.

## 5. Stop the local server

Return to the Command Prompt window and press `Ctrl+C`.

## Important

Do not use **Deploy**, merge this branch, or copy these files over the live site during testing. Release remains blocked until browser acceptance is complete and the owner explicitly approves deployment.
