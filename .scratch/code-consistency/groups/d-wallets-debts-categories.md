# Wallets, debts, categories
Files read: 79 (all non-test, non-story files). Paths are relative to `src/features/`; W = `wallets`, D = `debts`, C = `categories`.

## 1. Forms
**How it is done:** 5 of 5 forms use react-hook-form, `checkResolver` and `reValidateMode: 'onSubmit'`: W/components/wallet-form.tsx:47, W/components/count-form.tsx:30, D/components/settle-form.tsx:36, D/components/forgive-form.tsx:29, C/components/category-form.tsx:61. Text goes through `register`; `Select`, `DateField` and the pickers through `Controller`. A root error is the same markup in 4 places, `<p role="alert" className="text-danger">`: wallet-form:118, count-form:122, debt-form:70, category-form:177.
**Variants:**
- *Shell:* D has a shared form shell for its two forms (D/components/debt-form.tsx: title, submit, catch, Escape, buttons). Count has the same kind of inline card form and writes all of it itself (count-form.tsx:50-132).
- *Initial values:* `values` + `resetOptions: { keepDirtyValues: true, keepErrors: true }` in 3 (wallet-form:49, category-form:63, settle-form:38). `defaultValues` in 2 (count-form:31, forgive-form:30, whose `walletId` comes from a stored row).
- *Clearing errors on change:* named fields, so a root error stays (wallet-form:76, category-form:98); all errors (count-form:67, settle-form:61, on a `div` and not the form); never (forgive-form).
- *Field errors:* `TextField`/`DateField` `error` prop is usual. Count shows it in its Difference cell (count-form:111). Forgive shows the category error as the form's alert (forgive-form:45); `Select` has no `error` prop.
- *Submit while saving:* disabled in count-form:127 (also while the text is invalid) and debt-form:75. Not disabled in wallet-form:123 and category-form:182.
- *Cancel and Escape:* count-form:69,130 (`onClose`) and debt-form:60,78 (`onCancel`). None in the wallet and category forms. "Enter saves, Esc cancels." only in debt-form:79.
- *After a save:* `reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })` with an identical comment (wallet-form:58-60, category-form:80-82); the form closes itself (count-form:53); the parent closes it by wrapping the save callback (D/components/person-debts.tsx:78-85).

**Against the docs:** `keepFieldsRef`, `Controller` and pure check functions match. `forgive-form` does not use `values`, though docs/architecture.md "Forms" says `useForm` gets them; Count has no stored row. `keepErrors`, `reValidateMode`, error clearing, disabling and Cancel: docs silent.

## 2. Writes and their failures
**How it is done:** Row actions are utils wrapped in `attempt('Could not … the …')`: 8 of 8 in W/utils/wallet-actions.ts and C/utils/category-actions.ts. The 5 with an Undo are named `…WithUndo` and call `showMessage(text, () => undo(…))`; `move` and `bringBack` have none. Writes that belong to a form throw, and the form's own `try/catch` sets the error.
**Variants:**
- *Where a form's write is called:* inline in the page (`saveWallet` W/pages/wallets-page.tsx:132, `saveCategory` C/pages/categories-page.tsx:117); in a util (`countWithUndo` wallet-actions.ts:22, D/utils/settle-with-undo.ts:10, D/utils/forgive-with-undo.ts:8). The util kind gives an Undo message; the page kind gives no message.
- *Catch block:* hand-written 4 times: wallet-form:61, category-form:83 (both with a `NameTakenError` branch), count-form:54, debt-form:46.
- *`NameTakenError`:* W writes its own text (wallet-form:63); C shows `error.message` from `db` (category-form:85). On Undo, W rewrites it in the feature (wallet-actions.ts:56-63); C leaves it to `db` (category-actions.ts:20).
- *Undo action:* `undo(…)` in 7 of 8. Archiving a wallet passes the bare write (wallet-actions.ts:39), so a refusal reads "Could not undo." and not "Not undone. …".
- *Grouping:* one `*-actions.ts` in W and C; one file per action in D.

**Against the docs:** saving in the page: the `utils` row says "saving through `@/db`", but pages may import `@/db`, so allowed. `attempt`/`undo` against form catches: docs silent.

