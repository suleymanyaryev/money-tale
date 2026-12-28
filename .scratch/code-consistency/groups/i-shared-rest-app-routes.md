# shared: the rest, app, routes
Files read: 61 (57 TypeScript files, `styles.css`, `vite-env.d.ts`, `bun-test-setup.ts`, one sample JSON). Of `category-icons.ts` only the head, the tail and part of the icon list were read. Counts leave out tests and stories. Paths are under `src/`.

## 12 Dates
**How it is done:** `shared/date/calendar-date.ts` has `dayText` ("20 Dec 2026"), `weekdayText`, `dateTimeText`, `readCalendarDate`, `whyNotDate`, `calendarDate`.

**Variants, formatting a day by hand:** 7 `toLocaleDateString('en-GB', …)` calls in features, all in `transactions/logic`, and 1 in `db`:
- `features/transactions/logic/day-cards.ts:67`, `:86`, `details.ts:101`, `days.ts:16`, `last-price.ts:116`, `period.ts:22`, `months.ts:14`; `db/transaction-rows.ts:161`. Most use a pattern that shared lacks (long weekday, month only, year only when it differs).
- `features/transactions/logic/last-price.ts:115` has a local function also named `dayText`, with another signature.
- `features/currencies/logic/rates.ts:14-19` `formatDate` builds the same "20 Dec 2026" from its own month array (used in `all-rates.tsx:24,26`, `rate-card.tsx:52,54`). It writes "Sep"; `en-GB` in current ICU writes "Sept" (known behaviour, not run here).

**Variants, date text to `Date` or a number:** 7 ways.
- local, checked: `readCalendarDate`, `shared/date/calendar-date.ts:8`
- local, unchecked: `dateOf`, `features/transactions/logic/days.ts:4` (used by 5 other files there)
- local, from text `T00:00`: `db/transaction-rows.ts:161`
- UTC, text `T00:00:00Z`: `shared/date/calendar-date.ts:18` (while `weekdayText`, `:26` in the same file, is local)
- UTC day number: `features/lists/logic/entries.ts:52`
- `Date.parse(date)`: `features/backup/logic/backup-due.ts:28`
- split only: `features/currencies/logic/rates.ts:17`

**Today:** `useToday()` in 8 components and hooks (`features/debts/pages/debts-page.tsx:21`, `features/wallets/pages/wallets-page.tsx:38`). Outside React `calendarDate(new Date())` is written out in 3 utils (`debts/utils/forgive-with-undo.ts:9`, `wallets/utils/wallet-actions.ts:26`, `transactions/utils/export-matches.ts:12`), and from a kept `now` in `backup/utils/back-up-now.ts:32`. There is no `today()` helper.

**Timestamps:** `toISOString()` 43 times in 15 `db` files and once in `features/backup/utils/back-up-now.ts:27`. No helper. Mostly `const now = new Date().toISOString()`; inline in the SQL arguments elsewhere (`db/items.ts:56`, `db/units.ts:118`); `Date.now()` first in `db/debts.ts:81`, `db/transfers.ts:81,196`.

**Months and durations:** `YYYY-MM` is `slice(0, 7)` or a hand-built `padStart` (`transactions/logic/months.ts:4-10`). A day is `24 * 60 * 60 * 1000` (`backup-due.ts:3`) and `86_400_000` (`entries.ts:52`); other times are products (`pwa/utils/update.ts:4`, `backup/components/automatic-backup.tsx:8`) or plain numbers (`use-today.ts:13`, `download-file.ts:7`).

**Against the docs:** the architecture gives `shared/date` "how a date and a time are read and written"; the hand-made formats depart from the spirit of that. Silent on timestamps.

## 12 Money, quantities, ids
**How it is done:** all parsing goes through `parseAmount`, `parseQuantity`, `parseRate`; no `toFixed` or `parseFloat` in the source.

**Variants, amount with its currency:** `shared/money/amount-text.ts` has `signedAmount` (21 calling lines) and `unsignedAmount` (11). A third form, minus shown and plus not, has no helper: `${formatAmount(x, currency)} ${currency}` is written by hand 18 times:
- features/debts: `logic/active-wallets.ts:19`, `components/total-card.tsx:17`
- features/lists: `components/latest-transactions.tsx:33`
- features/wallets: `components/amount.tsx:8` (a component for just this), `debt-totals-link.tsx:25,31`
- features/backup: `components/restore-dialog.tsx:130`
- features/transactions: `logic/transfer-reads-as.ts:50,77`, `logic/debt-reads-as.ts:29`, `utils/discount-lines.ts:24`, `components/reads-as.tsx:111,122`, `details-pane.tsx:159`, `list-header.tsx:58`, `top-row.tsx:49`, `day-card.tsx:116`, `cell-content.tsx:70`

