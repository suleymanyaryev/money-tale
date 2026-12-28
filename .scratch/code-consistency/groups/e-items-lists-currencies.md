# Items, lists, currencies
Files read: 64 (items 21, lists 27, currencies 16). Paths are under `src/features/`. "Lists" means one shared implementation for five lists.

## Items against lists, side by side
| Topic | items | lists |
|---|---|---|
| Panes and grid | one page file builds grid, `Panes`, both `Pane`s: `items/pages/items-page.tsx:43-124` | split: grid in `lists/pages/lists-page.tsx:6`, `Panes` in `lists/components/list-tab.tsx:59`, pane content in `chosen-entry.tsx` |
| While loading | whole page is `null`: `items-page.tsx:30` | title and tabs stay: `list-tab.tsx:37-40` |
| Leaving the page | choice is kept | choice is cleared on unmount: `list-tab.tsx:30` |
| Choosing a row | raw `useChosenItem.setState`, 6 places (topic 3) | helper `chooseEntry`: `lists/utils/choose-entry.ts:3` |
| Choice from the URL | none | People only, `?person`, copied to the store in an effect: `people-page.tsx:8-13` |
| Delete that is not allowed | button always shown; the database refuses and the message says why: `item-action-bar.tsx:35` | button hidden, reason shown under it: `entry-action-bar.tsx:38-44` |
| Delete command | off only for children, or while a product row has the keyboard: `items/commands.ts:24,44` | off when `whyNotDelete` gives a reason: `lists/commands.ts:75` |
| Merge target check | `items.length > 1`: `items/commands.ts:22` | `mergeChoices(...).length > 0`: `lists/commands.ts:23` |
| Delete/merge functions | plain exports, `items/utils/item-actions.ts:7,16` | made per list by the factory `listOf`, `lists/utils/lists.ts:80-104` |
| Save | page calls `saveItem`: `items-page.tsx:104` | `list.save` from the config: `chosen-entry.tsx:36` |
| `_` in a name | not checked: `items/logic/item-form.ts:15` | refused: `lists/logic/entry-form.ts:26` |
| Pane's middle part | passed as `children` (products) | built in (`LatestTransactions`), plus a `debts` slot |
| h1 | inside the `ScrollArea`: `items-page.tsx:57` | outside it, does not scroll: `list-tab.tsx:33,69` |

The same in both: arrow keys and Enter, focus of the chosen row, "deleted in another tab" lookup, merge Combobox, form setup.

## 1. Forms
**How it is done:** 3 of 3 field forms use react-hook-form with `checkResolver`, `values`, `keepDirtyValues`, `reValidateMode: 'onSubmit'`, `register` for text and `Controller` for `Combobox`/`DateField`: `items/components/item-pane.tsx:33`, `lists/components/entry-pane.tsx:51`, `currencies/components/rate-form.tsx:40`. All reset with `keepFieldsRef: true` (same 2-line comment three times). Field errors go to the field's `error` prop; `errors.root` is a `<p role="alert" className="text-danger">` above Save (below it in the rate form).
**Variants:**
- `keepErrors: true` in `resetOptions`: item-pane:36, entry-pane:58. Missing: rate-form:43.
- Dropping errors: literal arrays, twice each, in item-pane:66,92 and rate-form:66,87; one `dropErrors` constant in entry-pane:64.
- `Controller` inline (item-pane:77, rate-form:78) or in its own component (`lists/components/entry-date.tsx`).
- After a save: stays open (item, entry); `onSaved()` closes it (rate-form:55). Only the rate form has Cancel (:97) and an `aria-label` (:64).
- `useState` with `preventDefault` and a submit button: `currencies/components/first-start.tsx:11-22`.
- No form, saves on blur or Enter, own error state: `items/components/product-cell.tsx:14-29`.
**Against the docs:** the three match. `first-start.tsx` has a submit button ("Continue with ...") and no react-hook-form; the document speaks only of "a Save button". `product-cell` matches (saves without a Save button).

## 2. Writes and their failures
**How it is done:** delete, merge and move are `...WithUndo` functions in `utils`: `attempt('Could not <verb> the <noun>', ...)`, write, `showMessage(text, () => undo(...))`. 8 of 8: `item-actions.ts:7,16`, `product-actions.ts:21,29,37`, `lists.ts:86,94`, `delete-rate.ts:5`.
**Variants:** saving is a hand-written try/catch, 5 places, with four outcomes:
- `NameTakenError` to the field, `IntegrityError` to root, else a general text: `item-pane.tsx:50-59`, `entry-pane.tsx:72-81` (same code).
- No `IntegrityError` branch: `rate-form.tsx:56-59`. `saveRate` can throw one (`src/db/rates.ts:24,29`), and it then shows the general text and is logged.
- A util that returns the reason or `undefined`: `product-actions.ts:8-19`.
- A hook with `saving`, `failed`, `message`: `currencies/hooks/use-save-main-currency.ts`. `main-currency-settings.tsx:14` shows its message; `first-start.tsx:12,31` ignores it.
- What the write returns for undo: `{ row, move }` for items and products (`item-actions.ts:18`), `{ row, moved }` for lists (`lists.ts:96`).
**Against the docs:** docs silent on save failures; undo matches.