## 3. Stores
**How it is done:** 6 stores, all `create<…>(() => ({…}))` with state only and no actions; changed with `useX.setState`. "Chosen" stores: `useChosenWallet`, `useChosenPerson`, `useChosenCategory`, field `chosen: string | undefined`, with `'new'` for an empty form in W and C.
**Variants:**
- *State type:* inline (W/stores/chosen-wallet.ts:4, W/stores/count-request.ts:4, D/stores/chosen-person.ts:4, D/stores/open-form.ts:11); named interface (C/stores/chosen-category.ts:4, C/stores/merge-select.ts:3).
- *Reading:* selector in 18 of 19 reads; whole store in C/pages/categories-page.tsx:32.
- *"Asked for again" signal, three shapes:* a counter alone, with the open state in the component (`requests`, count-request.ts:4 and W/components/wallet-count.tsx:16-21); a target id plus a counter (`categoryId`, `focusRequest`, merge-select.ts:3-8); a new object each time (`open`, open-form.ts:11). All three take the focus in an effect, with the same comment (count-form:41, category-action-bar.tsx:31, debt-form:40).
- *Closing:* Count and D have Cancel; D also clears the store on unmount (D/components/chosen-person.tsx:20). The merge select has no Cancel; only merging clears it.

**Against the docs:** "The functions that change it live in `utils`": 9 of 32 `setState` calls are in utils, 21 in components and pages, 2 in `commands.ts`.

## 4. Commands
**How it is done:** 3 of 3 features export one hook from `commands.ts`: `useRouterState` for the page, `useLiveQuery`, a `useMemo<Command[]>` list, `useCommands`. Ids are kebab-case, mostly verb-noun; panes sit in a `chosen…Panes = ['list', 'form']` constant (3 copies). `usable` is set in 15 of 19 commands; D adds `onlyListed(personDebtsKey)` (D/commands.ts:58).
**Variants:**
- *Hook name:* `useWalletCommands`, `useCategoryCommands`; plural `useDebtsCommands`.
- *"New" from another page:* `new-category` navigates to its page first (C/commands.ts:57); `new-wallet` returns and does nothing (W/commands.ts:42). Neither sets `usable`.
- *Guard inside `run`, no `usable`:* `new-wallet`, `move-wallet-up`, `move-wallet-down` (W/commands.ts:27-62), so the palette lists them when they do nothing. The comment on `usable` (shared/commands/commands.ts:24) says it is false then. The two move commands also have no `shortcutPage`.
- *The chosen row:* the store's id gated by the page (W:22); the looked-up row (C:37); the first balance, found inside the memo (D:26).
- *In `run`:* `chosen!` (W, C) against `first && wallets && …` (D:36,46).

**Against the docs:** docs silent, except the code comment above.

## 5. Page and pane structure
**How it is done:** 3 of 3 pages: `Panes` > grid `lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]` > `Pane` "list" and `Pane` "form", each with a `ScrollArea`, the other hidden on a phone, a `data-phone-back` button. The chosen row is in the store and looked up again in the page. Lists share `arrowRow`/`enterRow` and one Tab stop.
**Variants:**
- *Page content:* W and C write list header, list and pane wiring in the page (152 and 137 lines); D splits them into `DebtsOverview` and `ChosenPerson` (73 lines).
- *Pane 2 focus:* `focusFirstControl` (W, C) against the `h2` (D/pages/debts-page.tsx:55). *Entry pane:* fixed 1 (W, C); 1 or 2 (debts-page:36).
- *Row focus:* a util, `focusWallet` (W/utils/focus-wallet.ts, needed by commands too); an inline `querySelector` (D/components/people-list.tsx:24, C/components/category-list.tsx:25).
- *Empty list:* own component, bold line plus hint (`NoWallets`, `NoCategories`); inline muted `<p>` (D/components/debts-overview.tsx:36).
- *Nothing chosen:* `<p>` with the "prefix n" key (W, C); bare text "Choose a person." (debts-page:67).
- *Archived view:* inline branch (wallet-pane.tsx:34); own `ArchivedCategory` component (category-pane.tsx:22).
- *Action bar props:* optional callbacks (wallet-action-bar.tsx:5) against required (category-action-bar.tsx:11).

**Against the docs:** the `wallets` example documents W's layout; docs silent on the rest.

## 6. Reading data
**How it is done:** `useLiveQuery` everywhere, 17 calls: 7 in pages, 5 in `commands.ts`, 5 in components. All 3 pages return `null` until every query has loaded. No error state. Derived data comes from `logic`, called in the page.
**Variants:** W and C read only in the page and pass props. D also reads in components: chosen-person.tsx:17-19, with `?? []` in place of loading (33-35), and person-debts-link.tsx:12-13, which returns null.
**Against the docs:** allowed; docs silent on which to choose.

