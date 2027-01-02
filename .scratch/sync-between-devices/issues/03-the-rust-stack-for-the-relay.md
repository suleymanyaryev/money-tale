# 03: The Rust stack for the relay

Type: research
Status: resolved
Blocked by: none

The relay is a small Rust server that stores encrypted files and hands them out over HTTP. This finds the parts to build it from, so the ticket on its API and storage can pick.

## Question

Which Rust web framework, storage and deployment fit a small HTTP-only relay on one VPS today?

## For agents

Find, from primary sources (the current docs and release notes, not memory):

- The web framework: axum against the alternatives, its current version, and what a first Rust project meets in it (async, tokio, extractors, error handling).
- Storage for numbered blobs per sync group: SQLite (rusqlite, sqlx) against plain files, with a word on atomic writes, a crash in the middle of an upload, and backup of the disk.
- Uploads of about 10 MB (a snapshot): body limits, streaming.
- CORS for a web origin and a `tauri://` origin, and a secret in a header.
- Long polling later on the same endpoint: what it needs from the framework.
- nginx in front: the server block, body size, timeouts, certbot.
- Running it: one binary, a config file, systemd, logs.
- Testing: how a relay is started inside a test, in Rust and from the TypeScript tests.

Findings: a markdown file on the branch `research/relay-rust-stack`, linked from this ticket's answer.

## Answer

Resolved on 2027-01-02. The findings are on the branch `research/relay-rust-stack` (pushed, never merged), in `.scratch/sync-between-devices/research-relay-rust-stack.md`. Read it with `git show origin/research/relay-rust-stack:.scratch/sync-between-devices/research-relay-rust-stack.md`.

These are facts and a recommendation. The choice is made in ticket 06.

- **Framework:** axum 0.8 is the most used and is built from tokio, hyper and tower. It is still 0.x, with a breaking release about once a year. actix-web 4 is steadier but has its own worker model.
- **Storage:** SQLite stores a blob and its number in one transaction and has a consistent backup. Plain files need temp file, fsync, rename and a lock, by hand.
- **The number:** "highest + 1" per group starts again at 1 if a group's rows are all deleted. A counter row per group or one `AUTOINCREMENT` id across groups is safe.
- **Uploads:** nginx stops at 1 MB and axum at 2 MB by default; both have to be raised for a snapshot. nginx buffers the whole body first.
- **CORS:** a secret in a header forces a preflight that comes without the secret, so CORS sits outside the secret check. Set `max_age`, or every poll is two requests. nginx's own 413, 502 and 504 carry no CORS headers, so the browser shows them as a network error.
- **Desktop origin:** `tauri://localhost` on macOS, from Tauri's source, not seen from a running window.
- **Long polling later:** nothing new from axum; nginx cuts a silent connection at 60 seconds.
- **Running it:** one binary, a config file, systemd, logs to journald. Cross-compiling from the Mac needs zig or Docker; a Linux CI runner avoids it.
- **Tests:** in Rust, call the router directly or serve on port 0. From TypeScript, start the built binary on port 0 in `beforeAll`. Only a browser test catches a CORS mistake.
- **Repo:** `mise.toml` pins Rust 1.101.0, enough for every crate. `relay/` with its own `Cargo.lock` can't clash with `src-tauri`. `pnpm check` runs no cargo command.

Recommended by the research: axum 0.8, `rusqlite` with `bundled` and WAL, blobs in SQLite, one `AUTOINCREMENT` id as the number, the Linux binary built in GitHub Actions, a `startRelay()` helper for the TypeScript tests.

Not verified: the origin of a real Tauri window, cross-compiling from this Mac, nginx in front of a real run, happy-dom's `fetch` and CORS.
