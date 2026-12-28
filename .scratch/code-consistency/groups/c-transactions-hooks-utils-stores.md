# transactions: hooks, utils, stores, commands
Files read: 67 (21 hooks, 36 utils, 8 stores, `commands.ts`, `index.ts`). None skipped. Paths are relative to `src/features/transactions/`. Forms and dialogs do not occur here.

## 2. Writes and their failures
**How it is done:** Writes sit in `utils`, never in hooks or `commands.ts`. Actions started by a command or button run in `attempt('Could not …', work)`: 8 calls in 7 files (`utils/move-line.ts:14,34`, `utils/delete-transaction.ts:33`, `utils/delete-selection.ts:22`, `utils/change-selection.ts:22`, `utils/export-matches.ts:9`, `utils/offer-rate.ts:17`, `utils/receipt-actions.ts:36`). Undo is `showMessage(text, () => undo(async () => …))`: 5 of 5.

**Variants:**
- **Hand-written try/catch** with the same three steps (`instanceof IntegrityError` gives its message, else `console.error`, else a fixed text), 3 copies, each with another result:
  - `utils/enter-line.ts:14-32`: returns the reason as a string, `undefined` on success
  - `utils/create-list-name.ts:31-39`: returns `{ id } | { refusal }`
  - `utils/edit-cell.ts:210-222` (`keepOrReject`): puts the reason in the grid store, returns a boolean. Also used by `utils/edit-slip.ts:45,76` and `utils/edit-transfer.ts:44`
- **No failure handling:** all device settings, `utils/add-pane-settings.ts:11,17,24,25,29`. Callers use `void`: `commands.ts:118`, `utils/run-waiting-keys.ts:17`, `components/quick-line.tsx:178`, `components/list-header.tsx:52`, `components/top-row.tsx:60,69,75`. The same key on a receipt (`stepReceiptDate`, `utils/edit-slip.ts:73`) does report a failure. (`theme/utils/save-theme.ts:20-32` catches its `saveSetting`.)
- **Left to the caller:** `utils/delete-rows.ts:10`, `utils/discount-lines.ts:13`, `utils/save-receipt-line.ts:6`. `discount-lines.ts:17` itself throws `IntegrityError` to carry a `logic` reason out of a db callback.
- **Second run while the first is under way:** `unlessInProgress` guards delete and change (`delete-transaction.ts:33`, `delete-selection.ts:21`, `change-selection.ts:21`). `takeOut` and `addIn` (`move-line.ts`) and the receipt actions have no such guard.
- **What a refusal returns:** nothing (`move-line`, `receipt-actions`, `delete-*`), `Refusal[]` (`change-selection.ts:20-26`), string, object or boolean as above, or `CellChange | undefined` with `{}` for "unchanged" (`edit-cell.ts:96`, `edit-slip.ts:39`, `edit-transfer.ts:23`).
- `NameTakenError` is not used in the group.

**Against the docs:** `docs/architecture.md` says `attempt` and `undo` show an `IntegrityError` in the message. It is silent on inline refusals and on failed settings writes.

## 3. Stores
**How it is done:** 8 of 8 are `create<{…inline type…}>(() => ({…initial…}))`: fields only, no actions, named `use<File>` (`stores/list.ts:4`, `stores/grid.ts:6`). Nearly every field has a doc comment. All 24 reactive reads in hooks and `commands.ts` select one field or a derived value; none reads the whole store. Outside render: `.getState()` and `.setState()`.

**Variants:**
- **Where `setState` is called.** Mostly `utils`, but also:
  - hooks, 12 calls in 8 files: `use-details-fields.ts:51`, `use-filters.ts:14`, `use-folded.ts:24`, `use-list-keys.ts:63,120,122`, `use-search-to-list.ts:16`, `use-select-all.ts:16`, `use-take-focus.ts:10`, `use-transaction-search.ts:20,25,33`
  - `commands.ts:104,109,116`
  - 16 calls in 11 component files, e.g. `components/entered-grid.tsx:102,174,183`, `components/quick-line.tsx:195,247`, `components/list-header.tsx:86`
- **The same state change written out again:**
  - `useList.setState({ month: undefined })`, 7 places: `add-pane-settings.ts:10,16`, `edit-slip.ts:69,83`, `enter-line.ts:25`, `move-line.ts:40`, `open-add.ts:13`
  - `useDetails` to `{ editing: undefined, focus: false }`, 3 places: `choose-transaction.ts:13`, `fold-receipt.ts:6`, `use-details-fields.ts:51`
  - "nothing selected": `select-rows.ts:39` and `:48-54`