`minor > 0 ? '+' : ''` is also repeated in `transactions/components/flow-card.tsx:15` and `transactions/logic/signed-amount.ts:25`.

**Counts of things:** `toLocaleString('en-US')` on 11 lines in features, no helper (`transactions/components/refused-change.tsx:22,30,35`, `backup/components/backup-reminder.tsx:10`).

**Rounding a quotient, half up:** `roundedQuotient` (`shared/quantity/quantity.ts:66`), and the same formula inline in `shared/money/money.ts:80` and `:91`.

**Main currency id:** always `mainCurrencyKey`. **Rate of a date:** `listRate`, and an SQL lookup in `db/transaction-rows.ts:157`, which the architecture documents.

**Ids:** `crypto.randomUUID()` directly everywhere: 18 in `db`, 3 in features. No helper; no other way.

**Names compared without case:** `toLowerCase() === toLowerCase()` by hand in 13 files (`shared/quantity/quantity.ts:93`, `transactions/logic/typed-name.ts:7`, `db/new-names.ts:32`, `db/categories.ts:157`); no shared helper. **Sorting names:** `new Intl.Collator('tk', { sensitivity: 'accent' })` is declared 4 times: `debts/logic/people-with-debts.ts:9`, `lists/logic/entries.ts:31`, `items/logic/item-tree.ts:8`, `categories/logic/category-tree.ts:26`.

**Against the docs:** docs silent, except the rate lookup.

## 8 Logic functions
**Result shapes in shared:**
- `{ ok: true; … } | { ok: false; reason }`: 5 (`parseAmount` `money.ts:18`, `sumAmount`, `parseRate`, `parseQuantity`, `readSize` `quantity.ts:97`). Three have a named type (`ParsedAmount`, `ParsedRate`, `ParsedQuantity`); `readSize` has it inline.
- reason or `undefined`: 4. Named `whyNotDate`, `whyNotUnitName`, `whyNoSize`, but `periodProblem` (`period.ts:10`).
- value or `undefined`: `readCalendarDate`, `keyIfRight`, `openProtectedBackup`, `tabProfile`, `listRate`.
- mixed: `readProtectedBackup` (`protected-backup.ts:51`) returns `undefined`, `'damaged'`, `'newer'` or the object.

**Verbs for typed text:** `parse…` (amount, rate, quantity), `read…` (`readSize`, `readCalendarDate`), none (`sumAmount`). Features use `read…` almost only.

**Same contract, different rules:** empty text is 0 for `parseAmount` (`money.ts:21`) and refused by the other two. `parseAmount` and `parseRate` drop spaces, `parseQuantity` does not. `parseRate` and `parseQuantity` refuse zero themselves; `parseAmount` accepts it, so callers check.

**Reason text:** in shared always a lower-case fragment without a full stop ("not a number, such as 19.5"). Feature forms mix these with sentences in the same field error: `currencies/logic/rate-form.ts:22`, `debts/logic/settle-form.ts:26` against `:29`, `lists/logic/entry-form.ts:31` against `:37`, and `:44`. "Above zero" is worded "must be above zero", "a rate must be above zero", "A rate must be above zero." (`db/rates.ts:24`), "Type an amount above zero." (`settle-form.ts:29`).

**Formatter names:** `format…` (`formatAmount`, `formatQuantity`), `editable…` (`editableAmount`), `…Text` (`dayText`, `unitText`, `backupFolderText`), adjective (`signedAmount`). `formatAmount` is for reading and `editableAmount` for a field, while `formatQuantity` is the field form ("What parseQuantity reads back").

**Against the docs:** "a draft or a reason" is documented for forms only; otherwise silent.

## 9 Naming and file conventions
**How it is done:** only named exports, no default export in `src`. `interface` for objects, `type` for unions and derived types (no exception in the group). `function` for components, hooks and bodies with several statements (49 exports); `const` arrow for a single expression (25 exports).

**Variants:**
- Props: named `…Props` interface in 2 files (`category-icon.tsx:4`, `sidebar.tsx:13`), inline type for the other 7 components with props (`key-badge.tsx:4`, `shortcuts-dialog.tsx:89,177,200`, `database-gate.tsx:14,73`, `app-shell.tsx:36`), up to 3 props.
- Handler inside a component: arrow `giveBack` (`shortcuts-dialog.tsx:104`), function `startOver` (`app-shell.tsx:44`).
- Several components in a file: `shortcuts-dialog.tsx` (4), `database-gate.tsx` (2); one in the others.
- File names: the one function (`save-file.ts`, `use-today.ts`, `one-word.ts`, `list-rate.ts`) or a topic (`money.ts`, `rate.ts`, `period.ts`, `quantity.ts`, `amount-text.ts`).
- Imports between shared folders use `@/shared/…`, except `download/save-file.ts:1-2` and `undo/undo-actions.ts:1` (`../`). Inside one folder `./`, except `money/list-rate.ts:1` (`@/shared/money/currencies`).

