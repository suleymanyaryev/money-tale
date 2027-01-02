# Sync encryption with the browser's own AES-GCM

Research for the sync design, read and tested on 2027-01-02. It feeds two later sessions: the change format, and joining a sync group and where the key is kept. It gives facts, options and trade-offs. It decides nothing.

Question: can the web app and the desktop app encrypt with AES-GCM from Web Crypto, and what do we have to design around?

## Short answer

Yes. AES-GCM and HKDF work in Chrome, in WebKit and in a `tauri://localhost` page, in the window and in a worker. I ran it in all three. Apple's CryptoKit reads and writes the same bytes, so the Swift app needs no library.

## What to design around

- **The change's number can't go into the check.** The extra data has to be known when you encrypt, and the relay gives the number later. What a device does know is its own id and its own running counter, so those can be bound in.
- **Never reuse a nonce with one key.** A random 12-byte nonce per encryption is allowed up to about 4 billion encryptions per key, all devices together. We'd be far below that.
- **Don't build the nonce from a counter.** A counter kept in browser storage can go back (a restore, a copied profile, wiped storage), and a repeated nonce breaks AES-GCM badly.
- **Web Crypto has no streaming.** It takes the whole thing in one call. That's fine: 10 MB took 3 to 7 ms, and 200 MB about 60 to 100 ms.
- **A `CryptoKey` kept in IndexedDB has a catch on macOS.** WebKit locks it with a master key in the Keychain that only the same build of the app may read. My test app could not store a key any more after I rebuilt it. Our desktop app is signed ad hoc, so an update may hit this. Not tested in the real app.
- **A key you can't read out can't be shown to a second device.** Joining needs the key as text or a QR code at least once, so "non-extractable" only helps after that.
- **Safari can wipe everything a site stored** after 7 days of Safari use with no click on the site. That takes the key and the data together, wherever the key is kept. An app on the Home Screen is exempt.
- **AES-GCM-SIV and XChaCha20-Poly1305 need a library twice:** about 5 KB in the web app, and one in the Swift app too, as CryptoKit has neither.

## The options

**Nonce**

| Option | Good | Bad |
|---|---|---|
| Random 12 bytes, one shared key | Nothing to keep, nothing to go wrong after a restore | Capped at 2^32 encryptions per key in total. Unreachable for us |
| Device id + counter inside the nonce | No cap | The counter must never repeat, and browser storage can't promise that |
| A key per device, made with HKDF, random nonces | The cap counts per device. Two devices can't clash at all | The sender's device id has to travel in the clear, and the reader makes a key per sender |
| AES-GCM-SIV or XChaCha20-Poly1305 | A repeated nonce does little or no harm | A library in the web app and in the Swift app, slower, and for AES in JavaScript not safe against timing |

**What to bind in as extra data**

| Option | Good | Bad |
|---|---|---|
| Group id, device id, the device's own counter | All known before upload. The reader can see a missing, repeated or moved change of one device | The relay's number stays unchecked, so the relay can still order devices' changes as it likes |
| A hash of the device's previous change | A gap is seen at once | One lost change makes all later ones fail. A snapshot has to restart the chain |
| Ask the relay for the number first, then encrypt | The relay's number is checked | Two requests per change, needs the network before encrypting, leaves holes when an upload fails |

**Where the key is kept**

| Option | Good | Bad |
|---|---|---|
| Raw value in the profile's `settings` table | Encrypted with the profile when it has a password. Same code in Chrome, Safari, the Tauri window and later Swift. Goes away with the profile | Readable by any script on the page. Plain on disk when the profile has no password |
| Non-extractable `CryptoKey` in IndexedDB | A script can use it but not copy it | The Keychain catch on macOS. Not tied to the profile or its password, so it needs its own clean-up. Still has to be readable once to join |

## My recommendation

Mine, not a decision:

