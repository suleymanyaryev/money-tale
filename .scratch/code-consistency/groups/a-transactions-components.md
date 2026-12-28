# transactions: components and pages
Files read: 68 (66 production files, plus the test support files `pages/search-page-setup.tsx` and `components/story-fixtures.ts`)

Paths are relative to `src/features/transactions/`. Files without a folder are in `components/`. Counts are of the 66 production files.

## 1 Forms
**How it is done:** No file uses react-hook-form, `checkResolver`, `Controller` or `register` (0 grep hits). There are two `<form>` elements.
- `change-form.tsx:33-38`: a form with a submit button ("Change N"), held in five `useState`s. A pure reader gives a change or a reason (`readManyChange`, :41). Errors wait for `isLeft`, set on blur or on a failed submit (:36, :82, :129, :142). A success empties the value (:71). A refusal stays in the form as `RefusedChange` (:158). There is no Cancel.
- `advanced-search.tsx:44`: applies while typing. Submit only closes it. "Clear all" remounts the fields with a `key` counter (:39, :67).

**Variants, where a refused field shows its reason:**
- `TextField`/`DateField` `error` prop (`text-sm text-danger`, no role): `change-form.tsx:129,142`, `many-name.tsx:38`
- `FormRow` `reason` + `reasonId` (`text-xs font-semibold text-danger`, `role="status"`): `form-row.tsx:17`, used by `chip-field.tsx:27`, `limit-filter.tsx:83`
- Own `<p>` with the same classes: `search-line.tsx:208`, `slip.tsx:82`, `entered-grid.tsx:238` (all `role="status"`), `create-product.tsx:104` (`role="alert"`)
- In the status line: `line-status.tsx:23-41`
- In place of the value: `field-row.tsx:30-33`

**Variants, when a value is refused:** on blur or submit (`change-form.tsx`); on blur or Enter (`limit-input.tsx:35-42`); as soon as nothing matches (`name-filter.tsx:41`, `many-name.tsx:29`); on Enter only for the last word (`search-line.tsx:52,99`).

**Variants, busy while saving:** state `isBusy` (`change-form.tsx:38`); state `entering`/`busy` (`quick-line.tsx:94-96`); ref `creatingRef` (`create-product.tsx:30`).

**Against the docs:** `change-form.tsx` departs from "A form with a Save button uses react-hook-form" if "Change N" counts as Save. The advanced search and the cells save while typing or on leaving, which the doc exempts.

## 2 Writes and their failures
**How it is done:** No component calls a write of `@/db`, uses `attempt`/`undo`, or has a `try`/`.catch` (0 hits). They call `../utils` functions as `void fn()`: `selection-pane.tsx:75`, `details-pane.tsx:113`, `slip.tsx:92`, `top-row.tsx:60`.

**Variants, how a failure comes back to the component:**
- Nothing comes back, the util reports it: `deleteSelection`, `closeReceipt`, `setDate`, `exportMatches`
- An array of refusals: `changeSelection` (`change-form.tsx:62-69`)
- `{ id } | { refusal: string }`: `createListName`, `createProduct` (`quick-line.tsx:258-264`, `create-product.tsx:47-56`)
- An outcome `{ saved, left }`: `enterLines` (`quick-line.tsx:203-206`)
- Through the store, as `useGrid.rejected[rejectionKey(...)]`: `slip.tsx:79`, `entered-grid.tsx:128`, `transfer-details.tsx:120`, `details-row.tsx:94`, `entered-row.tsx:59,75`, `transfer-entered-row.tsx:31,62`, `slip-field.tsx:36`

One component raises a message itself: `showMessage` in `quick-line.tsx:227`.
**Against the docs:** matches.

## 3 Stores
**How it is done:** Always read with a selector, one field each (43 selector lines, 0 whole-store reads): `entered-grid.tsx:64-67`, `transactions-list.tsx:93-96`.

**Variants, changing a store:**
- Through a util: `selectCell` (`grid-cell.tsx:70`, `entered-grid.tsx:160,180`), `noteReceiptRow` (`receipt-row.tsx:65`), `deselect` (`change-form.tsx:164`), `clearSelection` (`quick-line.tsx:396`)
- `useX.setState` in the component, 16 calls in 11 files: `change-form.tsx:51`, `search-line.tsx:86,179`, `entered-grid.tsx:102,174,183`, `transfer-details.tsx:107`, `quick-line.tsx:195,247`, `receipt-row.tsx:41`, `field-row.tsx:48,49`, `details-pane.tsx:105`, `transactions-list.tsx:134`, `list-header.tsx:86`, `back-to-list.tsx:11`

