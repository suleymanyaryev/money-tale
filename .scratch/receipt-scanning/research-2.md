# Receipt scanning: research on HTTP from Rust, HEIC, zip archives and EXIF rotation

Done on 2026-12-30 for `.scratch/receipt-scanning/spec.md`. This file reports facts and trade-offs. It decides nothing.

How to read the sources:

- **docs**: read in the owner's own docs or spec on 2026-12-30. The URL is beside the claim.
- **source**: read in the owner's own source code or published package (npm tarball, crates.io crate) on 2026-12-30.
- **data**: read in caniuse's data file or in MDN's browser-compat-data 8.1.14 (2026-12-17).
- **observed**: seen on this Mac on 2026-12-30 (macOS 26.7.1, Chrome 159 headless, a bare `WKWebView` started from a Swift script, which is the engine Tauri uses on macOS). How each test was made is in section 5.
- **repo**: read in this repo.
- **reasoning**: my own conclusion from the facts beside it. Not a source.

Nothing here is legal advice. The licence parts quote the licence text and say what it asks.

## Summary

**1. HTTP from the Rust core**

- `tauri-plugin-http` and `@tauri-apps/plugin-http` are at **2.10.0** (2026-11-30). The page imports a `fetch` with the web's signature. It takes a `Request`, headers and an `AbortSignal`, and returns a real `Response` (source).
- **The response body is a stream.** `response.body` is a `ReadableStream`, and each read is one chunk from Rust. Streaming was added in **2.4.0** and fixed in 2.4.1, 2.4.2 and 2.4.4. Before 2.4.0 the body came whole (source: the crate's changelog). The request body is not streamed: it is read whole and sent in one message.
- The scope is a list of URL patterns in the capability file. **`https://*` allows only the default port 443.** `https://*:*` allows every HTTPS host on every port. `http://localhost:*` and `http://127.0.0.1:*` work as written. `http://[::1]:*` does not parse (observed, with the plugin's own parse function).
- A scope can be added at run time with `app.add_capability(...)` from Rust. Nothing saves it across a restart: `persisted-scope` saves file and asset scopes only (docs).
- **The plugin always sends an `Origin` header** with the page's origin (`tauri://localhost` in the built app, `http://localhost:5183` in dev). The page cannot change or remove it unless the Cargo feature `unsafe-headers` is on (source). `User-Agent` can be set by the page. If it is not, it is `tauri-plugin-http/2.10.0`.
- An own command with `reqwest` and a `Channel` sends no `Origin`, needs no capability entry by default, and puts the URL check in Rust. It is more code: the plugin's own fetch code is about 970 lines with tests (source).
- Security: without the option `scopeRedirects` (added in 2.7.0, off by default) a server on an allowed URL can redirect the call to any URL, also `localhost` (source).

**2. HEIC**

- Only Safari decodes HEIC: Safari 17.0 and iOS 17.0 and later. Chrome (to 162) and Firefox (to 165) do not (data: caniuse).
- A `WKWebView` on macOS 26.7.1 decodes HEIC in `<img>`, `createImageBitmap` and canvas, upright (observed). Chrome 159 fails on all three (observed).
- Every decoder found is a build of **libheif (LGPL-3.0) with libde265 (LGPL-3.0)**. None found contains x265 (GPL). `libheif-js` 1.23.7 and `heic-to` 1.6.7 are current and both returned upright pixels, also in a worker (observed). `heic2any` is from 2023 and gave no answer in the test (observed).
- Size: about 0.72 MB gzipped for `libheif-js` with wasm, about 0.78 MB gzipped for `heic-to` (asm.js).
- This repo names no licence (`"private": true`, no `license` field, no `LICENSE` file) (repo). LGPL-3.0 does not ask the app to be open. It asks for a notice, the licence texts, and that the user can swap in a changed library.

**3. Zip**

- `client-zip` 2.6.0 (MIT, 3.2 kB gzipped) writes a zip as a stream and cannot read one. `fflate` 0.8.4 (MIT) and `@zip.js/zip.js` 2.31.0 (BSD-3-Clause) write as a stream and read. `jszip` 3.10.2 holds the result in memory. The Compression Streams API has no zip container.
- Writing a large file without memory: Chrome has `showSaveFilePicker`. Safari and Firefox do not (data). In the Tauri webview `showSaveFilePicker` is undefined (observed), and the fs plugin's `writeFile` takes a `ReadableStream` and writes chunk by chunk (source).

**4. EXIF rotation**

- `createImageBitmap(blob)` with no options, `<img>` and `drawImage` all gave upright pixels for a JPEG with EXIF orientation 6 in Chrome 159 and in `WKWebView` (observed). The spec's default is `imageOrientation: "from-image"` (docs). Firefox was not tested. MDN's data says Firefox has `from-image` from 111.
- A HEIC with a rotation came upright in `WKWebView` and from libheif, and was not rotated twice (observed).

## 1. Tauri 2 HTTP from the Rust core

### 1.1 The plugin and its `fetch`

- Versions: crate `tauri-plugin-http` 2.10.0, published 2026-11-30 (data: https://crates.io/api/v1/crates/tauri-plugin-http). Package `@tauri-apps/plugin-http` 2.10.0, published 2026-11-30, licence MIT OR Apache-2.0, one dependency `@tauri-apps/api` (data: https://registry.npmjs.org/@tauri-apps/plugin-http). A `3.0.0-alpha.3` exists (2026-10-14).
- Setup: `cargo add tauri-plugin-http`, `.plugin(tauri_plugin_http::init())`, and the npm package (docs: https://v2.tauri.app/plugin/http-client/).
- Signature: `fetch(input, init)`. `input` is a URL, a string or a `Request`. `init` is the web's `RequestInit` plus `maxRedirections`, `connectTimeout`, `proxy` and `danger`. It builds `new Request(input, init)` in the page and returns `new Response(body, { status, statusText })` with `url` and `headers` set (source: `dist-js/index.js` in the npm package 2.10.0).
- `AbortSignal`: read from the `Request`. An abort cancels the request in Rust (`fetch_cancel`) and errors the body stream (`fetch_cancel_body`). 2.10.0 fixed "request cancellation, including signals supplied through `Request` objects" (source: `CHANGELOG.md` in the crate).
- Differences from the web's `fetch` (source, same files):
  - Not subject to CORS. No preflight is sent.
  - The request body is read whole into memory, then sent to Rust in one message. No upload streaming.
  - `set-cookie` is readable in `response.headers`.
  - An abort rejects with `Error("Request cancelled")`, not with an `AbortError`.
  - A status outside 200 to 599 is an error.
  - Only `http:`, `https:` and `data:` URLs. A `data:` URL is answered in Rust and is **not** checked against the scope.
  - With the default feature `cookies`, cookies are kept in a jar and saved to a `.cookies` file in the app's cache folder (source: `src/lib.rs`).
  - Navigation or a page reload cancels all open requests (source: `src/lib.rs`).

### 1.2 Streaming the response

- The body is a `ReadableStream`. Each `pull` calls the command `fetch_read_body`, which awaits `reqwest`'s `body.chunk()` and returns that chunk. So one network chunk is one IPC round trip (source: `dist-js/index.js`, `src/commands.rs`).
- History (source: `CHANGELOG.md` in the crate):
  - 2.4.0: "Add stream support for HTTP stream responses."
  - 2.4.1: "Fix `fetch` blocking until the whole response is read even if it was a streaming response."
  - 2.4.2: fix for closing the stream twice.
  - 2.4.4: "Fix aborting a request in the middle of a streaming response."
  - 2.5.6: frees the resource when `ReadableStream.cancel` is called.
  - 2.8.x: `fetch_send` frees the request's resources.
- The docs page does not mention streaming (docs: https://v2.tauri.app/plugin/http-client/).
- Not tested here with a real server-sent-events reply.

### 1.3 The scope

- The default permission `http:default` allows the five commands (`fetch`, `fetch-cancel`, `fetch-send`, `fetch-read-body`, `fetch-cancel-body`) and **no URL** (source: `permissions/default.toml`).
- The docs' example (docs: https://v2.tauri.app/plugin/http-client/):

  ```json
  {
    "identifier": "http:default",
    "allow": [{ "url": "https://*.tauri.app" }],
    "deny": [{ "url": "https://private.tauri.app" }]
  }
  ```

- An entry is a string or `{ "url": "..." }`. It is parsed as a URLPattern (crate `urlpattern` 0.6). An empty path, query or hash becomes `*`. Deny wins over allow (source: `src/scope.rs`).
- The docs do not explain the pattern syntax. I ran the plugin's own `parse_url_pattern` function in a small Rust program (observed):

| Pattern | Allows | Does not allow |
| --- | --- | --- |
| `https://*` | any HTTPS host on port 443, also `https://192.168.1.10`, `https://localhost` | `https://host:8443`, any `http:` |
| `https://*:*` | any HTTPS host on any port | any `http:` |
| `http://localhost:*` | `http://localhost` on any port, also port 80 | `127.0.0.1`, `localhost.evil.com`, `https:` |
| `http://127.0.0.1:*` | `http://127.0.0.1` on any port | `localhost`, `[::1]` |
| `http://localhost` | port 80 only | `http://localhost:11434` |
| `http://[::1]:*` | does not parse: `Tokenizer(InvalidName, 1)` | |
| `http://*:*` | every HTTP host and port, also `169.254.169.254` | `https:` |

- So "any HTTPS URL a user types, plus local HTTP" is:

  ```json
  {
    "identifier": "http:default",
    "allow": [
      { "url": "https://*:*" },
      { "url": "http://localhost:*" },
      { "url": "http://127.0.0.1:*" }
    ]
  }
  ```

  A user who types `http://[::1]:11434` or a LAN address such as `http://192.168.1.20:11434` is refused by this scope.

### 1.4 A scope granted at run time

- `tauri` has `Manager::add_capability`, behind the feature `dynamic-acl`, which is in tauri's default features (source: `tauri-2.13.1/Cargo.toml`; docs: https://docs.rs/tauri/latest/tauri/trait.Manager.html).
- `tauri::ipc::CapabilityBuilder` has `.window(label)` and `.permission_scoped(permission, allowed, denied)` (docs: https://docs.rs/tauri/latest/tauri/ipc/struct.CapabilityBuilder.html). The docs give no example with a scope.
- It is a Rust call. The page would need an own command that takes the typed origin and adds the capability (reasoning). That command is itself callable by the page, so a page that is taken over can add any origin (reasoning).
- Nothing saves it. `tauri-plugin-persisted-scope` says: "Save filesystem and asset scopes and restore them when the app is reopened" (docs: https://raw.githubusercontent.com/tauri-apps/plugins-workspace/v2/plugins/persisted-scope/README.md). So the capability must be added again at each start.
- I found no call that removes a capability. Not verified.
- Not tested: that a capability added this way is honoured by the http plugin.

### 1.5 Headers

From the source (`src/commands.rs`, 2.10.0):

- **Dropped unless `unsafe-headers` is on**: `Accept-Charset`, `Accept-Encoding`, `Access-Control-Request-Headers`, `Access-Control-Request-Method`, `Connection`, `Content-Length`, `Cookie`, `Date`, `DNT`, `Expect`, `Host`, `Origin`, `Referer`, `Set-Cookie`, `TE`, `Trailer`, `Transfer-Encoding`, `Upgrade`, `Via`, and every `Proxy-*` and `Sec-*`. In a debug build a warning is printed.
- **`User-Agent`**: not in that list, so the page's value is sent. With none, the plugin sends `tauri-plugin-http/2.10.0`.
- **`Origin`**: without `unsafe-headers` the plugin **always adds** the page's origin. For a `tauri:` page it is `tauri://localhost`, else the URL's origin. With `unsafe-headers`, the page's own `Origin` is kept, and an empty `Origin` removes the header.
- **`Host`**: dropped. `reqwest` sets it from the URL.
- `Authorization`, `x-api-key`, `anthropic-version`, `Content-Type` are not in the list and pass.

The feature `unsafe-headers` (docs: "Forbidden request headers are ignored by default. To use them you must enable the `unsafe-headers` feature flag", https://v2.tauri.app/plugin/http-client/):

- It lets the page set every header above.
- Risk (reasoning): the page, or a script injected into it, can then send a forged `Host`, `Origin`, `Referer` or `Cookie` to any URL in the scope. The docs name no risk.

Can the `Origin` make an endpoint treat the call as a browser call?

- Ollama checks the origin against a list. The list has `http://localhost`, `http://127.0.0.1`, `http://0.0.0.0` with any port, and `tauri://*`, `app://*`, `file://*` (source: https://raw.githubusercontent.com/ollama/ollama/main/envconfig/config.go). So both the built app's and the dev app's origin are on Ollama's default list.
- Anthropic: a call with an invalid key answered the same 401 with no `Origin`, with `Origin: tauri://localhost` and with `Origin: http://localhost:5183` (observed with curl). This does not show what a valid key gets. `research.md` records that Anthropic needs `anthropic-dangerous-direct-browser-access: true` from a browser. Whether an `Origin` header alone triggers that rule is **not verified**.
- LM Studio and the other providers: not verified.

### 1.6 The alternative: an own command with `reqwest` and a `Channel`

What it needs:

- `reqwest` as a direct dependency. It is not in `src-tauri/Cargo.lock` today (repo). The plugin also re-exports it as `tauri_plugin_http::reqwest` (source: `src/lib.rs`).
- A command such as `async fn ai_request(url, method, headers, body, on_chunk: tauri::ipc::Channel<...>)`, registered with `invoke_handler`. Tauri's docs: "Channels are designed to be fast and deliver ordered data", and events are "not designed for low latency or high throughput situations" (docs: https://v2.tauri.app/develop/calling-frontend/).
- A way to cancel (a second command, or a handle kept per request), a way to send status and headers before the chunks, and error mapping (reasoning).
- The URL check written in Rust: scheme, host, redirects.
- On the page: a small wrapper that turns the channel into a `ReadableStream` or an async iterator, if the same reading code is to serve both the browser and the desktop app (reasoning).

Capability file: "all commands that you registered in your app (using the `tauri::Builder::invoke_handler` function) are allowed" by default. To limit them, the docs say "consider using `AppManifest::commands`" in `build.rs` (docs: https://v2.tauri.app/security/capabilities/). `src-tauri/build.rs` is the plain `tauri_build::build()` today (repo), so an own command would need no entry.

| | Plugin | Own command |
| --- | --- | --- |
| Rust code | one line (`.plugin(...)`) | not measured. The plugin's `commands.rs` is 974 lines with tests, for more features than needed here |
| Page code | `import { fetch }`, the same reading code as the browser | an `invoke` wrapper and a channel-to-stream adapter |
| Capability file | `http:default` with `allow` URL patterns | nothing by default |
| Where the URL rule lives | patterns in JSON, checked by the plugin | own Rust code |
| `Origin` header | always sent, unless `unsafe-headers` | not sent unless written |
| `User-Agent` | `tauri-plugin-http/2.10.0` or the page's | whatever the code sets |
| Abort, redirects, cookies, proxy | built in | to be written, or left out |
| Cookie jar on disk | yes by default (feature `cookies`) | no |
| Maintained by | Tauri | this repo |

### 1.7 Security: a page that asks Rust to call any URL

- Tauri's docs say capabilities "Minimize impact of frontend compromise" and do not protect against "Too lax scopes and configuration" (docs: https://v2.tauri.app/security/capabilities/).
- The plugin's own text: the scope "forces you to restrict the URLs that can be accessed using glob patterns" (source: `dist-js/index.js`).
- Redirects: 2.7.0 added `plugins.http.scopeRedirects` in `tauri.conf.json`. Its changelog line: "Without it, a server on an allowed origin can redirect the request to any other origin - including `localhost` services, internal hosts and cloud metadata endpoints - and the plugin follows it, returning the response to the webview." It is off by default, "because it breaks applications that rely on being redirected outside of their configured scope" (source: `CHANGELOG.md`, `src/config.rs`).
- The plugin has no published security advisory. The plugins repo lists two, for fs and shell (docs: https://github.com/tauri-apps/plugins-workspace/security/advisories).
- With `https://*:*` the scope also allows HTTPS to private addresses, for example `https://192.168.1.10` (observed). A deny list can name hosts, but a pattern matches the typed host name, not the address it resolves to (reasoning).
- The app has no content security policy today (repo: `tauri.conf.json` has no `app.security`; also `research.md`). So the scope is the only limit on what an injected script could call through Rust (reasoning).
- Tauri's docs give no advice specific to server-side request forgery beyond the scope. Not found.

## 2. HEIC in the browser

### 2.1 Which engines decode HEIC

| Engine | `<img>` | `createImageBitmap` | Source |
| --- | --- | --- | --- |
| Safari, macOS | yes from 17.0 | yes on macOS 26.7.1 `WKWebView` | data: https://raw.githubusercontent.com/Fyrd/caniuse/main/features-json/heif.json; observed |
| Safari, iOS | yes from 17.0 | not tested | data: same |
| Chrome, Edge (to 162 / 159) | no | no in Chrome 159: "The source image could not be decoded" | data: same; observed |
| Chrome for Android (159) | no | not tested | data: same |
| Firefox (to 165) | no | not tested | data: same |
| `WKWebView` on macOS 26.7.1 | yes | yes, also with an empty blob type | observed |

- Safari 17 release notes: "Added support for HEIC/HEIF images." Safari 17 "is available for iOS 17, iPadOS 17, macOS Sonoma, macOS Ventura, and macOS Monterey" (docs: https://developer.apple.com/documentation/safari-release-notes/safari-17-release-notes).
- caniuse's note for Safari 11 to 16: "Was supported natively in macOS/iOS, but was not supported in Safari."
- Tauri's default minimum macOS is 10.13 (docs: https://schema.tauri.app/config/2, `minimumSystemVersion`). `tauri.conf.json` sets none (repo). Which macOS versions give a `WKWebView` that decodes HEIC is **not verified**. Only 26.7.1 was tested.
- `ImageDecoder` (WebCodecs): `ImageDecoder.isTypeSupported("image/heic")` is `false` in Chrome 159. `ImageDecoder` is undefined in the tested `WKWebView` (observed). MDN's data has it in Safari from 27.3.

### 2.2 A WebCodecs route

- `VideoDecoder.isConfigSupported({ codec: "hvc1.1.6.L93.B0" })` was `true` in Chrome 159 and in `WKWebView` on this Mac (observed). This is HEVC video decoding by the system. It depends on the machine.
- libheif's Emscripten build has an option `ENABLE_WEBCODECS`, off by default: "Webcodecs is not on by default b/c asyncify increases the binary size considerably" (source: https://raw.githubusercontent.com/strukturag/libheif/master/build-emscripten.sh). The README: "The "webcodecs" HEVC decoder can only be used in emscripten builds" (source: https://raw.githubusercontent.com/strukturag/libheif/master/README.md).
- I found no npm package that ships such a build. Not verified that none exists.

### 2.3 Decoder libraries

All sizes are of the files in the npm tarball, measured here with `gzip -9` (observed). "Upright" means: the test HEIC with a 90 degree rotation came back 32 by 64 with the right corner colour.

| Package | Last release | State | What ships | Size | Worker | Upright | Licence field |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `libheif-js` 1.23.7 | 2026-12-07 | active, follows libheif's versions | libheif 1.23.7 with libde265. Three builds: asm.js, wasm with a separate `.wasm`, wasm inlined in one `.mjs` | inlined `.mjs`: 2.04 MB, 721 kB gzipped. Split: 91 kB JS (29 kB gz) + 1.46 MB wasm (490 kB gz). asm.js: 3.2 MB, 782 kB gz | yes, in a module worker (observed) | yes (observed) | LGPL-3.0 |
| `heic-to` 1.6.7 | 2026-10-27 | active, follows libheif | libheif 1.23.7 with libde265 1.0.16, as asm.js (`USE_WASM=0`), inlined | 3.2 MB, 784 kB gz, per build | starts its own worker from a Blob. The `heic-to/next` build also runs inside a worker (observed) | yes (observed) | LGPL-3.0 |
| `heic-decode` 2.1.0 | 2025-07-04 | small wrapper | 6.6 kB of its own, depends on `libheif-js` | as `libheif-js` | not tested | not tested. It calls the same `image.display` | ISC for the wrapper |
| `heic2any` 0.0.4 | 2023-03-29 | repo last pushed 2024-04, 25 open issues | an old libheif build, inlined. Version not found | 1.35 MB, 338 kB gz | starts its own worker | **no answer after 5 s** for both test files in Chrome 159 (observed) | MIT |
| `elheif` 0.1.0 | 2024-06-13 | one release ever | "compiled from libheif, libde265 and kvazaar" (README), decoder and encoder | 1.54 MB, 583 kB gz | not tested | not tested | MIT |
| `@saschazar/wasm-heif` 2.0.0 | 2021-04-15 | stale | libheif with libde265, wasm | 120 kB JS + 466 kB wasm (181 kB gz) | not tested | not tested | MIT |

Sources: https://registry.npmjs.org/ for each name (dates, licence fields, sizes), the tarballs' READMEs and files, https://api.github.com/repos/ for the repo states.

More facts:

- **What the builds contain.** libheif's build script builds libde265 by default and nothing else: `ENABLE_LIBDE265=1`, `ENABLE_AOM=0`. It has no x265 step (source: `build-emscripten.sh`, link above). libheif's README: "install x265 ... if you want to use HEIF encoding, but note that x265 is GPL". The string `x265` is in none of the shipped files of `libheif-js`, `heic-to`, `heic2any` or `elheif`, and `de265` is in the first two (observed, a text search; weak proof).
- **Rotation.** libheif's decoder applies the file's rotation, crop and mirror by default: "Ignore geometric transformations like cropping, rotation, mirroring. Default: false (do not ignore)" (source: https://raw.githubusercontent.com/strukturag/libheif/master/libheif/api/libheif/heif_decoding.h). `get_width()` and `get_height()` gave the rotated size (observed).
- **Which image.** A HEIC can hold several images. `heic-to` picks the primary one (`is_primary()`); `heic-decode` and the `libheif-js` README example take `data[0]` (source: the packages).
- **Speed.** Loading `libheif-js` took about 25 to 36 ms and the tiny test image decoded in 10 to 21 ms (observed). A real 12-megapixel photo was not timed.
- **Lazy chunk with Vite.** The `.mjs` of `libheif-js` is one ES module with the wasm inside, with a default export that is a factory function (observed: `typeof default === "function"`, where the README shows it used as the library object). A dynamic `import()` of it from the page or from a module worker worked from a plain web server (observed). **Not built with Vite here**: this worktree has no `node_modules`.
- **`unsafe-eval`.** The default and `next` builds of `heic-to` contain `new Function`. Its `heic-to/csp` build does not, and the wasm builds of `libheif-js` do not (observed, text search). This matters only once the app has a content security policy. It has none today (repo).
- **Patents.** caniuse: "It is hard for browsers to support HEIC because it is complex and expensive to license", with a link to HEVC patent licensing. What that means for an app that ships a software HEVC decoder is not researched here.

### 2.4 The licences

- libheif: "The libheif is distributed under the terms of the GNU Lesser General Public License" (source: libheif README). The `LICENSE` in `libheif-js` is LGPL version 3.
- libde265: the library is under the LGPL (source: https://raw.githubusercontent.com/strukturag/libde265/master/README.md).
- x265: GPL. Not in any package above, as far as found.
- `heic2any`, `elheif` and `@saschazar/wasm-heif` say MIT for their own code, and contain the LGPL libraries. `elheif`'s README says so: "Also note the license for `libheif`, `libde265` and `kvazaar`." kvazaar's licence was not checked.

What LGPL-3.0 section 4 asks of an app that is shipped together with the library ("Combined Work"), quoted from the `LICENSE` file in `libheif-js`:

- The app's own terms must "effectively do not restrict modification of the portions of the Library contained in the Combined Work and reverse engineering for debugging such modifications".
- "a) Give prominent notice with each copy of the Combined Work that the Library is used in it and that the Library and its use are covered by this License."
- "b) Accompany the Combined Work with a copy of the GNU GPL and this license document."
- "c) For a Combined Work that displays copyright notices during execution, include the copyright notice for the Library among these notices".
- "d)" either "0) Convey the Minimal Corresponding Source ... and the Corresponding Application Code in a form suitable for, and under terms that permit, the user to recombine or relink the Application with a modified version of the Linked Version", or "1) Use a suitable shared library mechanism for linking with the Library", one that "uses at run time a copy of the Library already present on the user's computer system" and "will operate properly with a modified version of the Library that is interface-compatible".
- "e) Provide Installation Information", only where GPL section 6 would ask for it.

This repo: `package.json` has `"private": true` and no `license` field, and there is no `LICENSE` file (repo). So the repo grants no licence of its own.

What that means, as far as the text goes (reasoning, not legal advice):

- LGPL-3.0 does not ask that the app's own code be open or under the LGPL. I see no direct conflict with a repo that names no licence.
- It does ask for the notice, the two licence texts, and a way for the user to run the app with a changed copy of the library.
- **Hosted web app:** the decoder would be its own file, loaded at run time. Whether serving it to a browser is "conveying", and whether a separate chunk meets d), is a legal question. Not settled here.
- **Bundled desktop app:** the library is shipped inside the `.app`. That is conveying. A user who swaps the file inside a signed app breaks the signature. Whether that still meets d) and e) is a legal question. Not settled here.
- On macOS 26.7.1 the `WKWebView` decodes HEIC itself (observed). If the desktop app never loads the decoder there, the question is only whether the file is in the bundle.

### 2.5 Recognising a HEIC without a type

- A HEIF file starts with a `ftyp` box: 4 bytes size, the text `ftyp` at offset 4, the major brand at offset 8, a minor version at 12, then the list of compatible brands from offset 16 to the end of the box. The test file made by macOS starts `00 00 00 24 66 74 79 70 68 65 69 63`, then compatible brands `mif1 MiPr miaf MiHB heic` (observed).
- libheif reads the main brand from the first 12 bytes: "input data should be at least 12 bytes" (source: https://raw.githubusercontent.com/strukturag/libheif/master/libheif/api/libheif/heif_brands.h).
- Brands (source: same header, which cites ISO/IEC 23008-12:2022):
  - HEVC images: `heic` (Main), `heix` (Main 10), `heim`, `heis` (layered).
  - HEVC sequences: `hevc`, `hevx`, `hevm`, `hevs`.
  - Structural, no codec implied: `mif1`, `mif2`, `mif3`, `msf1`, `miaf`.
  - Other codecs in the same container: `avif`, `avis` (AV1), `vvic`, `vvis`, `evbi`, `evmi`, `jpeg`, `j2ki`, `avci`.
- IANA: the type may be `image/heic` "only if the file conforms to the requirements of the 'heic', 'heix', 'heim', or 'heis' brand, and contains at least one of those brands as a compatible brand". `image/heif` goes with `mif1` (docs: https://www.iana.org/assignments/media-types/image/heic).
- `heic-to` and `heic-decode` look only at the major brand, bytes 8 to 12, and accept `mif1`, `msf1`, `heic`, `heix`, `hevc`, `hevx` (source: the packages). A major brand `mif1` can also be an AVIF or another codec, so that check can say yes to a file that is not HEVC (reasoning from the brand list).
- `WKWebView` decoded the HEIC from a Blob with an empty type (observed). So native decoding does not depend on the type.

## 3. A zip archive in the browser

### 3.1 Libraries

Sizes measured from the npm tarballs with `gzip -9` (observed), unless marked as the README's own number.

| | `client-zip` 2.6.0 | `fflate` 0.8.4 | `@zip.js/zip.js` 2.31.0 | `jszip` 3.10.2 | Compression Streams API |
| --- | --- | --- | --- | --- | --- |
| Last release | 2026-12-03 | 2026-12-07 | 2026-12-28 | 2026-09-08 | built in |
| Licence | MIT | MIT | BSD-3-Clause | MIT OR GPL-3.0-or-later | none |
| Dependencies | none | none | none | 4 (`lie`, `pako`, `setimmediate`, `readable-stream`) | none |
| Size | 7.9 kB, 3.2 kB gz | README: 8 kB base, "an extra 3 kB" for zip, at most "about 33kB (12.5kB gzipped)". The whole ESM file is 96 kB unminified | `zip-core.min.js` 109 kB, 39 kB gz. Full build 216 kB, 92 kB gz | `jszip.min.js` 98 kB, 28 kB gz | 0 |
| Streaming write | yes. `makeZip()` returns a `ReadableStream`, `downloadZip()` a `Response` | yes. `Zip` with `ZipPassThrough` (store) or `ZipDeflate`, by callbacks | yes. `ZipWriter` on a `WritableStream` | `generateInternalStream`; `generateAsync` "hold the full result in memory" | no zip container. Only `deflate`, `deflate-raw`, `gzip` streams |
| Store without compressing | the default | `ZipPassThrough` or level 0 | level 0 | `STORE` | not applicable |
| Reading back | **no**: "It does *not* ... unzip existing archives" | yes. `unzip` (whole) and `Unzip` (streaming, chunks pushed in) | yes. `ZipReader` with a `BlobReader`, reads entries from a Blob | yes, `loadAsync`, in memory | no |
| Zip64 (over 4 GB) | yes, from version 2 | yes, in 0.8.4's changelog: "Add Zip64 write support to streaming/non-streaming APIs" | yes: "archives larger than 4GB with Zip64" | "ZIP64 files can be loaded, but only if the zip file is not "too big"" | not applicable |
| Workers | a `worker.js` for a service worker | async variants start workers | own web workers | no | not applicable |

Sources: https://registry.npmjs.org/ for each name, each tarball's README and changelog, and https://stuk.github.io/jszip/documentation/limitations.html for jszip.

- `client-zip`'s README on JPEGs: compressing is "a waste of CPU for files that are already compressed (images, video, PDF, Office documents)".
- `client-zip`'s README on memory: "My tests maxed out at 36.1 MB of RAM while processing nearly 6 GB" (in Deno; its own claim).
- `zip.js`'s README warns that declared sizes "are not verified before the entry is read", for archives from an untrusted source.
- The Compression Streams API is in Chrome 80, Firefox 113, Safari 16.4; `deflate-raw` in Chrome 103, Firefox 113, Safari 16.4 (data: MDN). A zip container also needs a CRC-32 per file and the directory records, which the API does not give (reasoning). `client-zip` is that code, and uses `CompressionStream("deflate-raw")` only when asked to compress (source: its README).
- Trade-off in short (reasoning): `client-zip` is the smallest and streams, but reading the archive back needs a second library or own code. `fflate` and `zip.js` do both. `zip.js` reads entries from a Blob without loading the whole archive. `jszip` holds the archive in memory.

### 3.2 Writing a large download without holding it in memory

| Where | Way | Holds it in memory? | Source |
| --- | --- | --- | --- |
| Chrome, Edge desktop | `showSaveFilePicker()` then `createWritable()`, and pipe the zip stream into it | no | data: MDN, Chrome 86. Present in Chrome 159 (observed) |
| Chrome Android | the same, from 132 | no | data: MDN |
| Safari, Firefox | no `showSaveFilePicker` | | data: MDN, `false` for both |
| Any browser | collect the stream in a `Blob`, then a link with `download` | in Chrome a large blob goes to disk: "paging old blobs to disk, or saving the new too-large blob straight to disk". The memory limit is 2 GB on 64-bit desktop. Safari and Firefox: not verified | docs: https://chromium.googlesource.com/chromium/src/+/HEAD/storage/browser/blob/README.md |
| Safari 26+, Firefox 111+, Chrome 86+ | write the zip into a file in the origin private file system (`createWritable`), then `getFile()` and a link with `download` | no while writing. The download of that file: not verified | data: MDN, `FileSystemFileHandle.createWritable` |
| Any browser with a service worker | answer a request with the zip stream. `client-zip` is built for this. "Safari could not download from a Service Worker until version 15.4"; "Firefox may kill a Service Worker that is still feeding a download" | no | source: `client-zip` README |
| Tauri webview | `save()` of the dialog plugin, then `writeFile(path, stream)` of the fs plugin | no. For a `ReadableStream` it opens the file and calls `file.write(chunk)` per chunk | source: `@tauri-apps/plugin-fs` 2.8.0 `dist-js/index.js` |

For the Tauri row:

- `showSaveFilePicker` is undefined in `WKWebView` (observed).
- `writeFile(path, data: Uint8Array | ReadableStream<Uint8Array>)` (source: `index.d.ts`). With a `Uint8Array` the whole file is one message.
- The capability file has `fs:allow-write-text-file` only, for fixed name patterns (repo). A binary write needs more. The docs list `fs:allow-write-file`, `fs:allow-open`, `fs:allow-write`, `fs:allow-create`, `fs:allow-read-file`, each "without any pre-configured scope" (docs: https://v2.tauri.app/plugin/file-system/). Which exact set a streamed `writeFile` needs (`open`, `write`, and closing the handle) is **not verified**.
- The capability's own description says a path chosen in a system window gives the app the right to it (repo). So a path from `save()` needs no fixed pattern (reasoning from that).
- Whether a link with `download` and a blob URL saves a file in the Tauri webview is **not verified**.

Reading the archive back:

- A file from `<input type="file">` is a `File`. `zip.js` reads entries from it by position. `fflate`'s `Unzip` takes it chunk by chunk from `file.stream()` (source: the READMEs).
- In Tauri the same `<input type="file">` works without the fs plugin (reasoning; not tested). The fs plugin's `open()` gives a handle with `read` and `seek`; `readFile` returns the whole file (source: `index.d.ts`).

## 4. EXIF rotation

The spec: `ImageBitmapOptions` has `ImageOrientation imageOrientation = "from-image"`. `flipY` flips "disregarding any image orientation metadata of the source (such as EXIF metadata)" (docs: https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html).

MDN's data (data: `@mdn/browser-compat-data` 8.1.14):

| | Chrome | Firefox | Safari |
| --- | --- | --- | --- |
| `createImageBitmap` | 50 | 42 | 15 |
| option `imageOrientation` | 52 | 93 | 15 |
| value `from-image` | 112 | 111 | 16 |
| value `none` | no | no | no |
| CSS `image-orientation: from-image` | 81 | 26 | 13.1 |

So no browser has a `createImageBitmap` option that returns the pixels unrotated.

Observed, with a 64 by 32 image whose stored top-left corner is red, with orientation 6 (turn 90 degrees clockwise to show). Upright is 32 by 64 with a blue top-left corner.

| Call | Chrome 159, JPEG | `WKWebView` macOS 26.7.1, JPEG | `WKWebView`, HEIC | Chrome 159, HEIC |
| --- | --- | --- | --- | --- |
| `createImageBitmap(blob)`, no options | upright | upright | upright | error |
| `createImageBitmap(blob, { imageOrientation: "from-image" })` | upright | upright | upright | error |
| `createImageBitmap(blob, { imageOrientation: "flipY" })` | upright, then flipped | upright, then flipped | upright, then flipped | error |
| `createImageBitmap(blob, { resizeWidth: 16 })` | 16 by 32, upright | 16 by 32, upright | 16 by 32, upright | error |
| `<img>`: `naturalWidth` by `naturalHeight` | 32 by 64 | 32 by 64 | 32 by 64 | error |
| `drawImage(img)` on a canvas | upright | upright | upright | error |
| `createImageBitmap(img)` | upright | upright | upright | error |

- The same files without rotation came out 64 by 32 with a red corner in every row (observed).
- `resizeWidth` counts in the rotated image: 16 wide gave 32 high (observed).
- The test HEIC held both the HEIF rotation (`irot`) and the EXIF orientation 6. It was turned once, not twice, by `WKWebView` and by libheif 1.23.7 (observed).
- libheif gives upright pixels as `ImageData`. Those have no orientation data, so `createImageBitmap(imageData)` does not turn them again (observed: the `heic-to` bitmap was upright).
- Firefox is not installed on this Mac. Not observed.
- Safari itself and Safari on iOS were not run. The `WKWebView` uses the system's WebKit.

## 5. How the tests were made

- **URL patterns:** a Rust program with the crate `urlpattern` 0.6 and a copy of `parse_url_pattern` from `tauri-plugin-http` 2.10.0 `src/scope.rs`, run against 14 URLs.
- **Test images:** a 64 by 32 PNG with four coloured quarters, written by a script. `sips` made a JPEG from it. A script added an EXIF block with orientation 6. `sips -s format heic` made the HEIC files. The rotated HEIC has `irot` with value 3 and an EXIF block. These are tiny files from macOS, **not photos from an iPhone**. An iPhone photo is a grid of tiles and far larger.
- **Browsers:** one HTML page with the images inside as base64, served from `127.0.0.1`. It ran in Chrome 159 headless and in a `WKWebView` made by a Swift script. The page posted its results back to the local server.
- **Decoder libraries:** the files from the npm tarballs, served from the same local server, loaded with `import()` and in module workers made from a Blob.
- **Package files:** npm tarballs and the crate, unpacked in a temporary folder, sizes with `wc -c` and `gzip -9`.
- **curl to Anthropic:** three calls with an invalid key, differing only in the `Origin` header.

The test files are in a temporary folder and are not kept.

## Not verified

1. A real server-sent-events reply through the plugin's `fetch` in the built app.
2. That a capability added with `add_capability` and `permission_scoped("http:default", ...)` is honoured by the http plugin, and whether a capability can be removed.
3. Whether an `Origin` header alone makes Anthropic, LM Studio or other providers apply a browser rule, with a valid key.
4. How many lines an own `reqwest` command needs. No code was written.
5. Tauri advice on server-side request forgery beyond the scope and `scopeRedirects`. None found.
6. Which macOS versions below 26.7.1 give a `WKWebView` that decodes HEIC.
7. HEIC and EXIF behaviour in Safari itself, Safari on iOS, Chrome on Android and Firefox. Only caniuse and MDN data for those.
8. Decoding a real iPhone HEIC (grid of tiles, 12 megapixels or more): correctness, time and memory, for each library.
9. A Vite build with `libheif-js` or `heic-to` as a lazy chunk and in a worker. This worktree has no `node_modules`.
10. Why `heic2any` gave no answer, and which libheif version it contains.
11. The contents of `elheif` and `@saschazar/wasm-heif` beyond their READMEs, and kvazaar's licence.
12. An npm package with libheif's WebCodecs build.
13. Whether a hosted page that loads an LGPL library as its own file, or a signed `.app` that contains it, meets LGPL-3.0 section 4 d) and e). This needs a lawyer.
14. HEVC patent duties for an app that ships a software decoder.
15. The exact fs permissions for a streamed `writeFile` and for reading with a handle.
16. Whether a `download` link with a blob URL works in the Tauri webview, and whether Safari and Firefox keep a large Blob on disk.
17. Tree-shaken sizes of `fflate` and `zip.js` in this app's build.
18. That a CORS failure of the page's own `fetch` can be told from another network failure. Not researched here.
