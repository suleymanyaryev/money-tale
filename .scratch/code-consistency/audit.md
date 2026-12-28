# Code consistency audit

Date: 2026-12-28, on `main` at `02a306b1`. Read-only: no source file was changed.

What this is: the places where `src/features`, `src/shared`, `src/db`, `src/app` and `src/routes` do the same job in more than one way. Tests, stories and `e2e` were not read. Each entry gives the ways found, a recommended way, and the level that could hold it. Nothing here is decided: the recommendations are proposals for the settling session.

How it was made: nine subagents each read one group of files (561 files in all) and described how fifteen topics are done there. Their reports are in `groups/`, with a path and line for every claim. The counts below were taken again with grep. One file, `src/shared/category/category-icons.ts`, was read only in part.

Levels, strongest first: **primitive** (shared code that leaves one way), **lint** (an ESLint rule with a message), **test** (a structure test), **recipe** (a skill that points at the reference files), **standard** (a line in `CODING_STANDARDS.md`).

## Possible defects found on the way

These are not style. Each was read in the code; none was reproduced in a running app.

| # | What | Where |
|---|---|---|
| D1 | Undoing a category merge moves every transaction back, also one that was given another category since. Items, products, units and the named lists move back only rows that still have the kept entry. | `src/db/categories.ts:334-359` against `src/db/items.ts:151-170` |
| D2 | Adding an item refuses `_` in its name; saving an item accepts it, and the item form does not check it. | `src/db/items.ts:15` against `:38`; `features/items/logic/item-form.ts:15` |
| D3 | "Choose a event". | `features/lists/components/list-tab.tsx:112`, `entry-action-bar.tsx:50` |
| D4 | The rate form has no `IntegrityError` branch, so a refusal of `saveRate` shows "The rate could not be saved. Try again." | `features/currencies/components/rate-form.tsx:56-59`; `src/db/rates.ts:24,29` |
| D5 | Undo of archiving a wallet passes the bare write, not `undo(...)`, so a refusal reads "Could not undo." | `features/wallets/utils/wallet-actions.ts:39` |
| D6 | Settings writes that show nothing when they fail: reminder days, the add pane's settings, the sidebar fold, asking for persistent storage. The theme and the backup folder do show a failure. | `features/backup/components/reminder-days.tsx:19,49`; `features/transactions/utils/add-pane-settings.ts`; `app/app-shell.tsx:34`; `features/pwa/utils/storage.ts:3` |
| D7 | `isComposing` is not checked in the quick line, the cell editor and `useSuggestionField`, so Enter that confirms typed text in an input method also acts. `useNameField`, the search line and the palette check it. | `shared/suggestions/use-suggestion-field.ts:35`; `features/transactions/components/quick-line.tsx:322`, `cell-editor.tsx:134` |
| D8 | A taken wallet name leaves `src/db` as `wallets already has "Cash" in name`; two places in the feature replace the text. | `src/db/wallets.ts:51`; `features/wallets/components/wallet-form.tsx:63`, `utils/wallet-actions.ts:56-63` |

## What is already consistent

Not to be reopened: named exports only and no default export; kebab-case files named after their one export; 25 feature stores that hold state only and are read by selector; all SQL in `src/db` and every write in `writeTransaction` (72 calls); `useLiveQuery` for every live read; react-hook-form with `checkResolver` and `reValidateMode: 'onSubmit'` in the 10 forms that use it; `attempt` and `undo` for row actions (28 `attempt` calls); a `use…Commands` hook with a `useMemo` list in every `commands.ts`; `interface` for objects and `type` for unions; no `parseFloat` or `toFixed`; `today` passed into `logic` as a parameter.

## Divergences

Ordered by how much mixed code each one causes.

### 1. A write that fails

- `attempt('Could not …', work)` with the shared message: 28 calls, all row actions and backup.
- A hand-written `try/catch` that tests `instanceof IntegrityError`: 11 files. Seven are form saves (4 with a `NameTakenError` branch, 1 with no `IntegrityError` branch, see D4). Three in transactions return the reason, each in another shape: a string, `{ refusal }`, a boolean plus the grid store.
- Own store and own message component: theme, automatic backup.
- Returned `false`, hook state, logged only, or not caught at all (D6).

