# 15: HEIC photos

**What to build:** I choose the HEIC photos my phone makes, in any browser, and they scan like a JPEG. The web app carries a decoder for the browsers that cannot open HEIC, loaded only when such a file is chosen. The desktop app carries none, since its web view opens HEIC by itself. Settings names the decoder and its licence in the web app.

Spec: `../spec.md` (Making a photo ready; user stories 26 and 32; Known limits). Facts: `../research-2.md` (sections 2 and 4). The package is `libheif-js`; add it with pnpm, and ask the user first if another package turns out to be needed.

**Blocked by:** 11 (and through it 07, whose dialog gets the line on the decoder). Ticket 08 also changes `package.json` and `pnpm-lock.yaml`: merge one after the other.

**Status:** resolved

- [x] A file is recognised as HEIC by the `ftyp` box and its brands in its first bytes, also with a wrong or missing type and with the ending `.jpg`; a file with the brand `mif1` alone that is an AVIF is not taken for HEIC
- [ ] The file chooser of ticket 11 lets a `.heic` and a `.heif` file be chosen in Chrome, Firefox and Safari; if `image/*` does not, the two endings are added to `accept`
- [ ] Where the browser opens the file by itself (Safari, the desktop app), the decoder is not loaded
- [x] Where it does not (Chrome, Firefox), the decoder is loaded as a chunk of its own on the first HEIC and the photo comes out upright, turned once
- [x] The decoding does not freeze the page: the running state shows and Stop works meanwhile
- [x] A HEIC that cannot be decoded fails that receipt with a sentence that says so. Other receipts are not touched
- [x] The desktop build holds no decoder code. In the web build the decoder is in no file that the page asks for until a HEIC is chosen
- [x] The decoder's files are in the service worker's list (they match the glob of today and are under its size limit; the build fails the check when one is not), so a HEIC also opens later without a connection to the app's own site. Every install downloads them once, in the background
- [x] In the web build the dialog of the scanning endpoint says "Photos in HEIC are opened with libheif, under the licence LGPL-3.0", with the way to the licence's text; the desktop build does not show the line
- [x] The decoder ships unchanged, as a file of its own
- [x] Tests: pure, for recognising a HEIC from first bytes; one end-to-end test in Chrome scans a small HEIC made for the test (not a photo from `docs/receipts/`)
- [x] This ticket adds the helper in `e2e/` that answers as an endpoint and sets it in Settings; ticket 18 reuses it
- [ ] Done by hand and written under `## Answer`: one real phone photo in Chrome, Firefox, Safari and the desktop app

## Answer

- `showablePhoto(file)` is what `scanning` exports for an `<img>`: a promise of a `Blob`, which is the file itself or an upright JPEG in full size. A file is decoded once, whoever asks, and the result is let go with the `File`. It rejects when a HEIC cannot be decoded, and a later call tries again. The caller makes and revokes the object URL. `makePhotoReady` draws from it.
- `logic/is-heic.ts` reads the brands. The browser is asked first with `createImageBitmap`; only when it refuses does `utils/decode-heic.ts` start `utils/heic-worker.ts`, one worker for each photo, which ends after it.
- `libheif-js` 1.23.7 is copied as it is (`cmp` with the package says the same): 2.0 MB, as `assets/libheif-bundle-….mjs`.
- The desktop build has none of it. This holds only because `showable-photo.ts` reads `import.meta.env.MODE` itself and imports the decoder dynamically: with `isDesktopApp` the build still copied the decoder.
- `e2e/endpoint.ts` has the fixture `endpoint` (`reading` is what the model answers, `scans` is what was asked) and `setEndpoint(page, endpoint)`. `e2e/turned-photo.heic` is a made-up picture of four colours, with the turn in the HEIC and in its EXIF data. The test scans it with the app's own site stopped, so the decoder comes from the service worker.

Deviations:

- The glob of the service worker did not match the decoder, whose ending is `.mjs`. `mjs` was added to it, and to the types of the e2e server. A host must serve `.mjs` as JavaScript, or the browser refuses it. Not checked on Cloudflare Pages.
- A HEIC that cannot be decoded gives the sentence of ticket 11, "The file could not be opened as a photo." Seen in Chrome with a cut-off file. No second sentence was made.
- The licence is a file of the web build, `/libheif-licence.txt`, which the line in the dialog links to (added after the ticket). It is an unchanged copy of `libheif-wasm/LICENSE` in the package, which holds the texts of the LGPL and the GPL. The `LICENSE` at the top of the package holds only the LGPL. `txt` was added to the glob of the service worker, so it also opens offline. The file is made by the build, so with `pnpm dev` the link opens the app instead.
- Stop drops the scan at once, but the worker finishes its photo first.

By hand, with one photo of the user (5712 by 4284) and a faked endpoint on this computer, headless. Only sizes and times were looked at, not the picture:

| | Chrome | Playwright's WebKit |
|---|---|---|
| Decoder loaded | yes | no |
| Sent | 1536 by 2048 | 1536 by 2048 |
| From choosing to the proposal | 1.4 s | 0.6 s |
| Longest time the page did not answer | 0.16 s | 0.29 s |
| Stop right after choosing | 0.04 s, nothing sent | 0.6 s; the request had gone out already |

Not ticked, for the user:

1. `pnpm build && pnpm preview`, and open the address in Chrome, Firefox and Safari. Set an endpoint in Settings.
2. `prefix f`: in the file chooser a `.heic` and a `.heif` file can be chosen, not grey. If one is grey, add `,.heic,.heif` to `accept` in `choose-photos.ts`.
3. Scan one phone photo in each. In the developer tools, Network: `libheif-bundle` is asked for in Firefox and Chrome, and not in Safari.
4. `pnpm desktop:build`, open the app, and scan the same photo. The dialog of the endpoint has no line on libheif.

Firefox was not run at all: it is not on this Mac.