1. AES-256-GCM from Web Crypto, a fresh random 12-byte nonce for every encryption, one shared key. Store each blob as nonce, ciphertext, tag: that's exactly what CryptoKit calls `combined`.
2. Bind in a format version, the group id, the device id and the device's own counter (the `seq` the merge design already has). Treat the relay's number as ordering only, and never trust it for anything else.
3. Keep the key as a raw value in the profile's `settings` table. It avoids the Keychain catch, and the key has to be readable for joining anyway.
4. Encrypt a snapshot in one call. No chunking until a snapshot is far bigger or the relay caps upload size.
5. Skip AES-GCM-SIV, XChaCha20-Poly1305 and per-device keys. They fix a problem that random nonces at our size don't have.

## Not verified

- The real desktop app. I tested a small WebKit window that serves `tauri://localhost` the way Tauri does, on this Mac's system WebKit, not the built app.
- Whether the built desktop app really gets a Keychain prompt or a hang after an update. I saw it in the test app and read why in WebKit's source. I could not see the screen.
- Safari itself. WebKit was Playwright's build (27.2) and the system's `WKWebView`.
- Whether Safari's 7-day wipe and WebKit's tracking prevention reach OPFS, and whether they reach a `tauri://` page. ADR 0007 left the second one open too.
- How Chrome protects a stored `CryptoKey` on disk.
- iOS, Windows and Linux. Firefox.
- libsodium's audit state. Its page says nothing about one.

## For agents

### How each statement was checked