`entered-grid.tsx` does both with the same store.

**Variants, asking for the focus or an action:**
- Boolean in a store, `useEffect` in the component: `selection.changeAsked`, lowered by the component (`change-form.tsx:45-52`); `searchLine.focus`, lowered on blur (`search-line.tsx:60-64,179`); `details.focus` (in `hooks/use-details-fields.ts`)
- Part name in `useNextFocus`, through `useTakeFocus`: `slip.tsx:32`, `top-row.tsx:30`
- `useReceiptSwitch.subscribe` in an effect: `quick-line.tsx:241-251`

**Against the docs:** direct `setState` departs from "The functions that change it live in `utils`".

## 4 Commands (buttons only)
**How it is done:** A button shows its key with `KeyPill` (14 uses).
**Variants:**
- Id as a string literal, 10 uses: `search-line.tsx:195`, `add-button.tsx:10`, `slip.tsx:94`, `selection-pane.tsx:76,79`, `details-pane.tsx:130`, `list-header.tsx:63,104,105`, `matches-total.tsx:26`
- Id from a constant of `logic/form-keys.ts` with `useButtonCommand`, 4 uses: `change-form.tsx:42,154`, `quick-line.tsx:106,452`, `refused-change.tsx:16,40`, `advanced-search.tsx:40,132`
- `Kbd` always visible: `top-row.tsx:86`; `Kbd` and `KeyPill` together: `slip.tsx:94`
- No key shown, though the same action has a pill in the pane: `selection-bar.tsx:39,42`

**Against the docs:** docs silent.

## 5 Page and pane structure
**How it is done:** The page reads everything and hands it down as props. The chosen row is `useList.chosen`, the filters are in the URL, and `rightPane()` picks the right pane (`pages/transactions-page.tsx:168`). Three right panes each hold their own `<Pane number={2}>` and repeat `cn('grid min-h-0 min-w-0', !paneOpen && 'hidden lg:grid')`: `advanced-search-pane.tsx:26`, `chosen-pane.tsx:26`, `selection-pane.tsx:53`. Each then has `ScrollArea`, `BackToList` and a box with `px-5 pt-4 pb-36 lg:pb-5` (:31, :31, :61).

**Variants:**
- The list's `Pane` is in the page (:185). The add pane has two Panes and stays mounted, hidden by a page `<section>` (`transactions-page.tsx:252-255`, `add-pane.tsx:86,136`).
- Region name on `ScrollArea` (`advanced-search-pane.tsx:28`, `chosen-pane.tsx:28`), on an inner `<section>` (`selection-pane.tsx:57`), or on an outer one (`transactions-page.tsx:252`)
- `Pane` `start`: a util function (5 of 6 Panes: `transactions-page.tsx:188`, `chosen-pane.tsx:25`, `selection-pane.tsx:52`, `add-pane.tsx:90,136`), inline `querySelector` (`advanced-search-pane.tsx:25`)

**Keyboard:**
- A pure function in `logic` returns an action, the component runs it: `gridKey` (`entered-grid.tsx:153,178`), `detailsKey` (through `useDetailsFields`)
- `if` chains on `event.key` in the component: `quick-line.tsx:322`, `search-line.tsx:127`, `cell-editor.tsx:134`, `create-product.tsx:68`
- Esc: `matchesShortcut(event, 'escape')` (`selection-pane.tsx:30`), else `event.key === 'Escape'` (`advanced-search.tsx:52`, `quick-line.tsx:340`, `search-line.tsx:137`, `cell-editor.tsx:151`, `slip-field.tsx:52`)
- `isComposing` is checked in `search-line.tsx:128`, `name-filter.tsx:63` and `useNameField`, and not in `quick-line.tsx`, `cell-editor.tsx` or `create-product.tsx`

**Empty states:** `<p>` ending with a period (`transactions-list.tsx:170`, `transactions-page.tsx:276`), or a bold title and a line under it (`entered-grid.tsx:107`).
**Against the docs:** docs silent.