## 3. Stores
**How it is done:** 6 stores, all `create<T>(() => ({...}))` with state only and no actions; read with selectors. File `chosen-item.ts` gives `useChosenItem` with field `chosen`. 5 of 6 have a named interface; `items/stores/focused-product.ts:4` has an inline type. currencies has no store.
**Request store:** `merge-select.ts` in both features, copies except `itemId`/`entryId`: an id plus the counter `focusRequest`, raised by `openMergeSelect` (`utils/open-merge-select.ts`, also copied). An effect takes the focus: `item-action-bar.tsx:24`, `entry-action-bar.tsx:26`.
**Variants:** where a store is changed:
- in a `utils` function: `open-merge-select.ts` (both), `choose-entry.ts`, `item-actions.ts:11,19,20`, `lists.ts:98`
- `setState` directly in a component or page, 9 places: `item-list.tsx:22,30,52`, `items-page.tsx:94`, `product-row.tsx:28,48`, `list-tabs.tsx:27`, `list-tab.tsx:49,73`
**Against the docs:** "The functions that change it live in `utils`": the 9 places depart.

## 4. Commands
**How it is done:** 3 of 3 `commands.ts` export `use<Name>Commands`, build a `useMemo<Command[]>`, call `useCommands`, and carry the same comment. "Enabled" is `usable`; the page is read with `useRouterState`.
**Variants:**
- Action in the command: `run` calls a util or navigates (items 2, lists 9, currencies 1). Action pressed through a button: a `ListedCommand` constant in `logic` + `onlyListed` + `useButtonCommand` (`items/logic/product-keys.ts`, 3; `currencies/logic/change-rate-key.ts`, 1).
- `KeyPill` id: string literal in 7 (`all-rates.tsx:17`, `item-action-bar.tsx:33,36`, `entry-action-bar.tsx:36,40`, `list-tabs.tsx:49,50`); `key.id` in 4 (`product-row.tsx:96,105,116`, `rate-card.tsx:60`).
- Ids are verb-noun (`merge-item`, `delete-entry`, `change-rate`), except `lists-people` and its four siblings (`lists.ts:85`), `all-rates`, `previous-list`.
- Hook name: `useItemCommands`, `useCurrencyCommands` (singular), `useListsCommands` (plural).
**Against the docs:** matches; naming silent.

## 5. Page and pane structure
See the table. Shared by both: `focusChosenRow`/`focusFirstControl`, `arrowRow`/`enterRow`, `aria-pressed` buttons with one Tab stop, row focus through `document.querySelector('#item-<id>')` or `#entry-<id>` inline in the list component, a new `key` per row, `data-phone-back`.
**Empty states:** same card copied (`items-page.tsx:59`, `list-tab.tsx:78`); smaller ones in `products-table.tsx:43`, `latest-transactions.tsx:17`, `event-timeline.tsx:15` (plain text).

## 6. Reading data
**How it is done:** `useLiveQuery(query)` only, 13 calls: commands 3, page 3, components 6, hook 1 (`use-main-currency.ts:7`).
**Variants:**
- In the page (`items-page.tsx:26-28`), or in components (`list-tab.tsx:27`, `chosen-entry.tsx:19`, `rates-settings.tsx:14-15`, `main-currency-settings.tsx:17-18`).
- Loading: `null` in `items-page.tsx:31`, `rates-settings.tsx:26`, `first-start-gate.tsx:16`; partial page in `list-tab.tsx:39`; treated as empty in `chosen-entry.tsx:27,34` (`latest ?? []`, so "None" can show first) and as false in `(useLiveQuery(q)?.length ?? 0) > 0`, 3 times (`currencies/commands.ts:12`, `main-currency-settings.tsx:17,18`).
- Derived data: in `logic` (`itemTree`, `sortEntries`, `ratesAround`) or in the component (`rates-settings.tsx:29-41`, `all-rates.tsx:11`, `products-table.tsx:35`, `item-list.tsx:15`).

