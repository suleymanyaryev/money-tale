# 08: The desktop app sends through its core

**What to build:** In the desktop app every request of scanning (the list of models, the connection test, the image test, a scan) leaves from the app's core and not from its page, so an endpoint that refuses a browser works. The reader is handed another `fetch` in the desktop build, and nothing else differs from the web app.

Start with the check: one real scan with a streamed reply to OpenCode Go (`https://opencode.ai/inference/go/openai/v1`, model `deepseek-v4.1-flash`, extra headers `x-opencode-session` with any made-up text and an own `user-agent`), through Tauri's HTTP plugin. The plugin adds an `Origin` header. If the endpoint refuses the request because of it, or the reply does not arrive as a stream, replace the plugin with an own command that streams through a channel, behind the same `fetch` interface, and say so under `## Answer`. This check needs a key from the user: ask for the name of the environment variable, and never write the key into a file.

The reader already takes extra headers (ticket 03). Settings has a field for them only from ticket 13 on; until then the check puts them into the stored endpoint by hand.

Spec: `../spec.md` (The desktop app's core; user story 28). Facts: `../research-2.md` (section 1).

**Blocked by:** 03, 05. The hand check in the built app waits for ticket 07. Ticket 09 also touches the place where the reader is handed its `fetch` and its style, and ticket 15 also changes `package.json` and `pnpm-lock.yaml`: merge one after the other.

**Status:** resolved

- [x] The `fetch` that scanning uses is chosen in one place by `isDesktopApp`, as saving a file chooses its way. In the desktop build the list of models, the connection test, the image test and the scan all get the one of `shared/desktop`; in the web build all get the browser's
- [x] `@tauri-apps/*` is imported only in `shared/desktop`
- [x] The packages `@tauri-apps/plugin-http` and `tauri-plugin-http` are added with pnpm and cargo, and the plugin is registered in the core; `package.json`, `pnpm-lock.yaml`, `Cargo.toml` and `Cargo.lock` change
- [x] The capability allows any HTTPS address on any port, `http://localhost` and `http://127.0.0.1` on any port, and nothing more; its description says why it is this wide
- [x] The plugin is built without its `cookies` feature, and no `.cookies` file is made. `scopeRedirects` is on, so a redirect to an address outside the allowed ones is not followed. `unsafe-headers` stays off
- [x] The reply of a scan arrives chunk by chunk, and Stop ends the request in the core too
- [x] An abort in the desktop app rejects with `Error("Request cancelled")`. A reader test with such a `fetch` proves that Stop still reports nothing and the time limit still reports its own sentence
- [x] An endpoint that does not answer gives the same sentence as in the web app
- [x] Closing the window of the desktop app while a scan runs or a proposal waits drops it without a question. This is said in the pull request as a known limit
- [ ] Done by hand in the built desktop app and written under `## Answer`: the connection test, the image test and a scan against OpenCode Go, and against one endpoint that does answer a browser
- [x] The web build does not grow by the plugin's code
- [x] The README's part on the desktop app gains one line: scanning sends its requests from the app's core, to any HTTPS address and to this computer, since the user types the address. The capability's `description` says the same

## Answer

Built with Tauri's plugin; no own command. `src/shared/desktop/fetch-through-core.ts` gives the plugin's `fetch`, and `src/features/scanning/utils/scanning-fetch.ts` chooses between it and the browser's. No key was used and no scan was sent to a real endpoint, so whether the plugin's `Origin` header does harm at OpenCode Go with a key is still open.

**What was proved, and how.** A throwaway build of the core, with this capability file, these plugin settings and the real reader, ran with a hidden window and no Dock icon against a small server on `127.0.0.1` that sent no CORS headers. It is not in the repo.

- The page's own `fetch` was refused; the connection test, the image test and a scan with 4 MB of photo passed through the core.
- Seven chunks sent 300 ms apart arrived 300 ms apart.
- Stop, before the answer and in the middle of the reply, closed the connection at the server at once, and the reader reported nothing.
- An address outside the scope was refused. A redirect to one was not followed; one to an allowed address was.
- A cookie that the server set was not sent back, and no `.cookies` file was made.
- An address where nothing listens gave "The endpoint did not answer. Check the connection and the base URL."
- An HTTPS address (`https://example.com/`) answered.

Not proved this way: anything in the built app with its Settings and scan screens, a streamed reply over HTTPS, and a real endpoint.

**OpenCode Go without a key.** One request with and one without `Origin: tauri://localhost`, both without `x-opencode-session`, got the same answer: 400, `MissingSessionID`. So the header alone does not get a request refused at that point. It says nothing about a request with a session and a key.

**Choices and deviations**

- `main.rs` sets `NO_PROXY` to this computer. The plugin uses the proxy of macOS, also for `127.0.0.1`. This Mac has one (Freedom's): it answered 500 for an address where nothing listened, so the sentence was another one, and it joined the chunks of a reply. HTTPS still goes through the proxy.
- `Cargo.toml` also names `serde_json`, which was in the lock file already: `generate_context!` needs it once a plugin has settings in `tauri.conf.json`.
- The plugin's other default features stay on. It trusts the usual public certificate authorities only, not one added to the keychain, so an HTTPS endpoint with a certificate of its own fails with the sentence for no answer.
- `http://` to another computer in the home network is refused by the scope, with the same sentence.
- An abort before the answer rejects with `Error("Request cancelled")`; in the middle of the reply the plugin rejects with that text alone, not an `Error`. The reader looks at its own signals, so both are fine. Its tests with such a `fetch` are from ticket 03 (`read-receipt.test.ts`).
- With the reader in the page, the web build is 88 bytes larger than with the browser's `fetch` alone: one statement that the plugin's module runs when it loads. The rest of the plugin is left out.

**Not ticked**

- The choice of the `fetch` is built and tested, but nothing uses it before ticket 07 is merged. Then check that Settings and the scan take `scanningFetch`.
- Closing the window needs no code. The main session writes the known limit in the pull request.
- The checks by hand, below.

**The checks by hand, once the user agrees to a key** (a few minutes, after ticket 07 is merged; the scan itself needs the tickets that show one):

1. The plain request first. The key is in a variable of the terminal; take its name from the user. With `$KEY` as that variable:

   ```sh
   for origin in "" "Origin: tauri://localhost"; do
     curl -sSN -m 60 -w '\n[%{http_code}]\n' ${origin:+-H} ${origin:+"$origin"} \
       -A receipt-reader/0 -H "Authorization: Bearer $KEY" -H 'x-opencode-session: abc' \
       -H 'content-type: application/json' \
       -d '{"model":"deepseek-v4.1-flash","stream":true,"max_tokens":200,"messages":[{"role":"user","content":"Count to 20."}]}' \
       https://opencode.ai/inference/go/openai/v1/chat/completions
   done
   ```

   Both must stream `data:` lines and end in `[200]`. If only the second is refused, the header does harm: replace the plugin with an own command, in `fetch-through-core.ts` and the core only.
2. `pnpm desktop:build`, then open the app (README, "The desktop app").
3. In Settings set the endpoint: OpenAI style, the base URL above up to `/v1`, the key. The extra headers `x-opencode-session` (any text) and `user-agent` have no field before ticket 13, so put them into the stored endpoint by hand: `extraHeaders` in the setting `scanning-endpoint`. Run the connection test, choose `deepseek-v4.1-flash`, run the image test. If that model does not read images, choose one that does for the scan.
4. Scan one receipt, then scan again and press Stop.
5. The same with one endpoint that does answer a browser.
6. Write the results here.

### Real endpoint, 2026-12-30

OpenCode Go (`https://opencode.ai/inference/go/openai/v1`), `deepseek-v4.1-flash`, the made-up receipt of ticket 09 (five lines in Turkmen and Russian, one line discount).

How: the desktop build of the web app in this core (same plugins, plugin settings and HTTP scope), in a throwaway debug build with a hidden window, an identifier and a home folder of its own, and no right to the Documents folder. A script in the page pressed the buttons and handed over the file in place of the file chooser. All of it is deleted.

- **`Origin` does no harm.** With curl and a key, the request with `Origin: tauri://localhost` streamed like the one without. The plugin sends that header, and the tests and the scan passed. The plugin stays.
- **The reply is a stream.** The scan's reply arrived in over 180 chunks spread over 9 seconds.
- `x-opencode-session` and `user-agent`, typed under "Advanced settings", reach the endpoint: a server on this computer received both, on the list of models, the image test and a scan. Stop ended a streamed scan there.
- The list of models (2), the image test (1.5 s), the scan (10 s) and Accept worked. Shop, date, total, the five amounts and the printed texts were right.
- A wrong key: "The endpoint did not accept the key (401)."
- The connection test passes without the two headers, as OpenCode Go gives its list without a session. A question without a session gets a 400 whose message names `x-opencode-session`, seen with curl; the app shows such a message.

**Still open**

- The same in the desktop app against an endpoint that does answer a browser: not run, to stay within the agreed number of requests. In the web app two such endpoints passed (tickets 07 and 09).
- The file chooser of macOS and the look, which need a visible window, and the app as `pnpm desktop:build` packs it.
