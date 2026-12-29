# 15: HEIC photos

**What to build:** I choose the HEIC photos my phone makes, in any browser, and they scan like a JPEG. The web app carries a decoder for the browsers that cannot open HEIC, loaded only when such a file is chosen. The desktop app carries none, since its web view opens HEIC by itself. Settings names the decoder and its licence in the web app.

Spec: `../spec.md` (Making a photo ready; user stories 26 and 32; Known limits). Facts: `../research-2.md` (sections 2 and 4). The package is `libheif-js`; add it with pnpm, and ask the user first if another package turns out to be needed.

**Blocked by:** 11 (and through it 07, whose dialog gets the line on the decoder). Ticket 08 also changes `package.json` and `pnpm-lock.yaml`: merge one after the other.

**Status:** ready-for-agent

- [ ] A file is recognised as HEIC by the `ftyp` box and its brands in its first bytes, also with a wrong or missing type and with the ending `.jpg`; a file with the brand `mif1` alone that is an AVIF is not taken for HEIC
- [ ] The file chooser of ticket 11 lets a `.heic` and a `.heif` file be chosen in Chrome, Firefox and Safari; if `image/*` does not, the two endings are added to `accept`
- [ ] Where the browser opens the file by itself (Safari, the desktop app), the decoder is not loaded
- [ ] Where it does not (Chrome, Firefox), the decoder is loaded as a chunk of its own on the first HEIC and the photo comes out upright, turned once
- [ ] The decoding does not freeze the page: the running state shows and Stop works meanwhile
- [ ] A HEIC that cannot be decoded fails that receipt with a sentence that says so. Other receipts are not touched
- [ ] The desktop build holds no decoder code. In the web build the decoder is in no file that the page asks for until a HEIC is chosen
- [ ] The decoder's files are in the service worker's list (they match the glob of today and are under its size limit; the build fails the check when one is not), so a HEIC also opens later without a connection to the app's own site. Every install downloads them once, in the background
- [ ] In the web build the dialog of the scanning endpoint says "Photos in HEIC are opened with libheif, under the licence LGPL-3.0", with the way to the licence's text; the desktop build does not show the line
- [ ] The decoder ships unchanged, as a file of its own
- [ ] Tests: pure, for recognising a HEIC from first bytes; one end-to-end test in Chrome scans a small HEIC made for the test (not a photo from `docs/receipts/`)
- [ ] This ticket adds the helper in `e2e/` that answers as an endpoint and sets it in Settings; ticket 18 reuses it
- [ ] Done by hand and written under `## Answer`: one real phone photo in Chrome, Firefox, Safari and the desktop app
