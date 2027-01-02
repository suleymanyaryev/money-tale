# Research: the Rust stack for the relay

Researched on 2027-01-02, from the official docs, the crates' own pages and a small throwaway server built on this Mac. It feeds the decision session on the relay's API and storage. Nothing here is decided.

## What was found

- **Framework: axum is the common pick and fits.** It's made by the tokio team, is still on 0.8 (0.8.9), and has about 15 times the downloads of actix-web. actix-web (4.25.2) is just as able and has a stable 4.x, but it teaches its own middleware and worker model. Rocket is friendlier to read, but slow to release.
- **Storage: SQLite with `rusqlite` is the simplest thing that is safe.** One transaction gives you "the whole blob and its number, or nothing" for free. Plain files work too, but you write the crash safety yourself (temp file, fsync, rename, a lock for the number).
- **The number: don't use "highest + 1" alone.** If old changes are ever deleted, the number can go back. Use one `AUTOINCREMENT` id for all groups, or a counter row per group.
- **Uploads: two limits sit far under 10 MB.** nginx stops at 1 MB and axum at 2 MB by default. Both are one line to raise. Tried: 3 MB gets a 413, 10 MB passes after raising.
- **CORS: the secret header forces a preflight, and the preflight comes without the secret.** So the CORS layer must sit outside the secret check. Tried, and it works with `tauri://localhost` as an allowed origin.
- **The desktop app's origin on macOS is `tauri://localhost`** by Tauri's source, and `http://localhost:5183` in dev. Not measured in a real window.
- **Long polling needs nothing new from axum.** The handler waits on a tokio signal with a timeout. Keep the wait under nginx's 60 second `proxy_read_timeout`, or raise that.
- **nginx: a short server block.** `client_max_body_size`, `proxy_pass` to `127.0.0.1`, and certbot adds the HTTPS lines. Header names with `_` are dropped by nginx, so use `-`.
- **Running it: one binary, a TOML or env file, a systemd unit, logs in journald.** Building for Linux from the Mac needs extra tools because SQLite is C code. Building on a Linux CI runner or on the VPS itself avoids that.
- **Tests: in Rust, start the server on port 0 inside the test.** The TypeScript tests can spawn the built binary the same way and read the port it prints.
- **The repo's Rust pin (1.101.0) is newer than everything needs.** Nothing in the Tauri folder gets in the way.

## My recommendation

Mine, not a decision:

1. axum 0.8 + tokio + tower-http (CORS, body limit, trace).
2. `rusqlite` with the `bundled` feature, one connection behind a `Mutex`, WAL mode. Changes and snapshots both as BLOBs in it to start. Move snapshots to files only if it ever hurts.
3. One `AUTOINCREMENT` id across all groups as "the number". Simpler than a counter per group, and "everything after N" only needs order.
4. Build the Linux binary in GitHub Actions on a Linux runner, not on the Mac.
5. A `startRelay()` test helper that spawns the binary on port 0 with a temp folder, used by the few TypeScript tests that need it.

The cheaper second choice for storage is plain files, if you'd rather learn fsync and rename than SQL. I'd skip sqlx here: it's async and checks queries at compile time, but it brings a build-time database setup that a five-query server doesn't need.

## What I could not verify