- **Reset to the start:** `forgetEntered` (`entered-actions.ts:43-51`) repeats the initial state of `stores/entered.ts:20-27` by hand.
- **"Request" fields, four shapes, no counter:**
  1. A boolean that an effect lowers: `searchLine.toList` (`use-search-to-list.ts:16`), `selection.allAsked` (`use-select-all.ts:16`), `selection.changeAsked` (`components/change-form.tsx:51`)
  2. A store of its own holding the name of the part, read with `subscribe`: `stores/next-focus.ts` and `use-take-focus.ts:14`
  3. A boolean that stays up while the focus belongs there: `details.focus` (`use-details-fields.ts:23-27`), `searchLine.focus`
  4. "Waits" fields that a util runs later: `receiptSwitch.enterWaits/rowWaits/daysWait` (`run-waiting-keys.ts:11`)

  `selection.listNumber` is a counter, but marks which list it is.
- **State outside a store:** module-level `newRowKeeps` (`edit-cell.ts:35`) and `inProgress` (`in-progress.ts:1`).

**Against the docs:** "A store file contains only the store. The functions that change it live in `utils`." `stores/receipt-switch.ts:34` exports a helper, `isUnsettled`. The `setState` calls in hooks, components and `commands.ts` depart from the second sentence if read strictly. Request stores: docs show only the counter of wallets (`count-request.ts`), with no rule.

## 4. Commands
**How it is done:** One hook, `useTransactionsCommands` (`commands.ts:45`), builds a `useMemo<Command[]>` of 24 commands and calls `useCommands(commands)`. Ids are kebab-case. Actions live in `utils`; `run` calls them.

**Variants:**
- **Unavailable:** `usable: …` on 14 of 24. One command, `open-details`, is left out of the array by a conditional spread (`:321-332`). It is also the only one with no `shortcut` and no `group`.
- **Run from another page:** 11 call `goToList()` first, 2 do so through `stepMonth`, `to-finish` navigates with `applyFilters`, `list-wallet` has `usable: onPage`. `clear-entered`, `date-back` and `date-forward` (`:266-291`) do none of these.
- **Titles:** "Subject: action" in 19 of 24. Plain phrase in 5: `search`, `advanced-search`, `to-finish`, `export-matches`, `add-transactions`.
- **Values that may be missing:** `usable` plus `!` in `run` (`:201,213,226,240,253,342`), or the util reads the store and returns (`deleteSelectedRow`, `delete-transaction.ts:78`).
- **Logic inside `commands.ts`:** `stepMonth`, `addRow`, `step` (`:102-120`) and the focus call of `list-wallet` (`:263`).

**Against the docs:** docs silent, beyond "`commands.ts` registers the feature's keyboard commands".

## 5. Page and pane structure: keys and focus
**How it is done:** The chosen row is an id in `useList`. Filters are in the URL, with a copy in `useSearchLine` (`pending`, `applied`). The keyboard is moved by finding the element in the DOM; refs are used in 2 hooks (`use-details-fields.ts:22`, `use-list-scroll.ts:29`).

**Variants:**
- **How the element is found:**
  - id with `CSS.escape`: `use-list-keys.ts:73`, `choose-transaction.ts:15`, `use-list-scroll.ts:42,53`
  - id without it: `commands.ts:263`, `use-take-focus.ts:11`, `grid-selection.ts:20`
  - `aria-label` text: `focus-list.ts:6`, `details-selection.ts:12`, `grid-selection.ts:16,29,51`
  - data attribute: `chip-keys.ts:4`, `grid-selection.ts:40`, `keep-edited-field.ts:10`, `open-search.ts:23`
- **Pane start functions `(pane) => void`:** `focusDetails`, `focusSelection`, `focusEntered`, `focusQuickLine`, but `startList` (`open-search.ts:56`). `:scope` is used in 4 and missing in `grid-selection.ts:16,52`.
- **Reading keys:** `matchesShortcut` (`use-list-keys.ts`, 10 calls); `event.key ===` (`use-name-field.ts:53-57`, `chip-keys.ts:24-34`); a pure `logic` function that returns an action (`use-details-fields.ts:33,54`). Only `use-name-field.ts:44` checks `isComposing`.
- **Row id to transaction id:** the helper `transactionOfRow` (`focus-list.ts:28`), and the same `slice(transactionStop('').length)` by hand in `use-list-keys.ts:71,111` and `focus-list.ts:53`.

**Against the docs:** docs silent.

## 6. Reading data
**How it is done:** Queries run in hooks (7 of 21) and in `commands.ts:58,61`, with `useLiveQuery`. Rows with link ids go through `useTransactions`, which parses the JSON text (3 calls). Derived data is computed in the hook with functions from `logic`.

**Variants:**
- **While loading:** `undefined` in `useAddPaneSettings`, `useTransactions`, `useMatches().found`. An empty list in `use-purchases.ts:5`, `use-receipts.ts:7-8`, `use-matches.ts:30`, `use-last-row.ts:19-20`, so "loading" and "none" look alike.
- **Nothing to ask for:** an `undefined` query (`use-matches.ts:25,28`), or a query with `''` or `[]` (`use-last-row.ts:13-14`, `use-purchases.ts:5`, `use-receipt-targets.ts:10`).
- **Rows of the query before:** `isCurrent` from `useLiveAnswer` (`use-matches.ts:35`), or comparing ids by hand (`use-purchases.ts:7`, `use-receipt-targets.ts:10-12`, `use-receipts.ts:10`).
- **Errors:** never shown; `useLiveQuery` only logs them.