## 7. Dialogs, confirmations and popups
**How it is done:** no dialog and no delete confirmation; every delete acts at once with Undo.
**Variants for merge:**
- Item and entry: open state in a store, `Combobox` "Merge into", then a button "Merge into X".
- Product: open state in `useState` (`product-row.tsx:41`), a typed field with `SuggestionPopover` (`product-target.tsx`), acts on pick with no second button, focus returned by `goBack` (:54). Products come back as names and are looked up by name (`products-table.tsx:67-78`).
- Neither Combobox merge has a Cancel; the product field has Esc.
**A blocked delete has three forms:** message after the try (item), hidden button with reason (entry), disabled button with `aria-describedby` (`product-row.tsx:107-111`).

## 8. Logic functions
**How it is done:** form checks are `check<X>Form(values)` and return `{ ok: true; draft } | { ok: false; errors }`, 4 of 4, with `<X>Values`, `<X>Draft`, `<X>FormResult`.
**Variants:**
- `errors` type written out (`item-form.ts:13`, `rate-form.ts:18`) or `Partial<Record<keyof EntryValues, string>>` (`entry-form.ts:19`).
- `{ ok; reason }`: `readUsualUnit` (`products.ts:25`). Reason or `undefined`: `whyNotDelete` (`entries.ts:42`).
- Reason text: sentences ("Type a name.", "Pick the day the rate starts.") or fragments ("no unit", `products.ts:37`; "not a date, such as ..." from `@/shared/date`). Both styles can show in one field: `rate-form.ts:22`.
- `mergeChoices` exists in both features with different results: `{ id, label }` (`item-tree.ts:26`), full entries (`entries.ts:38`).
- The Turkmen `Intl.Collator` and its comment are copied: `item-tree.ts:7-8`, `entries.ts:30-31` (also in debts and categories).
- `RateDraft` is declared in `currencies/logic/rate-form.ts:11` and `src/db/rates.ts:14`.

## 9. Naming and file conventions
**How it is done:** kebab-case file named after its one component; named exports only; 34 of 34 components are `function` declarations; `interface` for objects, `type` for unions. Props are `interface <Component>Props`, not exported: 20 of 24 components with props.
**Variants:**
- Inline props type: `product-count.tsx:1`, `list-tabs.tsx:11`, `first-start.tsx:10`, `first-start-gate.tsx:6`.
- Helpers: mostly an arrow for one expression and `function` for a body. Exceptions: `shareOfYear` is an arrow with a body (`entries.ts:55`); `mergeChoices` is a `function` in items and an arrow in lists.
- Undo actions: `deleteWithUndo` without a noun (items, lists) or `deleteProductWithUndo`, `deleteRateWithUndo`.

## 10. User-facing text
Strings are inline everywhere; no messages file.
**How it is done:** "The X could not be saved. Try again." (5 places); "Could not <verb> the X" (8); "X deleted." without the name; "“A” merged into “B”.".
**Variants:**
- "Your choice could not be saved. Try again.": `first-start.tsx:33`, for the same write as `main-currency-settings.tsx:14`.
- Blocked delete: "Cannot be deleted while it has transactions." (`entries.ts:44`), "A product cannot be deleted while a transaction uses it. Merge it into another one." (`products-table.tsx:88`), "“X” has transactions. Merge it into another item first." (`src/db/items.ts:139`).
- Article: items write "an item"; lists build `Choose a ${noun}`, which gives "Choose a event" (`list-tab.tsx:112`, `entry-action-bar.tsx:50`).

## 11. Styling
**How it is done:** `cn` for conditional classes (10 calls), plain strings otherwise; `Button` for all but list rows.
**Repeated strings:**
- `overflow-hidden rounded-xl border border-edge bg-surface`: `item-list.tsx:35`, `entry-list.tsx:35`, `currency-options.tsx:12`, `latest-transactions.tsx:23`
- `rounded-xl border border-edge bg-surface px-4 py-10 text-center`: `items-page.tsx:59`, `list-tab.tsx:78`
- `-outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]`: `item-list.tsx:56`, `entry-list.tsx:52`
**Raw inputs:** `product-cell.tsx:33`, `product-target.tsx:41` (own field classes, with `role="alert"`; `TextField` has no such role on its error), radios in `currency-options.tsx:18`.

## 12. Dates, money, ids
**How it is done:** `useToday()` (`rates-settings.tsx:16`, `event-timeline.tsx:11`); `whyNotDate`, `parseRate`, `formatAmount` from shared; ids are made in `src/db`.
**Variants:**
- Date text: shared `dayText` (`latest-transactions.tsx:31`, `entries.ts:72`) or an own `formatDate` with its own months (`currencies/logic/rates.ts:14-19`), 4 uses in `all-rates.tsx:24,26` and `rate-card.tsx:52,54`. Same pattern, "20 Dec 2026".

Skipped files: none.