- **The `Origin` a real Tauri window sends on macOS.** `tauri://localhost` comes from Tauri's source, not from a running window. Log the header on the relay once to be sure.
- **Cross-compiling from this Mac.** No Linux target, zig or `cross` is installed here, so nothing was built for Linux.
- **That axum drops a waiting long-poll handler when the client goes away.** Expected, not tested.
- **How Bun's `--isolate` treats `beforeAll` in a preload file**, and whether happy-dom's `fetch` (the unit tests' environment) applies CORS rules to a call to the relay.
- **nginx itself.** Its defaults are from its docs. No nginx was run in front of the probe.
- **Release dates inside changelogs.** Dates are from crates.io.

## For agents

### Where this file lives and what was run

- Path: `.scratch/sync-between-devices/research-relay-rust-stack.md`. The repo keeps research beside the feature's spec (`.scratch/receipt-scanning/research.md` is the earlier one).
- "Tried" means a throwaway probe (not in the repo): axum 0.8.9, tokio 1.55.1, tower-http 0.7.1, rusqlite 0.44.0 (`bundled`, SQLite 3.55.0), built with rustc 1.101.0 on macOS arm64, called with curl. Results are under "Probe results".
- Versions and dates are from the crates.io API on 2027-01-02.

### Versions

| Crate | Stable | Released | MSRV | Source |
| --- | --- | --- | --- | --- |
| axum | 0.8.9 | 2026-04-14 | 1.80 | [crates.io](https://crates.io/crates/axum) |
| actix-web | 4.25.2 | 2026-12-29 | 1.89 | [crates.io](https://crates.io/crates/actix-web) |
| rocket | 0.5.5 (0.6.0-rc.1 out) | 2026-12-27 | 1.89 | [crates.io](https://crates.io/crates/rocket) |
| warp | 0.4.4 | 2026-11-13 | none stated | [crates.io](https://crates.io/crates/warp) |
| poem | 3.1.12 | 2025-07-28 | 1.85 | [crates.io](https://crates.io/crates/poem) |
| salvo | 1.3.1 (2.0.0-rc.5 out) | 2026-12-28 | 1.95 | [crates.io](https://crates.io/crates/salvo) |
| tokio | 1.55.1 | 2026-12-27 | 1.85 | [crates.io](https://crates.io/crates/tokio) |
| tower-http | 0.7.1 | 2026-08-31 | 1.65 | [crates.io](https://crates.io/crates/tower-http) |
| hyper | 1.13.1 | 2026-12-07 | 1.63 | [crates.io](https://crates.io/crates/hyper) |
| rusqlite | 0.44.0 | 2026-12-10 | 1.89 | [crates.io](https://crates.io/crates/rusqlite) |
| sqlx | 0.9.1 | 2026-11-18 | 1.94 | [crates.io](https://crates.io/crates/sqlx) |
| tokio-rusqlite | 0.11.0 | 2026-12-17 | none stated | [crates.io](https://crates.io/crates/tokio-rusqlite) |
| rusqlite_migration | 2.9.0 | 2026-11-23 | 1.89 | [crates.io](https://crates.io/crates/rusqlite_migration) |
| tempfile | 3.27.0 | 2026-03-11 | 1.63 | [crates.io](https://crates.io/crates/tempfile) |
| cargo-zigbuild | 0.25.1 | 2026-12-19 | 1.88 | [crates.io](https://crates.io/crates/cargo-zigbuild) |
| cross | 0.2.5 | 2023-02-04 | none stated | [crates.io](https://crates.io/crates/cross) |
| axum-test | 21.1.0 (22.0.0-rc.1 out) | 2026-08-20 | 1.89 | [crates.io](https://crates.io/crates/axum-test) |

Recent downloads (crates.io's 90-day count): axum 226 million, actix-web 15 million, warp 6 million, rocket 1.7 million, salvo 1.1 million, poem 0.9 million. rusqlite 99 million, sqlx 79 million.

nginx: mainline 1.31.11, stable 1.30.9 ([download page](https://nginx.org/en/download.html)). A distro's package can be older.

### Framework

**axum 0.8.9**

- Stability: still 0.x. 0.7.0 came on 2023-11-27 and 0.8.0 on 2025-01-01 ([crates.io versions](https://crates.io/crates/axum/versions)), so a breaking release about once a year. 0.8.0 changed the path syntax from `/:id` to `/{id}`, and the old one panics. The changelog has an "Unreleased" part with breaking changes (`tower-log` leaves the defaults, `axum::serve` gets hyper's `header_read_timeout`, its output type changes), so a 0.9 is coming, with no date ([CHANGELOG](https://github.com/tokio-rs/axum/blob/main/axum/CHANGELOG.md)).
- "axum is designed to work with tokio and hyper", and being independent of the runtime is not a goal ([crate docs](https://docs.rs/axum/0.8.9/axum/)).
- Dependencies to add: `axum`, `tokio` (`features = ["full"]` is "the easiest way to get started"), and `tower` mostly for tests ([crate docs](https://docs.rs/axum/0.8.9/axum/)).
- Extractors: a handler is an `async fn` whose arguments implement `FromRequestParts` or `FromRequest`. Only the last argument may take the body ([crate docs](https://docs.rs/axum/0.8.9/axum/)).
- Shared state: `Router::with_state(s)` and a `State<S>` argument. "State is cloned for every request", so wrap it in `Arc`. For state that changes, "the most basic solution is to use an `Arc<Mutex<_>>`". A `std::sync::Mutex` held over an `.await` makes the future `!Send`, and then `tokio::sync::Mutex` is the one to use ([State](https://docs.rs/axum/0.8.9/axum/extract/struct.State.html)).
- Errors: a handler returns `Result<T, E>` where `E: IntoResponse`. The usual pattern is one `enum AppError` with `impl IntoResponse`, so `?` works in handlers. Fallible middleware (a tower timeout) needs `HandleErrorLayer` ([error_handling](https://docs.rs/axum/0.8.9/axum/error_handling/index.html)).
- Middleware: axum has none of its own and uses `tower::Service`, so `tower-http` layers plug in ([crate docs](https://docs.rs/axum/0.8.9/axum/)). A secret check is a few lines with `axum::middleware::from_fn` (tried).
- What a first project runs into: compile errors from a handler that doesn't fit are long. The `macros` feature has `#[debug_handler]` for that (feature list in the [crate docs](https://docs.rs/axum/0.8.9/axum/)). Layer order matters: the last `.layer()` runs first (tried, see CORS).

**actix-web 4.25.2**

- Stability: 4.0.0 came on 2022-02-25 and it's still 4.x, so no breaking release in almost five years ([crates.io versions](https://crates.io/crates/actix-web/versions)).
- Runtime: `#[actix_web::main]`, or `#[tokio::main]`. Its `rt` module is "re-exports from tokio and actix-rt" ([crate docs](https://docs.rs/actix-web/4.25.2/actix_web/)).
- Worker model: "`HttpServer` accepts an application factory rather than an application instance" and builds one app per thread. State made inside the closure is per worker, so shared state is made outside and cloned in as `web::Data<T>` (an `Arc` inside) ([application docs](https://actix.rs/docs/application/)). One worker per physical CPU by default, and a blocking call stops that worker ([server docs](https://actix.rs/docs/server/)).
- Extractors and errors look like axum's: `FromRequest` types as arguments, and a `ResponseError` trait for error types ([crate docs](https://docs.rs/actix-web/4.25.2/actix_web/)).
- Has its own middleware trait and its own CORS crate (`actix-cors`), not tower.
- Graceful shutdown on SIGTERM is built in, 30 seconds by default ([server docs](https://actix.rs/docs/server/)).

**Others**

- Rocket 0.5.5: had no release between 0.5.1 (2024-05-23) and 0.5.2 (2026-10-23), then four in two months and a 0.6.0-rc.1 ([crates.io versions](https://crates.io/crates/rocket/versions)). It makes you give a limit when opening a body stream ([requests guide](https://rocket.rs/guide/v0.5/requests/)).
- warp, poem, salvo: all alive, all far less used (downloads above). Nothing found that they do better for this server.

**Trade-off in one line:** axum is the most used and shares its parts (tokio, hyper, tower) with most other Rust network code, at the price of 0.x releases. actix-web has the steadier version number and batteries like shutdown built in, but its worker model and middleware are its own.

### Storage

**What SQLite gives**

- Atomic writes: "transactions appear to be atomic even if the transaction is interrupted by an operating system crash or power failure". It relies on fsync being honest, and says disks and some systems lie ([atomiccommit](https://www.sqlite.org/atomiccommit.html)).
- WAL mode: readers don't block the writer, and there is "only one writer at a time". With `synchronous=FULL` the WAL is synced on every commit. With `NORMAL` a commit "might rollback following a power failure". The `-wal` file is part of the database and must be copied with it ([wal](https://www.sqlite.org/wal.html)).
- BLOB size: the default limit is 1,000,000,000 bytes ([limits](https://www.sqlite.org/limits.html)), so 10 MB fits. SQLite's own test says BLOBs under about 100 KB read faster from the database and larger ones faster from files ([intern-v-extern-blob](https://www.sqlite.org/intern-v-extern-blob.html)). So small changes suit the database well. A 10 MB snapshot works but is past the sweet spot.
- Numbering: without `AUTOINCREMENT`, a rowid can be reused after "you delete the entry in the table with the largest ROWID". With it, ids are "guaranteed to be monotonically increasing" and never reused, but "not that they will be sequential", so gaps can happen ([autoinc](https://www.sqlite.org/autoinc.html)).
- Backup: copying the live file with `cp` can give a corrupt copy if a write happens meanwhile. The online backup API gives a consistent snapshot ([backup](https://www.sqlite.org/backup.html)). `VACUUM INTO 'file'` does the same in one SQL statement and is "a consistent snapshot of the original database" ([lang_vacuum](https://www.sqlite.org/lang_vacuum.html)).

**Options for the number per sync group**

| Option | Strictly increasing | After old rows are deleted | Notes |
| --- | --- | --- | --- |
| `MAX(seq) + 1` per group, in the `INSERT` | yes (tried: 1, 2, 3) | goes back to 1 if a group's rows are all deleted | needs nothing else |
| A counter row per group, bumped in the same transaction | yes | safe | two statements, one transaction |
| One `INTEGER PRIMARY KEY AUTOINCREMENT` for all groups | yes, never reused | safe | a group sees gaps, which "after N" doesn't mind |

With one writer at a time, the number is given and committed in the same step, so a reader can't see N+1 before N exists. That holds for a single connection behind a `Mutex` and for a pool, as long as the number is taken inside the write transaction.

**Rust libraries for SQLite**

- `rusqlite` 0.44.0: "an ergonomic wrapper for using SQLite from Rust", synchronous ([docs](https://docs.rs/rusqlite/0.44.0/rusqlite/)). The `bundled` feature compiles SQLite 3.55.0 into the binary with the `cc` crate, so the server needs no SQLite installed, but the build needs a C compiler for the target. Features `backup` (online backup API) and `blob` (read and write a BLOB in pieces) exist. Its MSRV is "latest stable Rust version at the time of release" ([README](https://github.com/rusqlite/rusqlite)).
- Using a sync library in async handlers: blocking in a future "is problematic", and `tokio::task::spawn_blocking` is the tool for it ([spawn_blocking](https://docs.rs/tokio/latest/tokio/task/fn.spawn_blocking.html)). Three ways, simplest first: lock an `Arc<Mutex<Connection>>` in the handler and don't `.await` while holding it (tried, fine for one user); wrap each call in `spawn_blocking`; or `tokio-rusqlite`, which runs "a thread ... for each opened connection" and takes closures through `call` ([docs](https://docs.rs/tokio-rusqlite/0.11.0/tokio_rusqlite/)).
- `sqlx` 0.9.1: "async, pure Rust SQL crate featuring compile-time checked queries", "not an ORM". Its `sqlite` feature bundles SQLite too. The checked macros need `DATABASE_URL` at build time or its offline cache. You must pick a runtime feature. Migrations are built in ([README](https://github.com/launchbadge/sqlx)). More to set up and a higher MSRV (1.94), and the same skills carry to Postgres later.

**Plain files**

- Pattern: write to a temp file in the same folder, `sync_all`, then rename over the final name. POSIX rename is atomic: the name "shall remain visible ... and refer either to the file referred to by new or old" ([rename](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html)). It says nothing about the disk, so the file and the folder need an fsync too.
- `tempfile::NamedTempFile::persist` does the rename ("will atomically replace it", same filesystem only) but does not sync the content or the folder. A killed process leaves the temp file behind, so clean up at start ([NamedTempFile](https://docs.rs/tempfile/latest/tempfile/struct.NamedTempFile.html)).
- In tokio, dropping a `File` doesn't mean the data is written. `flush` then `sync_all` does ([tokio File](https://docs.rs/tokio/latest/tokio/fs/struct.File.html)).
- The number: the files give no counter. It needs a lock per group in the process and either a counter file (written with the same temp-and-rename) or a scan of the folder at start. Without the lock, two uploads can take the same number, or a reader can list N+1 before N is renamed in.
- Backup is easy: files never change once written, so `rsync` or `tar` of the folder is safe at any time.

**A crash in the middle of an upload**

- nginx reads "the entire request body ... before sending the request to a proxied server" by default (`proxy_request_buffering on`) ([proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)). So a client that dies mid-upload never reaches the relay at all.
- A relay crash mid-write: with SQLite the transaction rolls back. With files, only a temp file is left.
- A client that sent everything but never got the answer will send it again. The relay then stores it twice under two numbers unless the API lets it spot the repeat. That is for the API session.

**Trade-off in one line:** SQLite gives atomic writes, the number and a consistent backup with almost no code, and adds a C build step and SQL to learn. Files have no dependency and the easiest backup, and you own every crash case. A mix (rows and small changes in SQLite, snapshots as files) is possible and means two things to keep in step.

### Uploads of about 10 MB

- nginx: `client_max_body_size` defaults to `1m`, and a larger body gets a 413. `client_body_timeout` is 60 seconds between two reads, not for the whole body ([core module](https://nginx.org/en/docs/http/ngx_http_core_module.html)).
- axum: `Bytes`, and `String`, `Json`, `Form` which use it, "will, by default, not accept bodies larger than 2MB". `DefaultBodyLimit::max(n)` raises it, also for one route only. A handler that reads the body as a stream gets no default limit, and tower-http's `RequestBodyLimitLayer` is the limit that always applies ([DefaultBodyLimit](https://docs.rs/axum/0.8.9/axum/extract/struct.DefaultBodyLimit.html)).
- actix-web: `Bytes` and `String` stop at 256 kB by default (`PayloadConfig`). The raw `Payload` stream does not check it ([PayloadConfig](https://docs.rs/actix-web/latest/actix_web/web/struct.PayloadConfig.html)).
- Streaming to disk in axum: the official example turns the body into a stream (`request.into_body().into_data_stream()`), wraps it in `StreamReader`, and `tokio::io::copy`s it into a `BufWriter<File>`. It also checks that the file name is one plain path part ([stream-to-file example](https://github.com/tokio-rs/axum/blob/main/examples/stream-to-file/src/main.rs)).
- Is streaming needed? For 10 MB and one user, taking the body as `Bytes` in memory is the simple way, and SQLite needs the bytes in memory for a plain `INSERT` anyway. Streaming matters for files, or with rusqlite's `blob` feature.

### CORS and the secret header

- A request with a header outside the safelist (`Accept`, `Accept-Language`, `Content-Language`, `Content-Type` with three form types, `Range`) makes the browser send a preflight first. `Authorization` and any custom header are outside it. The preflight is an `OPTIONS` with `Access-Control-Request-Method` and `Access-Control-Request-Headers`, built as a new request, so it doesn't carry the secret. It must get an ok status (200 to 299) and the header's name in `Access-Control-Allow-Headers`. Without `Access-Control-Max-Age` the answer is cached for 5 seconds, and browsers cap the value ([Fetch standard](https://fetch.spec.whatwg.org/#cors-preflight-fetch)).
- With a 30 second poll and no `max-age`, every poll would be two requests. Setting `max_age` fixes that.
- tower-http's `CorsLayer` answers the preflight itself: for `OPTIONS` it returns at once and never calls the handler ([source](https://github.com/tower-rs/tower-http/blob/main/tower-http/src/cors/mod.rs), read in 0.6.11, the 0.7.0 changelog lists no breaking CORS change: [CHANGELOG](https://github.com/tower-rs/tower-http/blob/main/tower-http/CHANGELOG.md)). `allow_origin` takes one value, a list, `Any` or a closure. `CorsLayer::new()` sends no headers ([CorsLayer](https://docs.rs/tower-http/0.7.1/tower_http/cors/struct.CorsLayer.html)).
- Order: the CORS layer must be added after the secret layer (so it runs first), or the preflight gets a 401 and the browser reports a network error. Tried: see the probe.
- Also add CORS headers to error answers. With the layer outermost, a 401 carries `access-control-allow-origin`, so the page can read the status (tried).
- nginx: header names with `_` are dropped by default (`underscores_in_headers off`) ([core module](https://nginx.org/en/docs/http/ngx_http_core_module.html#underscores_in_headers)). Use `X-Relay-Secret` or `Authorization: Bearer`. Both need the preflight.
- The desktop app's origin: Tauri's code says custom protocols are served "over `http(s)://{scheme}.localhost`" on Windows and Android and "over `{scheme}://localhost`" everywhere else (`tauri-2.13.1/src/protocol/mod.rs`, the version in `src-tauri/Cargo.lock`; [repo](https://github.com/tauri-apps/tauri)). So on macOS the window is `tauri://localhost`, on Windows `http://tauri.localhost` (`https` with `useHttpsScheme`). `pnpm desktop` loads `http://localhost:5183` (`src-tauri/tauri.conf.json`).
- The app already has a second way out: `fetchThroughCore` (`src/shared/desktop/fetch-through-core.ts`) sends from Rust through `tauri-plugin-http`. No browser CORS check applies there. The plugin still sets `Origin` itself, to `tauri://localhost` when the page's scheme is `tauri` (`tauri-plugin-http-2.10.0/src/commands.rs`; [repo](https://github.com/tauri-apps/plugins-workspace)). `src-tauri/capabilities/main-window.json` already allows any `https://` address.
- The hosted web app has an ordinary `https://` origin and needs it on the list.

### Long polling later

- In the handler: wait for "a new number in this group" or a timeout, whichever is first. `tokio::sync::Notify` wakes waiters (`notify_waiters` wakes all that are waiting and stores nothing, so make the waiting future before checking the number, or a wake-up can be missed) ([Notify](https://docs.rs/tokio/latest/tokio/sync/struct.Notify.html)). `tokio::time::timeout` wraps it and returns `Err(Elapsed)` ([timeout](https://docs.rs/tokio/latest/tokio/time/fn.timeout.html)). A `tokio::sync::watch` channel holding the newest number is the other common tool.
- A waiting request is a parked task, not a thread, so many can wait.
- nginx: `proxy_read_timeout` is 60 seconds between two reads from the relay, and a long poll sends nothing while it waits, so nginx closes it at 60 seconds. Hold for less (25 to 50 seconds) or raise it for that location. `proxy_buffering` doesn't matter for one answer sent whole at the end ([proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)).
- A global `TimeoutLayer` in the relay must be longer than the hold, or be left off that route ([tower-http timeout](https://docs.rs/tower-http/0.7.1/tower_http/timeout/index.html)).
- Graceful shutdown waits for open requests, so a long poll delays a restart by up to its hold time. axum's example adds a timeout for that reason ([graceful-shutdown example](https://github.com/tokio-rs/axum/blob/main/examples/graceful-shutdown/src/main.rs)).
- The same `GET` can serve both: without a wait parameter it answers at once, with one it holds.

### nginx in front

A starting point, every directive from the nginx docs ([core](https://nginx.org/en/docs/http/ngx_http_core_module.html), [proxy](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)), not run:

```nginx
server {
    listen 80;
    server_name relay.example.com;

    client_max_body_size 12m;          # default 1m, then 413

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;        # the default only since nginx 1.29.7
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        # proxy_read_timeout 90s;      # only when long polling holds longer than 60s
    }
}
```

- Defaults that matter: `proxy_read_timeout`, `proxy_send_timeout`, `proxy_connect_timeout`, `client_body_timeout`, `send_timeout` are all 60 seconds. `keepalive_timeout` is 75 seconds. `proxy_request_buffering` and `proxy_buffering` are on.
- nginx answers its own errors (413, 502, 504) without CORS headers, so a browser shows them as a network error. The docs say of the 413 that "browsers cannot correctly display this error". Keeping the relay's own limit under nginx's doesn't help here. Making nginx's limit the larger one means the relay's 413, with CORS headers, is the one the app sees.
- certbot: `sudo certbot --nginx` gets the certificate and edits the server block for HTTPS. `certbot certonly --nginx` only gets it. The site must already answer on port 80. Renewal is a cron line or timer that runs `certbot renew` ([certbot instructions](https://certbot.eff.org/instructions?ws=nginx&os=pip)).
- The relay listens on `127.0.0.1` only, so nothing reaches it except through nginx.

### Running it

- Config: a TOML file read with `serde` + `toml` (1.2.3), or plain environment variables from a systemd `EnvironmentFile=`. The secret belongs in a file only root and the service can read, not in the unit.
- systemd: `Type=exec` is advised for long-running services, `Restart=on-failure` is "the recommended choice for long-running services", `RestartSec` defaults to 100ms, and stop sends SIGTERM, then SIGKILL after `TimeoutStopSec` ([systemd.service](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)). `StateDirectory=relay` makes `/var/lib/relay` and sets `$STATE_DIRECTORY`. `DynamicUser=yes` runs it as a throwaway user and turns on `NoNewPrivileges` and `ProtectSystem=strict` ([systemd.exec](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html)).
- So the relay should handle SIGTERM: `axum::serve(...).with_graceful_shutdown(signal)` with `tokio::signal` ([graceful-shutdown example](https://github.com/tokio-rs/axum/blob/main/examples/graceful-shutdown/src/main.rs)).
- Logs: write to stdout and systemd keeps them in the journal (`journalctl -u relay`). In Rust the usual pair is `tracing` (0.1.45) and `tracing-subscriber` (0.3.24), with tower-http's `TraceLayer` for one line per request. Never log the secret header.
- Targets: `x86_64-unknown-linux-gnu` and `aarch64-unknown-linux-gnu` are Tier 1 (glibc 2.17+). The `-musl` ones are Tier 2 with musl 1.2.5 and give a fully static binary ([platform support](https://doc.rust-lang.org/nightly/rustc/platform-support.html)).
- From a Mac to Linux, four ways:
  - `cargo-zigbuild`: uses zig as the C compiler and linker. `cargo zigbuild --target x86_64-unknown-linux-musl`, or a glibc target with a version suffix like `.2.17`. Needs zig installed ([README](https://github.com/rust-cross/cargo-zigbuild)).
  - `cross`: builds inside Docker or Podman. Its last crates.io release is 0.2.5 from 2023, and the README says to install from git ([README](https://github.com/cross-rs/cross)).
  - Build in GitHub Actions on a Linux runner. No cross-compiling at all. `mise.toml` already pins Rust, and `.github/workflows/deploy.yml` already installs it with `jdx/mise-action`.
  - Build on the VPS with `cargo build --release`. Needs Rust and a C compiler there, and a small VPS compiles slowly.
- Why it isn't just `rustup target add`: `rusqlite`'s `bundled` compiles C, so a C compiler for Linux is needed too. A relay without C code (plain files) cross-compiles with only a linker.
- Size: the probe's debug binary was 9 MB on macOS. A release build is smaller. Not measured for Linux.

### Testing

- In Rust, two ways, both in axum's own example ([testing example](https://github.com/tokio-rs/axum/blob/main/examples/testing/src/main.rs)):
  - No server: `app.oneshot(Request::get("/")...)` with `tower::ServiceExt`. Fast, and it needs the router to be built by a function (`fn app(state) -> Router`) that `main` and the tests share.
  - A real server: `TcpListener::bind("127.0.0.1:0")`, read `local_addr()`, `tokio::spawn(axum::serve(listener, app()))`, then call it with an HTTP client (`reqwest` 0.13.6). Port 0 lets the system pick a free port, so tests run side by side.
  - Storage in tests: `rusqlite::Connection::open_in_memory()` or a `tempfile::tempdir()`.
- From TypeScript: spawn the built binary with `node:child_process` (Bun has it too), give it port 0 and a temp data folder, and read the address from its first stdout line. That needs the relay to print it, as the probe did.
  - Vitest has `globalSetup`: `setup` and `teardown` run once, outside the test workers, and pass values with `project.provide` and `inject` ([globalSetup](https://vitest.dev/config/globalsetup)).
  - Bun has no `globalSetup`. Its way is `beforeAll` and `afterAll` in a `preload` file ([lifecycle](https://bun.com/docs/test/lifecycle)). How that behaves with `--isolate`, which this repo uses, is not in the docs.
  - A helper called from `beforeAll` in the few test files that need a relay works the same in both, and each file gets its own relay and folder.
- The binary must be built before those tests run, so `cargo build` becomes a step before them, or they skip when it's missing. `pnpm check` runs no cargo command today (`package.json`).
- Node and Bun don't apply CORS, so these tests can't show a CORS mistake. Only a real browser does (Playwright, `e2e/`). The unit tests run in happy-dom (`vitest.config.ts`, `bunfig.toml`), and whether its `fetch` applies CORS was not checked.

### What the repo pins

- `mise.toml`: `rust = "1.101.0"`. Installed here: `rustc 1.101.0 (2026-12-22)`, only the `aarch64-apple-darwin` target. No `rust-toolchain` file exists.
- `src-tauri/Cargo.toml`: edition 2024, `tauri` 2.13.1, no workspace. Every MSRV in the table is under 1.101 (the highest are salvo 1.95 and sqlx 1.94).
- `src-tauri/Cargo.lock` already holds tokio 1.55.0, hyper 1.13.1, http 1.6.0, tower-http 0.6.11 and reqwest 0.12.28 and 0.13.5. A `relay/` with its own `Cargo.toml` and `Cargo.lock` shares nothing with it, so versions can't clash. A shared workspace would share one lock and one `target` folder, and would move where Tauri's build output lands. Not tried.
- No `relay/` folder exists yet. knip, eslint and dependency-cruiser read TypeScript, so Rust files there don't touch `pnpm check`.

### Probe results

Built in the scratchpad, not kept. Layers in this order: `.layer(from_fn(auth))` then `.layer(cors)`.

| Call | Result |
| --- | --- |
| `OPTIONS /push`, `Origin: tauri://localhost`, asks for `x-relay-secret`, no secret sent | 200, `access-control-allow-origin: tauri://localhost`, `access-control-allow-headers: x-relay-secret,content-type`, `access-control-max-age: 600` |
| The same from an origin not on the list | 200 without `access-control-allow-origin` (the browser then blocks it) |
| `GET /ping` without the secret | 401, with `access-control-allow-origin` |
| `POST` 3 MB to a `Bytes` handler | 413 |
| `POST` 10 MB to a route with `DefaultBodyLimit::max(12 MiB)` | 200, all 10,485,760 bytes read |
| Three `POST /push` using `INSERT ... (SELECT COALESCE(MAX(seq), 0) + 1 ...) RETURNING seq` | 1, 2, 3 |
| `rusqlite::version()` with `bundled` | 3.55.0 |
