# 08: The desktop app sends through its core

**What to build:** In the desktop app every request of scanning (the list of models, the connection test, the image test, a scan) leaves from the app's core and not from its page, so an endpoint that refuses a browser works. The reader is handed another `fetch` in the desktop build, and nothing else differs from the web app.

Start with the check: one real scan with a streamed reply to OpenCode Go (`https://opencode.ai/inference/go/openai/v1`, model `deepseek-v4.1-flash`, extra headers `x-opencode-session` with any made-up text and an own `user-agent`), through Tauri's HTTP plugin. The plugin adds an `Origin` header. If the endpoint refuses the request because of it, or the reply does not arrive as a stream, replace the plugin with an own command that streams through a channel, behind the same `fetch` interface, and say so under `## Answer`. This check needs a key from the user: ask for the name of the environment variable, and never write the key into a file.

The reader already takes extra headers (ticket 03). Settings has a field for them only from ticket 13 on; until then the check puts them into the stored endpoint by hand.

Spec: `../spec.md` (The desktop app's core; user story 28). Facts: `../research-2.md` (section 1).

**Blocked by:** 03, 05. The hand check in the built app waits for ticket 07. Ticket 09 also touches the place where the reader is handed its `fetch` and its style, and ticket 15 also changes `package.json` and `pnpm-lock.yaml`: merge one after the other.

**Status:** ready-for-agent

- [ ] The `fetch` that scanning uses is chosen in one place by `isDesktopApp`, as saving a file chooses its way. In the desktop build the list of models, the connection test, the image test and the scan all get the one of `shared/desktop`; in the web build all get the browser's
- [ ] `@tauri-apps/*` is imported only in `shared/desktop`
- [ ] The packages `@tauri-apps/plugin-http` and `tauri-plugin-http` are added with pnpm and cargo, and the plugin is registered in the core; `package.json`, `pnpm-lock.yaml`, `Cargo.toml` and `Cargo.lock` change
- [ ] The capability allows any HTTPS address on any port, `http://localhost` and `http://127.0.0.1` on any port, and nothing more; its description says why it is this wide
- [ ] The plugin is built without its `cookies` feature, and no `.cookies` file is made. `scopeRedirects` is on, so a redirect to an address outside the allowed ones is not followed. `unsafe-headers` stays off
- [ ] The reply of a scan arrives chunk by chunk, and Stop ends the request in the core too
- [ ] An abort in the desktop app rejects with `Error("Request cancelled")`. A reader test with such a `fetch` proves that Stop still reports nothing and the time limit still reports its own sentence
- [ ] An endpoint that does not answer gives the same sentence as in the web app
- [ ] Closing the window of the desktop app while a scan runs or a proposal waits drops it without a question. This is said in the pull request as a known limit
- [ ] Done by hand in the built desktop app and written under `## Answer`: the connection test, the image test and a scan against OpenCode Go, and against one endpoint that does answer a browser
- [ ] The web build does not grow by the plugin's code
- [ ] The README's part on the desktop app gains one line: scanning sends its requests from the app's core, to any HTTPS address and to this computer, since the user types the address. The capability's `description` says the same