**Against the docs:** docs silent on all three.

## 8. Function results
**How it is done:** Readings from `logic` are `{ ok: true, … } | { ok: false, reason }`, tested with `!reading.ok` (`edit-cell.ts:153`, `edit-transfer.ts:39`, `discount-lines.ts:16`). Reasons are strings.
**Variants:** `'refusal' in created` (`create-list-name.ts:30`, `edit-cell.ts:146,164`). See topic 2 for the rest.
**Against the docs:** "a draft or a reason"; the exact shape is not set.

## 9. Naming and file conventions
**How it is done:** Named exports only. Hooks are function declarations, one per file, in `use-<name>.ts`. Helpers with a body are `function`; single expressions are `const … =>`. Object shapes are `interface` (6), aliases are `type`.

**Variants:**
- **Hook option types:** `ListKeysOptions`, `NameFieldOptions`, against `ScrollTargets` (`use-list-scroll.ts:8`) and `ListedStops` (`use-place.ts:4`). `use-forget-chosen.ts:12` and `use-place.ts:18` type an argument inline.
- **Utils files:** one export named as the file (`apply-filters.ts`, `offer-rate.ts`), or many under a topic (`select-rows.ts`, `open-search.ts`, `focus-list.ts`).
- **`type Lists`** is derived again with `Parameters<…>` in 4 files: `edit-cell.ts:28`, `edit-slip.ts:20`, `edit-transfer.ts:12`, `grid-cell-edit.ts:9`.
- **Name clash with a db function:** namespace import (`receipt-actions.ts:1`), or alias (`edit-slip.ts:1`, where `stepDate` is also the name of another util, `add-pane-settings.ts:15`).
- **Constants for ids and keys:** `walletSelectId` has its own file (`wallet-select.ts`), `topDateId` sits in `grid-selection.ts:13`. `dateKey` is in `add-pane-settings.ts:6`, while the 3 other setting keys come from `@/db/setting-keys`.
- **Booleans:** `isDesktop` (`commands.ts:73`) against `desktop` (`use-folded.ts:10`); `isSearchOn` beside `searching`, `selecting`, `switching`.

**Against the docs:** docs silent.

## 10. User-facing text
**How it is done:** Inline in the util that shows it. Messages are sentences with a full stop.

**Variants:**
- **Failure text:** "Could not …" with a capital and a stop added by `attempt`, against lower case without a stop in returned reasons (`enter-line.ts:31`, `create-list-name.ts:38`, `edit-cell.ts:219`).
- **Success text:** participle last, "Transaction deleted." (`delete-rows.ts:45-47`); participle first, "Taken out of the receipt." (`move-line.ts:24,41`) and `${done} 3 transactions.` (`change-selection.ts:48`).
- **Singular and plural:** inline (`change-selection.ts:47`), separate sentences (`delete-rows.ts:42-48`), a `logic` helper (`linesText`, used in `discount-lines.ts:25`).

**Against the docs:** docs silent.

## 12. Dates, money, ids
**How it is done:** Today comes from `useToday()` and is passed down (`commands.ts:55`). Money uses `formatAmount`. New-row ids are `` `empty-${crypto.randomUUID()}` `` (`entered-actions.ts:54`, the only one).
**Variants:** `calendarDate(new Date())` in a util (`export-matches.ts:12`). Counts use `toLocaleString('en-US')` directly (`change-selection.ts:48`, `delete-rows.ts:45`; 7 more calls in the feature's components); `linesText` does not group digits. No shared helper exists.
**Against the docs:** docs silent.

## 15. Anything else
- **Two hooks for a text field with suggestions:** `hooks/use-name-field.ts` (used by `name-filter.tsx`, `many-name.tsx`) and `@/shared/suggestions/use-suggestion-field.ts` (used by `create-product.tsx` and by `items`). Both hold `moved` and use `highlighted` and `suggestionKey`. They differ in who owns the text, Escape, and `isComposing`.
- **The same `eslint-disable` with the same reason**, 4 times: `use-forget-chosen.ts:18`, `use-search-to-list.ts:12`, `use-select-all.ts:12`, `use-selected.ts:16`.
- **"Give up after `showLimit`"**, two versions of `giveUp`: `header-changes.ts:62` and `receipt-actions.ts:61`.
- **Removing keys from a record:** `withoutKey` (`edit-cell.ts:57,299`), or `Object.fromEntries(Object.entries().filter())` by hand (`entered-actions.ts:12,15`, `fold-receipt.ts:21`).