**Recommended:** three named ways and no fourth. A row action or a settings write uses `attempt`. A form save uses one helper in `shared/form` that puts `NameTakenError` on the name field, `IntegrityError` on the form and anything else into the general text. An inline cell edit uses one helper that returns the reason.
**Level:** primitive, then lint: `instanceof IntegrityError` and `instanceof NameTakenError` only in `src/shared`.

### 2. Who may change a store

`docs/architecture.md` says the functions that change a store live in `utils`. Of 201 `setState` calls in features, 130 are in `utils`, 42 in components, 12 in pages, 12 in hooks and 5 in `commands.ts`. The same change is written out again and again: `useList.setState({ month: undefined })` in 7 places.

**Recommended:** keep the rule and enforce it; a repeated change gets one named function (`chooseEntry` in lists is the model). The other choice is to relax the document to what the code does.
**Level:** lint (`.setState(` only under `utils`), with the 71 present cases recorded and shrinking.

### 3. Asking another part of the page to do something

Seven shapes: a counter (`count-request`), a target id plus a counter (`merge-select`, copied in categories, items and lists), a new object each time (debts `open-form`), a boolean that an effect lowers, a boolean that stays up, a store read with `subscribe` (`next-focus`), "waits" fields that a util runs later. Closing and where the focus returns differ in each.

**Recommended:** one shape, the counter with an optional target, as the wallets example in the architecture shows, read through one shared hook.
**Level:** primitive, recipe.

### 4. Forms with a Save button

The 10 react-hook-form forms agree on the resolver but not on the rest:

| Point | Ways |
|---|---|
| Initial values | `values` with `keepDirtyValues` (6); `defaultValues` (4: count, forgive, new profile, rename profile) |
| `keepErrors` | set in 5, missing in the rate form |
| Errors cleared on change | named fields; all errors; never (forgive) |
| Submit while saving | disabled (count, debts, new profile, password); not disabled (wallet, category, restore) |
| Cancel and Escape | count, debts, rate, new profile; none in wallet, category, item, entry |
| After a save | `reset` with `keepFieldsRef` (same comment copied 5 times); the form closes itself; the parent closes it |
| Form shell | debts has `debt-form.tsx`; count writes the same card by hand |

Three forms with a submit button use plain `useState`: `transactions/components/change-form.tsx`, `currencies/components/first-start.tsx`, `profiles/components/delete-profile-dialog.tsx`.

**Recommended:** one hook in `shared/form` that owns the resolver, `values`, the reset options, the reset after a save and the catch of entry 1, so a form states only its fields. Decide once: disabled while saving, and which forms have Cancel.
**Level:** primitive, recipe ("add a form"); lint: `useForm` imported only in `shared/form`.

### 5. Showing a refused value

`TextField` and `DateField` take `error`. `Select` and `Combobox` take only `aria-invalid`, and 1 of 12 uses passes it. There is no shared error paragraph: 17 hand-written ones in four combinations of role (`alert` or `status`) and size, and `TextField`'s own has no role.

**Recommended:** one `FieldError` in `shared/ui`, used inside every field primitive, and an `error` prop on `Select` and `Combobox`. One role.
**Level:** primitive; lint: `text-danger` only in `src/shared`.

### 6. Raw controls where a primitive exists, or should

| Control | Found |
|---|---|
| Text input | 19 `TextField` against 11 raw; 7 of the raw copy `TextField`'s classes |
| Button | 83 `Button` in features against 16 raw, and 4 raw in `app`; 8 are list rows with the same classes and the same Safari comment |
| Checkbox, radio | no primitive; 10 raw, two accent classes |
| Dialog | no primitive; 4 files use Base UI directly with the same backdrop string, and differ in open state, focus on close and held shortcuts |
| Tabs | no primitive; a radio group (categories) and router links (lists) |
| Phone Back button | 5 copies |
| Empty-state card, list card | `rounded-xl border border-edge bg-surface …` in 16 places |
| Key marks | `Kbd`, `KeyPill` and `KeyBadge`; `KeyPill` takes a literal id in 38 uses and a constant in 10 |

**Recommended:** add `ListRow`, `Checkbox`, `Radio`, `Dialog`, `BackToList`, `EmptyState` and a bare variant of `TextField`; type `KeyPill`'s id so a wrong one fails the type check.
**Level:** primitive; lint, as the config already does for `select`: no raw `<input>`, `<button>` or `Dialog.Root` in features.

