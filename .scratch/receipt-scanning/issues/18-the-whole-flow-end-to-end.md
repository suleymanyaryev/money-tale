# 18: The whole flow, end to end

**What to build:** The milestone is proven as a whole on the merged branch: the end-to-end tests of the main flow, the checks that only a person can do, every "Done when" check of the milestone walked against the code, and the documents brought up to date.

Spec: `../spec.md` (Testing Decisions 5 and 6; Further Notes). The checks: `docs/milestones/12-receipt-scanning.md`. The helper in `e2e/` that answers as an endpoint and sets it in Settings is ticket 15's.

**Blocked by:** 08, 09, 10, 11, 12, 13, 14, 15, 16, 17

**Status:** ready-for-agent

- [ ] One end-to-end test, in Chrome and WebKit, with an endpoint answered by the test: set the endpoint in Settings by keyboard, scan a JPEG, see a matched row and a marked row, fix a row, accept, restart the browser, and find the receipt saved and open, with the right wallet balance
- [ ] That test runs on the built app with its service worker, so it also proves that the worker leaves a request to the endpoint alone; this was read from its config and not yet run
- [ ] The same test, a second time at the same shop, finds the rows matched without a mark
- [ ] An end-to-end test: after a key press on the page, a refresh with a proposal open raises the browser's question (Playwright's `dialog` of type `beforeunload`), and a second tab shows no proposal. If WebKit does not report the dialog, the test checks there that the listener is set, and says so
- [ ] An end-to-end test: discard leaves no transaction, item or shop
- [ ] During the tests no request goes to another address than the app's own and the endpoint the test set; a test fails on any other
- [ ] Each "Done when" check of the milestone file is walked against the merged branch and ticked in that file when it holds; one that does not is named with its reason
- [ ] The checks that say "no" or "only" are searched for in the whole branch again: no amount, person or note in a request; no photo in any storage; the key in no backup; nothing saved before Accept; no `beforeunload` question on a reload that the app itself makes; no proposed row or header field that writes to the database
- [ ] Done by hand and written under `## Answer`: one scan against a real endpoint of each style, and one in the desktop app against an endpoint that refuses a browser. They need keys from the user: ask for the names of the environment variables
- [ ] What was done by hand is copied into the pull request's body, with the known limits of the spec ("Known limits, to say in the pull request") and the answers to the list of issue 12
- [ ] The timed evening with four long receipts is left to the user and named as open in the report
- [ ] `README.md` says what scanning needs (an endpoint and a key of the user's own) and what it sends
- [ ] `docs/architecture.md` has the `scanning` feature in its table, what `transactions` gained, `shared/receipt-reading`, the `fetch` of `shared/desktop`, and the wide `Dialog`
- [ ] `pnpm check`, `pnpm build && pnpm e2e` and `pnpm build && pnpm e2e:webkit` pass
- [ ] `CHANGELOG.md` is not touched: the changelog session with the user comes after this ticket