## 7. Dialogs and confirmations
**How it is done:** No dialogs. Archive, delete and merge act at once and offer Undo. Merge is an inline `Combobox` plus a button.
**Variants (focus after an inline part closes):** `autoFocus` on the remounted button (wallet-count.tsx:34); button refs on Cancel (balance-line.tsx:78-93) and a heading ref after a save (person-debts.tsx:44); the merge select returns focus nowhere itself.

## 8. Logic functions
**How it is done:** 4 of 4 form checks are `check…Form`, returning `{ ok: true; draft } | { ok: false; errors }`, with exported `…Values`, `…FormResult` and usually `…Draft` types. Reasons are plain sentences.
**Variants:**
- `readCount` returns `{ ok, counted, difference } | { ok, reason }` and is adapted to `checkResolver` inside the component (count-form:32-37).
- Errors: all at once (`checkWalletForm`) against only the first (`checkSettleForm`, settle-form.ts:25-34).
- Return types: declared on the checks, `readCount`, `debtHistory` and `peopleWithDebts`; inferred elsewhere, so users write `ReturnType<typeof debtTotals>` (debt-totals-link.tsx:10, debts-overview.tsx:10).

## 9. Naming and file conventions
**How it is done:** Named exports only. Components are function declarations. Object shapes are `interface` (44); `type` is for unions and derived types (7). Props are `<Component>Props` interfaces (24), or an inline type (12, 10 of them with one prop). One component per file in 38 of 39.
**Variants:**
- Two components: C/components/category-pane.tsx.
- Arrow functions for single expressions in `logic` and `utils` (14), declarations for the rest (23); `checkForgiveForm` is an arrow, the other three checks are declarations.
- Row fields: `parent_id` (C/logic/category-tree.ts:14) against camelCase (`openingBalance`, `personId`); C's form values use `parentId`.
- Where row types live: `logic` in C and D; a component file in W (`PricedWallet`, wallet-row.tsx:7).
- One balance shape declared twice: `DebtBalance` (W/logic/debt-totals.ts:5) and `Balance` (D/logic/balance-words.ts:4).

## 10. User-facing text
**How it is done:** Inline strings, no messages file. Failure pattern in forms: "The X could not be saved. Try again."
**Variants:**
- Undo messages end with a period except "Correction of … recorded" (wallet-actions.ts:31).
- Names in “ ” (category-actions.ts:28, wallet-actions.ts:60) against bare (settle-with-undo.ts:28, forgive-with-undo.ts:13, wallet-actions.ts:28).
- Same text twice: "Archived. It keeps its name and history." (wallet-pane:38, category-pane:35), "Nothing owed" (person-debts-link:29, person-debts:67), "Type a name." (W and C `logic`). "owes you" is built in balance-words.ts:14 and again in balance-line.tsx:52.

## 11. Styling
**How it is done:** Tailwind with `cn`. Repeated strings:
- `rounded-xl border border-edge bg-surface`: 12 places; with `overflow-hidden` on a `<ul>`: 4 (wallet-list:35, people-list:28, category-list:29, built-in-categories:20).
- Row button, 3 copies: `rounded-[inherit] … -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]`, with the same Safari focus comment (wallet-row:44, person-row:29, category-list-item:39).
- Empty box `px-4 py-10 text-center`: no-wallets:5, no-categories:6, debts-overview:36.

**Variants:** Raw `<input>` with a copy of `TextField`'s classes: count-form.tsx:87, icon-picker.tsx:21.

## 12. Dates, money, sorting
**How it is done:** Components take today from `useToday` (3); write utils call `calendarDate(new Date())` (wallet-actions.ts:26, forgive-with-undo.ts:9). Typed amounts go through `parseAmount`; Count uses `sumAmount`. Ids come from `db`.
**Variants:**
- *Amount with currency, three ways:* the `Amount` component (W only, not exported); `signedAmount`/`unsignedAmount`; a hand-joined `formatAmount(…)` + currency (debt-totals-link.tsx:25,31, total-card.tsx:17, active-wallets.ts:19).
- `inputMode="decimal"` in settle-form:80; left out with a comment in wallet-form:105 and count-form:86.
- `new Intl.Collator('tk', { sensitivity: 'accent' })` twice here (people-with-debts.ts:9, category-tree.ts:26) and in `items` and `lists`; no shared helper.

## Files skipped
None.