### 7. A text field with suggestions

Three wirings for 7 fields: the shared `useSuggestionField` (2), the transactions hook `useNameField` (2), by hand (3: quick line, search line, cell editor). They differ in Enter, Escape and `isComposing` (D7). The key line is `PopupKeys` or the popover's own `keys`.

**Recommended:** one shared hook that the other two ways move into.
**Level:** primitive.

### 8. A page with a list and a pane

Wallets, categories, debts, items and lists share the panes, the arrow keys and the chosen-row store, and differ in:

| Point | Ways |
|---|---|
| Who builds the panes | the page (wallets, categories, items); components (debts, lists) |
| While loading | the page is `null` (4); the title and tabs stay (lists) |
| Leaving the page | the choice is kept (4); cleared (lists, debts' open form) |
| Focus of a row | a util (wallets); inline `querySelector` (the others) |
| Pane 2 start | `focusFirstControl` (4); the `h2` (debts) |
| Empty list | own component; inline `<p>` |
| A delete that is not allowed | always shown and refused by `db` (items); hidden with the reason (lists); disabled with the reason (products) |
| Merge | `Combobox` plus button with the open state in a store (3 copies); a typed field in `useState` (products) |

**Recommended:** take the wallets layout that the architecture documents; one way for a delete that is not allowed (disabled with its reason); move the copied `merge-select` store, `openMergeSelect` and action bar into one shared part.
**Level:** recipe ("add a page with a list and a pane"), primitive for the copied parts, standard for the delete rule.

### 9. Commands

- Hook name: singular in 4 (`useWalletCommands`), plural in 3 (`useDebtsCommands`).
- Not available: `usable` in most; a guard inside `run` in 3 wallet commands, so the palette lists commands that do nothing; a conditional spread or an empty list in 3 places.
- Run from another page: `new-category` goes to its page; `new-wallet` does nothing; 3 transaction commands neither navigate nor set `usable`.
- Titles: "Subject: action" in 19 of 24 transaction commands, plain phrases elsewhere.
- Outside `commands.ts`: the theme commands and `exit-profile` in `app/app-shell.tsx`, `update` in a component.

**Recommended:** `use<Folder>Commands`; always `usable`, never a guard in `run`; a "new" command navigates; every command of a feature in its `commands.ts`.
**Level:** standard and recipe; a test can check the hook name and that `useCommands` is called only from `commands.ts`.

### 10. Entity functions in `src/db`

| Point | Ways |
|---|---|
| Create and edit | one `saveX` with an optional id (wallet, category, rate); `addX` and `saveX` (item, product, unit, person, tag, shop, event); `addX` and `changeX` (transaction, transfer) |
| What they return | an id; `{ id, kind }`; the row; nothing |
| Edit arguments | a full draft; `{ id, name }`; `(id, Partial)` |
| Merge result | `{ row, movedIds }`; `{ row, move }`; `{ row, moved }` |
| Name check | `checkedName` 3 times, `assertNameFree` 4 times with 4 signatures, inline in 3 files |
| Read one row | `readX(tx, id)` in most; inline in wallets, rates, receipts; two different `readCategory` |
| Insert | `insertRow` in most; written twice inline in wallets and rates |
| Key-value upsert | written 4 times |
| Exported write | `export function` 46; `export const … =>` 23, mixed inside 5 files |
| Column names out | camelCase, but `categoriesQuery` gives `parent_id` |

**Recommended:** `addX` returns the row, `saveX` takes a draft with its id; merge returns `{ row, move }`; one `checkedName` and one `assertNameFree`; camelCase out of every query; `export function`.
**Level:** recipe ("add an entity"), with `named-lists.ts` as the reference; a test for the camelCase rule.

### 11. The wording of refusals and messages

- `src/db`: of 108 thrown texts, 57 are sentences with a full stop, about 40 lower-case fragments (27 in `transactions.ts`), 9 sentences without a full stop.
- `logic`: fragments ("not a number, such as 19.5") in `shared` and in cells; sentences in forms; both can show in one field (`currencies/logic/rate-form.ts:22`, `debts/logic/settle-form.ts:26` against `:29`).
- One message, several wordings: gone ("This no longer exists…", "The wallet no longer exists…", "the transaction no longer exists"), archived (3), in use (2), above zero (5), unknown name (4), missing sign (3). Four texts are written twice word for word.
- Success messages: "Transaction deleted." against "Taken out of the receipt."; names in “ ” or bare; one without a full stop.

**Recommended:** decide whether a reason is a sentence everywhere, or a fragment where a prefix such as "Not kept:" stands before it; put the repeated texts in one place.
**Level:** standard; lint for the full stop on a literal given to `IntegrityError`.

### 12. What a reader in `logic` returns

`{ ok: true; … } | { ok: false; reason }` is the main shape (12 in transactions, 5 in shared, plus the form checks with `errors`). Beside it: unions without `ok` told apart with `'x' in read` (4), unions with `?: undefined` (3), all-optional objects (4), `kind: 'unreadable'` pieces built in three ways, and a reason or `undefined` under five name patterns (`why…`, `…Problem`, `…Refusal`, `…Reason`, `…On`). The verb is `parse…` in `shared/money` and `shared/quantity`, `read…` everywhere else. `parseAmount` reads empty text as 0 and accepts zero; `parseRate` and `parseQuantity` refuse both.

**Recommended:** one generic `Reading` type in `shared`; `whyNot…` for a reason or `undefined`; one verb.
**Level:** primitive (the type), standard.

### 13. Dates

- A day as text: `shared/date` has the helpers, but there are 8 direct `toLocaleDateString` calls outside it (7 in `transactions/logic`, 1 in `db`), a second `dayText` in `last-price.ts`, and `currencies/logic/rates.ts` builds "20 Dec 2026" from its own month array.
- Date text to a `Date` or a number: 7 ways, some local and some UTC.
- Today outside React: `calendarDate(new Date())` written out in 3 utils.

**Recommended:** every format and every conversion in `shared/date`, and a `today()` there.
**Level:** primitive; lint: `toLocaleDateString` only in `src/shared/date`.

### 14. Small helpers written again

| Job | Found | Recommended home |
|---|---|---|
| Amount with its currency, minus shown and plus not | joined by hand in 14 to 18 places; wallets has a private `Amount` component | `shared/money/amount-text.ts` |
| A count with digit groups | `toLocaleString('en-US')` on 12 lines | `shared` |
| Sorting names | `new Intl.Collator('tk', …)` declared 4 times | `shared/names` |
| Names compared without case | by hand in 14 files, beside `byName` | `shared/names` |
| `_` to space | by hand 6 times, beside `oneWord` | `shared/names` |
| `{ id: string; name: string }` | inline on 30 lines; two different types called `Named` | one `Named` |
| The lists a reader needs | `Lists` declared in 7 files, plus 6 other names | one type in `transactions/logic` |
| Active only | `filter(({ archived }) => !archived)` on about 17 lines | a helper, or a query |
| Marker prefixes | two tables and repeated literals | one table |

**Level:** primitive; lint: `Intl.Collator` and `toLocaleString` only in `src/shared`.

### 15. A feature's group in Settings

Backup and profiles export a `<Feature>Settings` component built on `SettingGroup`. The settings page builds the Theme group itself as a `fieldset` and builds the pwa rows from pwa's raw stores, though the architecture says it "mounts sections from other features". Main currency also uses a `fieldset`.

**Recommended:** every feature exports its `<Feature>Settings`; pwa stops exporting its stores.
**Level:** recipe; dependency-cruiser can forbid the settings page from importing a store.

### 16. Reading data

Queries run in the page (wallets, categories, items, transactions) or in components (debts, lists, currencies, backup). Not answered yet is `undefined` in some hooks and `?? []` in others, where loading and "none" look alike, so "None" can show first (`lists/components/chosen-entry.tsx:27,34`). Stale rows are told by `isCurrent` once and by comparing ids by hand 3 times. A query error is never shown.

**Recommended:** `undefined` until answered, never `?? []` before that; `isCurrent` for stale rows.
**Level:** standard.

### 17. Finding an element to focus, and reading a key

By id with `CSS.escape` (4), by id without it (3), by `aria-label` text (5), by a data attribute (4). Escape through `matchesShortcut` once and through `event.key === 'Escape'` in 5 files. Keys of a pane: a pure function in `logic` that returns an action (grid, details), or an `if` chain in the component (4).

**Recommended:** id with one helper; the pure function for a pane's keys.
**Level:** standard.

### 18. Naming and files

Mostly consistent. What varies: props as `interface XProps` (the main way in every group) or inline (mostly for one or two props); boolean props with `is` (7 of 30 in transactions) or without; callback props `on…` except `edit` and `clear` in 5 files; shared stores named `use…Store` and feature stores without the suffix; `@/shared` imports mixed among relative ones in about 25 files; the same function name for different functions (`readItem`, `readName`, `readMore`, `readDate`, `readCategory`, `readSetting`).

**Recommended:** leave most of it; sort imports with a tool; rename the clashing functions when their files are next touched.
**Level:** lint for the import order (needs a new plugin, so a config change to agree first).

## Not covered

- Tests, stories and `e2e`.
- Whether any of the defects D1 to D8 can be reached in the running app.
- How much work each migration is. Entries 1, 4, 5 and 6 share code and would go together.

## Decisions

Settled with the user on 2026-12-28, round 1. A later round may sharpen an entry; it then changes the line here.

- **Outcome:** one decision per entry here, then one spec per group of entries. A spec's lint rule lands in that spec, with its migration. This session changes no code.
- **Defects:** D1, D2, D3 and D5 are one small issue, done before any spec. D4, D6 and D8 go with entry 1, and D7 with entry 7.
- **Old code against a new rule:** every case is migrated in the rule's own spec, so the rule lands with no exception. Entry 2 alone records its present cases in ESLint's suppressions file, which may only shrink.
- **1, a write that fails:** three ways and no fourth. A row action or a settings write uses `attempt`. A form save uses one helper in `shared/form` (taken name on the name field, another refusal on the form, anything else the general text). An inline edit uses one helper that returns the reason. The theme's own message goes.
- **2, stores:** only `utils` call `setState`, enforced by lint. A repeated change gets one named function.
- **3, requests:** one shape, a counter with a target id when needed, read through one shared hook.
- **4, forms:** one hook in `shared/form` owns the resolver, `values` with `keepDirtyValues` and `keepErrors`, the reset after a save and the catch. Submit is disabled while saving. Every error is cleared when a field changes. `useForm` is imported only in `shared/form`. The change form of a selection moves to it. The first start question and the delete-profile dialog stay on `useState`, and the architecture says why: nothing to check.
- **5, a refused value:** one `FieldError` in `shared/ui` with `role="alert"`, inside every field primitive. `Select` and `Combobox` get an `error` prop.
- **6, primitives:** `ListRow`, `Checkbox`, `Radio`, `Dialog`, `BackToList`, `EmptyState` and a bare variant of `TextField`. Lint forbids raw `<input>`, `<button>` and `Dialog.Root` in features; an exception carries its reason. No tabs primitive.
- **7, suggestions:** one shared `useSuggestionField`, which checks `isComposing`.
- **8, list and pane:** the wallets layout is the model: the page builds both panes and reads the data, is `null` until loaded, keeps the choice on leaving; row focus is a util; pane 2 starts on its first control. Lists keeps its title and tabs while loading. A delete that is not allowed is a disabled button with its reason beside it.
- **9, commands:** `use<Folder>Commands`; `usable`, never a guard in `run`; a "new" command goes to its page; every command of a feature in its `commands.ts`. Titles stay.
- **10, `src/db`:** `addX` returns the row; `saveX` takes a draft with its id and returns nothing; merge returns `{ row, move }`; one `checkedName` and one `assertNameFree`; camelCase out of queries; `export function`. Transactions keep `changeX`.
- **11, wording:** everything shown is a sentence with a capital and a full stop; a prefix becomes its own sentence; repeated texts are written once. Its own spec, the last one.
- **12, readers:** one `Reading` type in `shared`; `whyNot…` for a reason or `undefined`. `parse…` in `shared` is not renamed.
- **13 and 14:** every date format and conversion in `shared/date`, with `today()`; the small helpers in `shared`. Lint allows `toLocaleDateString`, `toLocaleString` and `Intl.Collator` only in `src/shared`.
- **15 and 16:** every feature exports its `<Feature>Settings`; pwa stops exporting its stores. A query that has not answered is `undefined`, never `?? []`.
- **17 and 18:** no migration and no spec. A clashing function name is changed when its file is next touched.

### Round 2

- **Automatic backup:** keeps its own message, the one named exception to entry 1: the shared message holds only the latest, and this one has to stay until closed without taking an Undo away. The theme uses `attempt` and still changes back when the save fails.
- **Cancel and Escape:** a form that was opened has both, from the form hook. A form that is the pane has neither.
- **After a save:** the form hook calls one `onSaved`, and the parent closes the form there.
- **Card of an opened form:** the debts shell moves to `shared/form` and serves Count, Settle, Forgive and the rate form.
- **`Dialog`:** mounted only while open, holds the shortcuts itself, returns the focus to where it was unless told otherwise. The command palette keeps Base UI directly, with its reason.
- **Merge:** one shared part in `shared/panes` for categories, items and lists. Products keep their typed field.
- **Debts page:** its reads move to the page. Pane 2 may start on its heading when it has no first control.
- **Disabled Delete:** the reason comes from a pure `whyNotDelete` in the feature's `logic`, fed by a query of what uses the row. The button, its reason and the command's `usable` read it. The refusal in `src/db` stays.
- **Lint:** the user agreed in principle to: `instanceof IntegrityError` and `NameTakenError` only in `src/shared`; `.setState(` only under a feature's `utils`; `useForm` only in `shared/form`; `text-danger` only in `src/shared`; no raw `<input>`, `<button>` or `Dialog.Root` in features; `toLocaleDateString`, `toLocaleString` and `Intl.Collator` only in `src/shared`; a literal given to `IntegrityError` ends with a full stop; an `eslint-suppressions.json` for the store rule. Each spec shows its exact rule before adding it.
- **Recipe skills:** "add an entity" (reference `src/db/named-lists.ts`), "add a form", "add a page with a list and a pane" (reference the wallets feature). Each is written at the end of the spec that settles its pattern, with no code pasted in.
- **Where rules live:** `docs/architecture.md` gains each rule in the spec that lands it. `CODING_STANDARDS.md` gains only what no tool checks: the wording rule, `undefined` while loading, `usable` for commands. No ADR.

### Pieces of work, in order

| # | Holds | Entries |
|---|---|---|
| 0 | The four defects, as one issue | D1, D2, D3, D5 |
| 1 | Dates and small helpers | 13, 14 |
| 2 | Stores and requests | 2, 3 |
| 3 | Forms, failed writes and refused values | 1, 4, 5, with D4, D6, D8 |
| 4 | Primitives and suggestion fields | 6, 7, with D7 |
| 5 | List-and-pane pages, commands, Settings groups, loading | 8, 9, 15, 16 |
| 6 | `src/db` entity functions and the `Reading` type | 10, 12 |
| 7 | Wording | 11 |

Pieces 0 to 4 come before milestone 12 starts. Pieces 5 to 7 fit between the milestones.

### Round 3

- **No CI for the checks:** the user does not want a workflow that runs `pnpm check` on pull requests, now. The rules hold through `pnpm check` on the laptop, which an agent runs before handing over and before opening a pull request.
- **The audit is committed** on its own branch, with a pull request that holds only `.scratch/code-consistency/`.
- **Noticeable changes are accepted** and go into `CHANGELOG.md` in each piece's changelog session: Delete disabled with its reason on items and lists; Save disabled while saving on the wallet and category forms; a failed theme save reported in the message at the bottom; a refused value announced by a screen reader; the texts of the wording piece.
- **Tests, stories and `e2e`:** whether to audit them is decided after piece 4.
- **Grilling per piece:** pieces 0, 1, 2 and 6 go straight to `/to-spec` in a session that reads this file. Pieces 3, 4, 5 and 7 start with one short round of questions on what the user sees. Every spec's acceptance criteria are walked as concrete scenarios before its tickets are saved.
- **Skills:** no new skill like `/retro`. A sentence at the top of `CODING_STANDARDS.md` (with piece 1) says that a second way found in review is fixed together with its rule, moved up to a lint rule when mechanical. `/retro` runs after each piece. One new user-invoked skill, `consistency-audit`, keeps the brief and the grouping method of this audit, and goes into the pull request of this folder.