## 6 Reading data
**How it is done:** In the page: 13 `useLiveQuery`, 2 `useTransactions`, 1 `useLiveAnswer` (`transactions-page.tsx:59-92`). Until all have answered it returns `null` (:123-144). No file shows a loading text or a query error.
**Variants:**
- A component runs queries: `add-pane.tsx:66,71`
- A component reads through a feature hook: `useReceipts` (`closed-receipts.tsx:12`), `useLastPrice` (`entered-row.tsx:56`, `details-pane.tsx:67`), `usePurchases` (`quick-line.tsx:134`)
- Not answered yet is `?? []` instead of `null`: `add-pane.tsx:74-80`, and inside `useReceipts`/`usePurchases`
- Link ids parsed by `useTransactions` (`transactions-page.tsx:74,92`) or by `withLinkIds` by hand (:91)
- Lookup by id: a `Map` in the list tree (`transactions-page.tsx:153-164`), `array.find` in the add and details trees (`slip.tsx:35`, `reads-as.tsx:220-228`, `details-pane.tsx:63-101`, `top-row.tsx:31`)
- `filter(({ archived }) => !archived)` is repeated 8 times in 6 files: `slip.tsx:37`, `entered-grid.tsx:119,120`, `transfer-details.tsx:86`, `quick-line.tsx:140`, `details-pane.tsx:97,98`, `add-pane.tsx:138`, and once more in `transactions-page.tsx:150`
- Count, net and currency of the selection are computed twice, alike: `selection-pane.tsx:45-46`, `selection-bar.tsx:19-20`

**Against the docs:** docs silent.

## 7 Dialogs and popups
**How it is done:** No dialog or confirmation; delete goes at once. Popups are `SuggestionPopover` (6 files).
**Variants, the state behind a text field with suggestions:**
- Feature hook `useNameField`: `name-filter.tsx:27`, `many-name.tsx:23`
- Shared hook `useSuggestionField`: `create-product.tsx:31`
- By hand, with `moved` state, `highlighted` and `suggestionKey`: `quick-line.tsx:98-148,327`, `search-line.tsx:51-58,109`, `cell-editor.tsx:71-91,141`

**Variants, place:** the literal `'absolute inset-x-0 top-full mt-1'` (`name-filter.tsx:74`, `search-line.tsx:202`, `many-name.tsx:57`); a constant `popoverPlace` with different values (`quick-line.tsx:69`, `cell-editor.tsx:46`). `ExampleLines` is a hand-built popover, opened by `useState` (`quick-line.tsx:103`, `example-lines.tsx:15`).
**Against the docs:** docs silent.

## 9 Naming and file conventions
**How it is done:** 66 of 66 files have one named `export function` matching the file name, and no default export. Props are `interface XProps` (57 files); there is no `type` alias. Inner functions are declarations (43) more than arrows (13).
**Variants:**
- Props typed inline: `more-matches.tsx:2`, `back-to-list.tsx:6`, `cell-content.tsx:57`; another type used directly: `reads-as-cell.tsx:4`, `advanced-search-pane.tsx:11`
- A second component in a file: `AmountWithCurrency` (`cell-content.tsx:54`). JSX from an inner function: `slip.tsx:47`, `day-card.tsx:77`, `transfer-details.tsx:80`
- Borrowed props: `Parameters<typeof CellEditor>[0]['lists']` (`details-row.tsx:52`, `entered-row.tsx:36`, `grid-cell.tsx:27`, `slip-field.tsx:16`), `ComponentProps<typeof X>` (`selection-pane.tsx:25`, `chosen-pane.tsx:13`, `slip-row.tsx:8`, `transfer-entered-row.tsx:11`, `transfer-details.tsx:73`)
- Callback props are `on…`, except `edit` and `clear`: `name-filter.tsx:20`, `text-filter.tsx:7`, `limit-filter.tsx:12`, `search-line.tsx:35,37`, `advanced-search.tsx:23` (beside `onClear`, :24)
- Boolean props: 7 of 30 start with `is`. Both kinds stand together in `list-row.tsx:9-19` and `day-card.tsx:34-39`
- Wallet shape: written inline in most files, `Wallet` of `logic/wallet.ts` in `transfer-details.tsx:44`, `transfer-row.tsx:15`
- `@/shared` imports come before relative ones, but are mixed in 11 files: `slip`, `entered-grid`, `transfer-details`, `quick-line`, `receipt-row`, `reads-as`, `transfer-entered-row`, `details-pane`, `add-pane`, `transfer-row`, `transaction-row`