- **[run]** Run on this machine on 2027-01-02: macOS 26.7.1, Apple M4 Pro. Chrome 159.0.8154.113 (headless, through Playwright's `chrome` channel), Playwright WebKit 27.2, and a Swift program with a `WKWebView` (non-persistent data store unless noted) whose `WKURLSchemeHandler` serves the scheme `tauri`, loaded at `tauri://localhost/`. Web pages were served from `http://localhost`. Scripts were throwaway and are not in the repo.
- **[spec]**, **[nist]**, **[rfc]**, **[mdn]**, **[webkit]**, **[apple]**, **[lib]** Read in the linked source.
- **[inferred]** My conclusion. Not stated by a source.

### Availability

- `SubtleCrypto` is `[SecureContext]` and `[Exposed=(Window,Worker)]`. [spec] [Web Crypto, SubtleCrypto interface](https://www.w3.org/TR/WebCryptoAPI/#subtlecrypto-interface). MDN: "available only in secure contexts (HTTPS)", "available in Web Workers", encrypt supports AES-GCM, derive supports HKDF, widely available since September 2017. [mdn] [SubtleCrypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
- Tauri's macOS webview registers its protocols with `setURLSchemeHandler_forURLScheme` (wry 0.58.2, `src/wkwebview/mod.rs` line 349, the version in `src-tauri/Cargo.lock`). It sets nothing about secure contexts and no Web Crypto master key. [src]
- In all three engines, in the window and in a dedicated worker: `isSecureContext` true, `crypto.subtle` present, HKDF-SHA-256 `deriveKey` to a non-extractable AES-GCM 256 key worked, encrypt and decrypt with `additionalData` round-tripped, a changed `additionalData` failed with `OperationError`, `exportKey` on the non-extractable key failed with `InvalidAccessError`. [run]
- The repo already uses `crypto.subtle` (PBKDF2, SHA-256, AES-GCM with a 12-byte random nonce and the tag at the end) in `src/shared/password/password-key.ts` and `src/shared/password/protected-backup.ts`.

### Format and limits of AES-GCM in Web Crypto

- Encrypt returns `C | T`: ciphertext with the tag at the end. Decrypt takes the last `tagLength` bits as the tag. `tagLength` defaults to 128; allowed 32, 64, 96, 104, 112, 120, 128. [spec] [AES-GCM operations](https://www.w3.org/TR/WebCryptoAPI/#aes-gcm-operations)
- The nonce is not in the output. The app stores it itself. [spec, same section]
- Plaintext limit: the spec says "greater than 2^39 - 256 bytes" throws. NIST gives `len(P) ≤ 2^39-256` in **bits** (about 64 GiB). Either is far beyond us. `additionalData` up to 2^64-1. [spec] [nist] SP 800-38D section 5.2.1.1
- NIST calls 96 bits "the default IV length" (section 8.2.1). MDN: "The AES-GCM specification recommends that the IV should be 96 bits long". [nist] [mdn] [AesGcmParams](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)
- No streaming: `encrypt` takes one `BufferSource` and returns one `ArrayBuffer`. So plaintext and ciphertext are both in memory. [spec] [encrypt method](https://www.w3.org/TR/WebCryptoAPI/#SubtleCrypto-method-encrypt)
- `crypto.getRandomValues` throws `QuotaExceededError` above 65,536 bytes per call. [run] Irrelevant for a 12-byte nonce.
- The spec read was the Working Draft of 16 December 2026 (`WD-webcrypto-2-20261216`).

### Speed [run]

AES-256-GCM, random data, 5 runs each, encrypt / decrypt in ms:

| | 10 MB | 200 MB |
|---|---|---|
| Chrome 159, window and worker | about 3 / 3 | 54–63 / 58–70 |
| Playwright WebKit 27.2 | 3–7 / 1–2 | 85–210 / 27–58 |
| `tauri://localhost` in `WKWebView` | 3–5 / 2 (one first run 46) | not run |

Chunking is needed only if the relay limits upload size or uploads must resume. If chunks come, each needs its own nonce, and its index and a last-chunk flag bound in, or chunks can be dropped or reordered. [inferred] libsodium has this ready-made as `crypto_secretstream_xchacha20poly1305_*`. [lib] [libsodium.js](https://github.com/jedisct1/libsodium.js)

### Nonces with one key on several devices

All from NIST SP 800-38D, [PDF](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf). [nist]

- Section 8: the chance that one key and IV are ever used on two different inputs "shall be no greater than 2^-32". "if even one IV is ever repeated, then the implementation may be vulnerable to the forgery attacks".
- Section 8.2.1, deterministic: the IV is a fixed field that identifies the device plus an invocation field (a counter). "no two distinct devices shall share the same fixed field". Suggested split for 96 bits: leading 32 bits fixed, trailing 64 bits counter. RFC 5116 section 3.2 says the same: "each distinct device MUST use a distinct Fixed field". [rfc] [RFC 5116](https://www.rfc-editor.org/rfc/rfc5116.html)
- Section 8.2.2, random: the random field "shall be at least 96 bits". So with a 12-byte IV the whole IV is random. A device id plus a shorter random part is neither construction.
- Section 8.2: for one key, "exactly one of the constructions, but not both".
- Section 8.3: with random IVs, "The total number of invocations of the authenticated encryption function shall not exceed 2^32, including ... all instances of the authenticated encryption function with the given key". That is all devices together.
- Birthday arithmetic for random 96-bit nonces, chance of any repeat about n² / 2^97: 1 million encryptions about 2^-57, 100 million about 2^-44. [inferred]
- A counter in the nonce repeats when the stored counter goes back: a restored **Backup**, a copied profile file, storage wiped and the device joining again under the same id, two tabs reading the counter at once. [inferred]
- HKDF: the `info` input's "main objective is to bind the derived key material to application- and context-specific information". [rfc] [RFC 5869 section 3.2](https://www.rfc-editor.org/rfc/rfc5869.html). A key per device is `HKDF(sync key, info = group id + device id)`. Web Crypto (Node 22) and CryptoKit `HKDF<SHA256>.deriveKey` gave the same 32 bytes for the same key, salt and info. [run]

### AES-GCM-SIV and XChaCha20-Poly1305

- Neither is in Web Crypto. The spec's algorithm list has AES-CTR, AES-CBC, AES-GCM, AES-KW. [spec] A WICG draft ("unofficial proposal", not on the standards track) adds ChaCha20-Poly1305 and AES-OCB, not these two. [Modern Algorithms in the Web Cryptography API](https://wicg.github.io/webcrypto-modern-algos/)
- CryptoKit's ciphers are `AES` and `ChaChaPoly` only; `ChaChaPoly.Nonce` is 12 bytes. So the Swift app needs a library for either. [apple] [CryptoKit](https://developer.apple.com/documentation/cryptokit)
- AES-GCM-SIV: 96-bit nonce; with a repeated nonce "only discloses whether the messages were equal or not"; random nonces recommended; 2^48 messages of up to 32 MiB at 2^-32; encryption "at two-thirds of the speed of AES-GCM". [rfc] [RFC 8452](https://www.rfc-editor.org/rfc/rfc8452.html)
- XChaCha20-Poly1305: 192-bit nonce, "users can safely generate a random 192-bit nonce for each message". The document is an expired Internet-Draft (`draft-irtf-cfrg-xchacha-03`, January 2020), not an RFC. [draft](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha)
- `@noble/ciphers` 2.5.0, MIT, no dependencies. Audited at version 1.0.0 in September 2024 by Cure53; 2.x has changes since. Its README: "The library uses T-tables for AES, which leak access timings" and JavaScript can't promise constant time. Speed on an Apple M5, 1 MB: `xchacha20poly1305` 531 MiB/s, `aes-gcm-siv-256` 233 MiB/s, against native Web Crypto AES-GCM at 4,833 MiB/s. [lib] [noble-ciphers](https://github.com/paulmillr/noble-ciphers)
- Bundled alone with esbuild, minified: `xchacha20poly1305` 10.5 KB (4.7 KB gzip), `gcmsiv` 15.9 KB (5.6 KB gzip). [run]
- `libsodium-wrappers` 0.9.0, ISC: "The standard version weighs about 290 KB", gzipped, WebAssembly plus JavaScript. Its README makes no audit statement. [lib] [libsodium.js](https://github.com/jedisct1/libsodium.js)

### Extra data and the relay's number

- The associated data is an input of encryption: "the data to be authenticated, but not encrypted". [rfc] RFC 5116 section 2.1. MDN: the same `additionalData` "must be given in the corresponding call to `decrypt()`", else it throws. [mdn] So a value that exists only after upload cannot be in it. [inferred]
- NIST's example of associated data: "addresses, ports, sequence numbers, protocol version numbers, and other fields that indicate how the plaintext should be treated". [nist] section 5.2.1.1
- The merge design already gives each device a `device_id` and a running `seq` (`.scratch/sync-between-devices/spec.md`).
- What the relay can still do when only (group, device, device counter) is bound: hold back the newest changes, order changes of different devices as it likes, serve an old snapshot. A reader that tracks the highest counter seen per device notices a gap or a repeat. A snapshot that states the per-device counters it covers, inside the encrypted part, lets a reader notice a rolled-back snapshot only if it has seen newer changes before. [inferred]
- Putting a value in the plaintext and comparing it with the envelope authenticates it as well as `additionalData` does. `additionalData` saves the bytes. [inferred]

### Where the key lives

- The spec has no key store of its own: "it is expected that most authors will make use of the Indexed Database API", which "allows the storage and retrieval of key material, without ever exposing that key material to the application or the JavaScript environment". `CryptoKey` is serializable. [spec] [Key Storage](https://www.w3.org/TR/WebCryptoAPI/#concepts-key-storage)
- A non-extractable AES-GCM `CryptoKey` was put into IndexedDB, read back and used to decrypt, in Chrome 159, Playwright WebKit 27.2 and the `tauri://localhost` `WKWebView`, in the window and in a worker. Within one page load only. [run]
- On macOS, WebKit wraps a serialized `CryptoKey` with a master key kept in the login Keychain as a generic password, account `com.apple.WebKit.WebCrypto.master+<bundle id>`, with an access list that trusts only the creating application (`SecTrustedApplicationCreateFromPath`, `USE_KEYCHAIN_ACCESS_CONTROL_LISTS` is 1 off iOS). [webkit] [SerializedCryptoKeyWrapCocoa.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/crypto/cocoa/SerializedCryptoKeyWrapCocoa.mm)
- Seen: build A of the Swift test program stored a `CryptoKey` in IndexedDB on two runs (53 ms, then 4 ms). After a recompile, build B never finished the same `put` (8 s and 25 s timeouts), while `put` of plain bytes worked. Deleting the Keychain item made a fresh build work again. [run] This fits the access list. The desktop app is signed with `"signingIdentity": "-"` (`src-tauri/tauri.conf.json`), so each build is a different program to the Keychain, and the first use after an update would likely prompt or hang. [inferred, not tested in the app]
- WebKit bug 312279 (April 2026): a non-extractable X25519 key read back from IndexedDB is null in Safari 26.4; AES-GCM keys are reported as working. [webkit] [bug 312279](https://bugs.webkit.org/show_bug.cgi?id=312279)
- Today the profile's key is already a hex string in JavaScript and in `sessionStorage` (ADR 0006, `src/shared/profile/tab-profile.ts`), and is passed to `encryptionKey` in `src/db/database.ts`. A raw sync key in `settings` adds no new kind of exposure. [inferred]
- `settings` is a local-only table (`src/db/schema.ts`), in the profile's SQLite file in OPFS, encrypted only when the profile has a password. Open for the later session: whether a **Backup** or a **Protected backup** carries the key.
- IndexedDB is per origin, not per **Profile**. A key there needs the profile in its name and its own delete when the profile is deleted. [inferred]

### What Safari and the Tauri window keep

- 7-day cap: WebKit deletes "all of a website's script-writable storage after seven days of Safari use without user interaction on the site". Listed: IndexedDB, LocalStorage, media keys, SessionStorage, Service Worker registrations and cache. OPFS is not in the list (the post is from 2020). A click, tap or key press counts; scrolling doesn't. [webkit] [Full Third-Party Cookie Blocking and More](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), [Tracking Prevention in WebKit](https://webkit.org/tracking-prevention/)
- "The first-party domain of home screen web applications is exempt from ITP's 7-day cap". [webkit, same page]
- The list of profiles is in `localStorage` (ADR 0006), which is in that list. So a wipe loses the profiles whatever holds the sync key. [inferred]
- Since Safari 17: eviction is per origin, least recently used, on storage pressure or over quota, and covers "localStorage, Cache API, IndexedDB, Service Worker, and File System". `navigator.storage.persist()` is granted "based on heuristics like whether the website is opened as a Home Screen Web App". An origin gets up to 60% of the disk in a browser, 15% in other apps. [webkit] [Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)
- MDN: when an origin is evicted, "all of its data, not parts of it, is deleted at the same time". [mdn] [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) So a key in IndexedDB and a key in the SQLite file share one fate under eviction. [inferred]
- Tracking prevention "is enabled by default in all WKWebView applications" from iOS 14 and macOS Big Sur. [webkit] [App-Bound Domains](https://webkit.org/blog/10882/app-bound-domains/) Whether the 7-day cap then applies to a `tauri://` page is not stated anywhere I found.
- `navigator.storage.persist()` returned false in the `tauri://localhost` window and in headless Chrome and WebKit. [run] ADR 0007 already records it as always refused in the Tauri window.
- After a wipe the device has to join again, and a relay that keeps a snapshot is what brings the data back. [inferred]

### CryptoKit reads the same bytes

- `AES.GCM.SealedBox.combined`: "The data layout of the combined representation is nonce, ciphertext, then tag", available only with the default 12-byte nonce. `AES.GCM.Nonce()` is "a 12-byte random nonce". `seal(_:using:nonce:authenticating:)` takes the extra data. [apple] [combined](https://developer.apple.com/documentation/cryptokit/aes/gcm/sealedbox/combined), [Nonce.init()](https://developer.apple.com/documentation/cryptokit/aes/gcm/nonce/init()), [seal](https://developer.apple.com/documentation/cryptokit/aes/gcm/seal(_:using:nonce:authenticating:))
- Run with Swift 6.4.4 and Node 22.23.0 Web Crypto, AES-256-GCM, key from HKDF-SHA-256, with extra data: `AES.GCM.SealedBox(combined: nonce + webCryptoOutput)` opened Web Crypto's output; Web Crypto opened CryptoKit's `combined` split as first 12 bytes = `iv`, rest = data; CryptoKit's nonce is 12 bytes and tag 16 bytes; wrong extra data failed with `authenticationFailure`. [run] This used Node's Web Crypto, not a browser's.

### Side effects of the tests, cleaned up

The Swift test program created a Keychain item (`com.apple.WebKit.WebCrypto.master+wk`) and the folders `~/Library/WebKit/wk` and `~/Library/Caches/wk`. All three were deleted. Runs of the rebuilt program may have shown a Keychain prompt for a few seconds.
