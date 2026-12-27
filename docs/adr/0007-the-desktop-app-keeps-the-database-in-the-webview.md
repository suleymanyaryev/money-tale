# The desktop app keeps the database in the webview

The **Desktop app** opens the same database as the **Web app**: SQLite in the webview's own storage (OPFS), not a file that the Rust side opens. This keeps one way of holding data for both apps, with no change to `src/db` and no second set of tests. The price is that the webview does not promise to keep the data and is slower than Chrome in places, so the desktop app writes an automatic **Backup** to a folder from its first version. The user chose this "for now" on 2026-12-27, from the trial's numbers alone.

A trial on macOS in a Tauri 2 window, with 20,000 transactions, gave:

| | Chrome 159 | Tauri window |
|---|---|---|
| Open to the list | 2.6 s | 2.7 s |
| Restore to the list | 3.2 s | 3.2 s |
| Find `car`, 12 runs | 96 ms, worst 100 | 107 ms, 3 of 12 about 960 ms |
| Find `a` (11,345 matches), 12 runs | 155 ms, worst 164 | 185 ms, 4 of 12 about 1,180 ms |
| Scroll at 2,000 px/s, frame gap | 16.7 ms, worst 18 | 17 ms, worst 40 |
| Scroll at 8,000 px/s, frame gap | 16.7 ms, worst 18 | 30 ms, worst 98 |

Keys and scrolling were driven by a script. The data stayed after quitting and after the app was built again and replaced. The cause of the finds that take about a second is not known.

## Considered Options

- A SQLite file on disk opened by the Rust side, through PowerSync's Tauri SDK. It has the same JavaScript interface, so the change would be small. Not chosen now: the SDK is alpha, its tests in CI are switched off, and its speed with large results is not measured. It is the way to go if the webview's storage proves too slow or loses data.
- A SQLite file on disk through our own Rust commands or `tauri-plugin-sql`. Rejected: a second data layer beside PowerSync, so the two apps would no longer share `src/db`.

## Consequences

- The data belongs to the bundle identifier `com.suleymanyaryev.moneytale`. Changing it makes the app open an empty store, though the old files stay on disk.
- Inside the Tauri window, lasting storage is always refused, so the desktop app does not ask for it. WebKit can delete the data in rare cases: its tracking prevention removes storage written by scripts after about 30 days on which the app runs with no click or key press. Whether that reaches a `tauri://` page was not verified.
- The automatic backup is what makes this safe enough. It is not optional in the desktop app. It covers the **Profile** that is open, each into a folder of its own.
- WebKit can keep a page that was left, for Back, with its database worker, which holds the files, and the page that follows then never opens the database. The desktop app ends that worker as the page is put away.
- The dev window is served from `localhost` and holds its own data, apart from the built app.