**Against the docs:** docs silent on all of these.

## 10 User-facing text
**How it is done:** Inline. Field labels are a `titles` record in the file: `transfer-details.tsx:27`, `details-row.tsx:20`, `entered-head.tsx:6`; also `names` in `advanced-search.tsx:27` and inline in `reads-as.tsx`.
**Variants:**
- Name not found: `No category “x”.` (`name-filter.tsx:53`), `no category` (`many-name.tsx:31`), `no item` (`create-product.tsx:40`)
- No value: `none` (`detail-value.tsx:54`, `transfer-details.tsx:126`, `reads-as.tsx:240`), `—` (`reads-as.tsx:43-151,247`), `No category` (`category-label.tsx:40`)
- `Nothing saved. …` and `Nothing saved: …` (`quick-line.tsx:199,262`); `Not kept: …` (`slip.tsx:83`, `entered-grid.tsx:239`) but `text · reason` (`field-row.tsx:32`)
- Same field: `Before discount` (`details-row.tsx:28`), `Was` (`reads-as.tsx:121`)
- Shift+Enter: `⇧ Enter` (`search-line.tsx:214`), `Shift+Enter` (`quick-line.tsx:160`)
- Popover keys: a literal repeated in `name-filter.tsx:75` and `many-name.tsx:58`, an own text in `search-line.tsx:203` and `create-product.tsx:88`, the default in `quick-line.tsx` and `cell-editor.tsx`

**Against the docs:** docs silent.

## 11 Styling
**How it is done:** Tailwind classes, joined with `cn`; no `clsx`.
**Variants:**
- `Button`: 17 uses in 12 files. Raw `<button>`: 10 in 9 files: `search-line.tsx:187`, `quick-line.tsx:445`, `filter-chip.tsx:12`, `receipt-row.tsx:60`, `list-row.tsx:51`, `last-price-hint.tsx:36`, `closed-receipt-button.tsx:19`, `list-header.tsx:81`, `top-row.tsx:56,71`
- `TextField`: 2 files (`change-form.tsx`, `many-name.tsx`). Raw text input: `search-line.tsx:166`, `cell-editor.tsx:173`, `create-product.tsx:93`, `limit-input.tsx:25`, `chip-field.tsx:35`, `slip-field.tsx:98`. `limit-input.tsx:43` repeats nearly all of `TextField`'s classes.
- Checkbox: raw, `size-4 accent-accent` both times (`selectable-row.tsx:34`, `advanced-search.tsx:105`)
- Repeated: `text-xs font-semibold text-danger` (5 files), `text-base font-bold` on `<h2>` (`selection-pane.tsx:64`, `details-frame.tsx:28`, `advanced-search.tsx:62`), the button classes of `list-row.tsx:60` and `receipt-row.tsx:75`

**Against the docs:** matches "Style with Tailwind"; silent on raw elements.

## 12 Dates, money, ids
**How it is done:** `useToday` once in the page, handed down as `today`; no `new Date` or `Intl`. Amounts for reading use `signedAmount` (14 calls, 11 files) or `unsignedAmount` (4 calls, 3 files).
**Variants:**
- Amount and currency joined by hand from `formatAmount`: `reads-as.tsx:111,122`, `details-pane.tsx:159`, `list-header.tsx:58,70`, `day-card.tsx:116`, `cell-content.tsx:70`, `top-row.tsx:49`
- Own `signed` helper, without the currency: `flow-card.tsx:14`
- No currency shown: `total-check-panel.tsx:25`, `closed-receipt-button.tsx:26`, `verdict.tsx:23`
- Colour by sign: `> 0 ? good : danger` (`receipt-row.tsx:88`, `transaction-row.tsx:53`, `details-pane.tsx:122`), `< 0 ? danger : good` (`transfer-row.tsx:59`), only `good` (`cell-content.tsx:69`)
- Counts: `toLocaleString('en-US')`, 7 times in 5 files (`change-form`, `selection-pane`, `selection-bar`, `refused-change`, `matches-total`); a plain number in `top-row.tsx:48` and `line-status.tsx:28`

**Against the docs:** docs silent on how an amount is joined with its currency.

## Skipped
None. `*.test.tsx` and `*.stories.tsx` were left out as the brief says.