**Against the docs:** silent; the relative-import rule covers features only.

## 14 Shared primitives, app, routes
**Routes:** 11 of 14 files are one line, `createFileRoute(path)({ component: XPage })`. Search params: `routes/index.tsx:5` takes `readSearch` from the feature; `routes/lists.people.tsx:6` writes the check inline. `__root.tsx:23-30` has the markup of the "not found" page in the route. **Against the docs:** that markup departs from "a route mounts a page … and does nothing else"; both checks fit.

**Two helpers for nearly the same job:**
- Prefix key on a control: `app/key-badge.tsx` (takes `shortcut`, bordered) and `shared/commands/key-pill.tsx` (takes a command id, filled). Different classes.
- Waiting for work before leaving: `shared/profile/pending-writes.ts` and `shared/desktop/before-window-closes.ts` each hold a module variable with the same `nothing` default. `setWriteAtExit` and `beforeWindowCloses` return a cleanup; `setWaitForWrites` does not.
- Whole-screen message: `shared/ui/data-not-opened.tsx:14`, `database-gate.tsx:63` and `__root.tsx:24` repeat `grid h-full place-content-center … p-6`.
- Is a page open: `openPath === to || openPath.startsWith(`${to}/`)` in `app-shell.tsx:59`, `shortcuts-dialog.tsx:99`, `shared/commands/commands.ts:64`. Features compare `pathname === '/x'`.

**Desktop or web:** `isDesktopApp` is read in 13 files besides its own. Only `saveFile` hides the branch in a helper; elsewhere the caller branches.

## 4 Commands
**How it is done:** `use…Commands` hook per feature, called by `app-shell.tsx:75-85`; list in `useMemo`. `shortcuts-dialog.tsx:17` uses a module constant instead.
**Variants:** the hook name is singular in 4 (`useWalletCommands`, `useItemCommands`, `useCategoryCommands`, `useCurrencyCommands`), plural in 3 (`useDebtsCommands`, `useListsCommands`, `useTransactionsCommands`). The three `theme-*` commands and `exit-profile` are written in the shell (`app-shell.tsx:68-71`), not in their features.
**Against the docs:** `commands.ts` "registers the feature's keyboard commands"; those 4 have no key, so this is not a clear departure.

## 7 Dialogs
Base UI `Dialog` directly; no shared dialog primitive. `shortcuts-dialog.tsx:132-136` repeats the backdrop string `fixed inset-0 z-40 bg-black/50` (4 dialogs in `src`), and its popup string is identical to `restore-dialog.tsx:57`; `delete-profile-dialog.tsx` differs only in `max-w-sm`. Open state: in the command store with `open={open}` (shortcuts, palette), or mounted while open (restore, delete profile). Focus back: `finalFocus` in shortcuts and delete profile. Docs silent.

## 10 User-facing text
Always inline. Same action, two wordings: "Fold sidebar" (`sidebar.tsx:26`) and "Fold the sidebar" (`app-shell.tsx:63`); "Exit profile" (`app-shell.tsx:71`, `data-not-opened.tsx:34`) and "Exit <name>" (`sidebar.tsx:101`).

## 11 Styling
`cn` for conditional classes; `clsx` is imported only in `lib/cn.ts`. Raw `<button type="button">` 3 times in `sidebar.tsx` and once in `phone-nav.tsx`, whose class string is a near copy of its links (`:18`, `:27`). Error-screen `h1` is `text-lg`; page titles are `text-xl`.

## 15 Storage keys and failures
- **Keys:** a constant (`shared/profile/tab-profile.ts:20`, `app-shell.tsx:32`, `db/setting-keys.ts`, `db/backup.ts:25-31`, `transactions/utils/add-pane-settings.ts:6`), or the literal `'theme'` repeated in `theme/utils/apply-theme.ts:19`, `save-theme.ts:21`, `hooks/use-theme.ts:9`.
- **A failed setting write:** ignored with `void` for the sidebar (`app-shell.tsx:34`); logged, reverted and shown for the theme (`save-theme.ts:18-30`).
- **Unknown error to text:** `error instanceof Error ? error.message : String(error)` in `database-gate.tsx:33` and `profiles/hooks/use-profile-list.ts:19`.
- Docs silent.
