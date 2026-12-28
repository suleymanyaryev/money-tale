# transactions: logic
Files read: 71 (all non-test files of `src/features/transactions/logic`; paths below are relative to it)

Topics 1-3, 5-7, 11, 13 and 14 do not occur, except that `column-looks.ts` holds the Tailwind widths of the grid's columns.

## 4 Commands
**How it is done:** `form-keys.ts:4-35` holds four `ListedCommand` constants (`emptyFieldKey`, `examplesKey`, `deselectRefusedKey`, `clearSearchKey`): kebab-case `id`, `title` as "Area: action", `prefix x` shortcut. The buttons' components register them. Pane keys are pure functions `(press, place) => action | undefined` returning `{ kind }` actions: `gridKey` (`grid-keys.ts:31`), `detailsKey` and `detailsEditKey` (`details-keys.ts:15,38`), all through `matchesShortcut`.
**Variants:** `grid-keys.ts` maps keys with tables (`moves`, `edits`, :56-67). `details-keys.ts` uses an `if` chain with a local `is(...)` helper. Clamped stepping is written in `details-keys.ts:24,27,49` and `neighbour.ts:4`.
**Against the docs:** command constants in `logic` are not described in architecture.md, which names only `commands.ts`.

## 8 Logic functions
**How it is done (result shape):** a reader returns `{ ok: true; <payload> } | { ok: false; reason: string }`, declared 12 times in 12 files. `reason` is always finished English text, never a key. Nothing throws. A failed inner result is mostly returned as it is (`cell-value.ts:311,412,472`, `quantity-cells.ts:73`).

The payload key differs: `change` (`cell-value.ts:194`, `pick-item.ts:38`, `quantity-cells.ts:30`, `transfer-cells.ts:55`, `transfer-details.ts:164`, `wallet-word.ts:18`), `minor` (`original-amount.ts:8`, `percent-off.ts:11`, `signed-amount.ts:6`), `period` (`period.ts:5`), `value` (`read-quantity.ts:20`), `lines` (`discount-spread.ts:20`).

**Variants of the result shape:**
- *Union without `ok`, told apart with `'x' in read`:* `limits.ts:8` (`{ value } | { reason }`), `limits.ts:34` (`{ filters } | { reason } | undefined`), `search-line.ts:24` (also the string `'text'`), `transfer-cells.ts:77` (`{ found } | { reason }`). Inside `limits.ts:19,28` an `ok` result is returned where this shape is declared, so failures carry an extra `ok: false`.
- *Union with `?: undefined` on the other side:* `many-fields.ts:204`, `typed-name.ts:52`, `wallet-word.ts:44`. Callers test `id === undefined` (`cell-value.ts:276`).
- *All-optional object:* `typed-name.ts:23` (`{ found?, reason? }`), `read-ordinary-line.ts:288` (`{ paid?, before?, percentOff?, reason? }`), `marker-cell.ts:46` (`ids`, `newNames`, `reason?`), `takeFoldedNames` (`cell-value.ts:447`, inferred).
- *A piece of `kind: 'unreadable'` with `reason`* inside a list: the whole quick line (`read-pieces.ts:58`), then `cannotSave?: string` beside `draft?` (`quick-line.ts:28-34`, `read-ordinary-line.ts:100`, `read-transfer.ts:69`).
- *`string | undefined`, a reason or nothing:* `setOnReceipt` (`read-pieces.ts:118`), `newNameRefusal` (`typed-name.ts:94`), `blockedOn` (`quantity-cells.ts:38`), `orderProblem` (`limits.ts:59`), `missingOnDebt` (`read-debt.ts:35`), `missingOn` and `archivedReason` (`read-ordinary-line.ts:221,251`). `shared` adds `whyNotDate`, `whyNoSize`, `periodProblem`. So the names of one job vary: `why…`, `…Problem`, `…Refusal`, `…Reason`, `…On`.
- *Value or `undefined`, no reason:* `readDay` (`days.ts:21`), `readPercent` (`percent-off.ts:4`). Callers write the reason.

Outside the group, other features' form checks return `{ ok, draft } | { ok, errors }` (for example `wallets/logic/wallet-form.ts:17`). No file here does.

**Declaring the shape:** 7 of 12 are named types, only `CellReading` exported (`CellReading`, `PeriodReading`, `QuantityReading`, `WalletReading`, `Reading`, `Spread`, `SignedAmount`). 5 are inline (`original-amount.ts:8`, `percent-off.ts:11`, `pick-item.ts:38`, `read-quantity.ts:20`, `transfer-details.ts:164`). `shared` calls the same thing `Parsed…`.

**Building a refusal:** the literal `{ ok: false, reason }` dominates. Local helpers: `refused` in `quantity-cells.ts:35`, `read-quantity.ts:36`, `marker-cell.ts:58`, `read-pieces.ts:620`, each returning a different shape. In `read-pieces.ts` an unreadable piece is made in three ways: `unread(run, reason)` (:528), a local `unreadable(reason)` declared four times identically (:270,287,362,392), and the literal (:331,337,358,384,415,422,501). The literal is also in `quick-line.ts:207`, `read-debt.ts:28`, `read-ordinary-line.ts:152`, `read-transfer.ts:162`, `transfer-cells.ts:125`.

**Finding a piece by kind:** `first(pieces, kind)` (`read-pieces.ts:243`) in `quick-line.ts` and `read-ordinary-line.ts`; `pieces.find((piece) => piece.kind === …)` in all of `read-transfer.ts` (:164-166,178,188,211,234,249) and once in `read-ordinary-line.ts:211`.

**Naming:** `read…` for text to value, throughout; `…Text` for value to shown or editable text; `…Word` for a word of the More cell; `is…` for predicates. No `check…`, `parse…` or `to…` function here (`parse…` only in `shared`). One name for different functions: `readItem` (`pick-item.ts:34`, `read-pieces.ts:536`), `readName` (`many-fields.ts:207`, `read-pieces.ts:644`, `search-line.ts:100`), `readMore` (`cell-value.ts:466`, `transfer-cells.ts:153`), `readDiscount` (`cell-value.ts:358`, `read-ordinary-line.ts:285`), `readUnit` (`quantity-cells.ts:130`, `read-ordinary-line.ts:229`), `readDate` (`cell-value.ts:535`, `read-pieces.ts:410`), `typedName` (`cell-value.ts:585`, `search-line.ts:67`).

**Nothing found:** `return undefined` 11 times, a bare `return` 7 times (`many-fields.ts:224,243`, `more-words.ts:49`, `rate-offer.ts:32,44`, `read-transfer.ts:116,122`).

**Against the docs:** the architecture's Forms section says a rule returns "a draft or a reason for each field". Silent on the shape of other readers.

## 9 Naming and file conventions
**How it is done:** named exports only (0 default). Kebab-case file names. 80 `interface` (51 exported) against 55 `type`, where `type` is for unions, aliases and mapped types. Multi-statement functions are declarations (197); single-expression ones are arrow constants (106).
**Variants:**
- Arrow constant with a block body: `days.ts:4`, `more-words.ts:7`, `matches-csv.ts:75`. Declaration with a single `return`: 10, for example `period.ts:17`, `read-pieces.ts:118,255`, `selection.ts:20`.
- The type `{ id: string; name: string }` is written inline on 30 lines in 16 files. A named one exists twice: `Named` (one entry, `read-pieces.ts:79`) and `Named` (a list, `marker-text.ts:4`). `shared/quantity` has an equal `Unit`.
- "The lists a reader needs" is declared per file: `Lists` in 7 files (`debt-more.ts:9`, `pick-item.ts:7`, `quantity-cells.ts:17`, `read-pieces.ts:475`, `suggestions.ts:9`, `transfer-details.ts:59`, `wallet-word.ts:7`), `Names` in 2 (`details.ts:108`, `last-price.ts:122`), plus `NamedLists`, `FillLists`, `MarkerNames`, `FilterLists`, `ManyLists`, `RowDetails`. Keys are plural (`people`) except in `FilterLists` and `ManyLists`, which are singular (`person`, `filters.ts:16`). `transfer-cells.ts:29,51` takes them with `Parameters<typeof …>[2]`.
- `Marker` is declared twice with the same members (`cell-value.ts:546`, `marker-cell.ts:12`). `Source` and `LineValues` each name two different types (`filled-by-name.ts:19` and `read-ordinary-line.ts:61`; `grid-rows.ts:158` and `read-ordinary-line.ts:55`).
- `@/shared` imports come before relative ones, except in `cell-value.ts`, `details.ts`, `quick-line.ts`, `rate-offer.ts`, `read-pieces.ts`, `reads-as-rows.ts`.
**Against the docs:** silent on all of these. `transfer-fixture.ts` (tests and stories only), `column-looks.ts` (Tailwind classes) and `enterLines` (`several-lines.ts:13`, async, awaits a save callback) sit in `logic`, which the doc calls "rules as pure functions".

## 10 User-facing text
**How it is done:** inline, in the function that refuses. No messages file. Dominant style for reasons: a lower-case fragment with no full stop, often ending in ", such as <example>".
**Variants:**
- *Sentences with a capital and full stop:* every text written in `limits.ts` (:25,27,39,49,68,72) and `search-line.ts` (:97,107,115). The lower-case reasons of `readPeriod` and `parseAmount` pass through beside them (`limits.ts:19,28`).
- *Capital, no full stop:* `cannotSave` texts (`quick-line.ts:105`, `read-debt.ts:37,40,42`, `read-ordinary-line.ts:223`, `read-transfer.ts:193,196`). `archivedReason` (`read-ordinary-line.ts:253`) has full stops. `cannotSave` also carries lower-case piece reasons.
- *Constants:* `dayHelp` (`read-pieces.ts:99`), `oneCurrencyReason` (`read-transfer.ts:74`), `smallerFirst` (`limits.ts:76`), the `only` record (`marker-cell.ts:29`), `untypedCategories` (`category-by-name.ts:9`), `manyFields` (`many-fields.ts:61`).

**Same message, different words:**
- Zero: "must be above zero" (`cell-value.ts:316,355`, `discount-spread.ts:67`, `original-amount.ts:27`, `read-pieces.ts:315`), "a fee must be above zero" (`read-pieces.ts:301`), "must give an amount above zero" (`quantity-cells.ts:121`), "must be above 0 and below 100" (`percent-off.ts:13`), "a rate must be above zero" (`shared/money/rate.ts:10`).
- Unknown name: "no wallet" / "no category" (`typed-name.ts:68`), "no unit" (`quantity-cells.ts:137`, `read-quantity.ts:43`), "no unit “x”" (`shared/quantity/quantity.ts:118`), "No tag “x”." (`search-line.ts:115`).
- Empty marker: "needs a tag name" (`read-pieces.ts:633,660`, `wallet-word.ts:46`), "Type a tag name after #." (`search-line.ts:107`).
- Not a day: "not a day, such as 12-18" (`cell-value.ts:542`), "not a day, such as date:12-18" (`read-pieces.ts:99`), "not a date, such as 2026-12-18" (`whyNotDate`, used by `many-fields.ts:249`), "Type a real day or month, …" (`limits.ts:25`).
- Missing sign: "needs a sign: -500 is money out, …" (`signed-amount.ts:11`), "Add a sign: -500 is money out, …" (`read-debt.ts:37`), "needs a sign, + or -" (`debt-reads-as.ts:31`).
- Written twice word for word: "needs what arrived, such as = 1950" (`read-pieces.ts:397`, `transfer-cells.ts:178`), "a receipt holds only what was bought" (`read-debt.ts:16`, `read-transfer.ts:135`), "… twice, kept once" (`read-pieces.ts:711`, `read-ordinary-line.ts:282`), "Add an amount" (`read-ordinary-line.ts:223`, `read-transfer.ts:193`).

**Against the docs:** silent.

## 12 Dates, money, quantities, ids
**How it is done:** `today` is always a parameter; nothing here reads the clock. Dates are `YYYY-MM-DD` strings, turned into a `Date` by `dateOf` (`days.ts:4`). Amounts go through `parseAmount` or `sumAmount`, `formatAmount` or `editableAmount`; quantities through `shared/quantity`; ratios in `BigInt`. The only ids made here are `new:<list>:<name>` (`typed-name.ts:85`).
**Variants:**
- *Date text:* 7 direct `toLocaleDateString('en-GB', …)` calls in 6 files, each with its own format: `day-cards.ts:67,86`, `days.ts:16`, `details.ts:101`, `last-price.ts:116`, `months.ts:14`, `period.ts:22`. None uses `dayText` or `weekdayText` of `shared/date/calendar-date.ts`. `last-price.ts:115` declares its own `dayText`, which leaves out the year of the line.
- *Building dates:* `new Date(year, month - 1, …)` in `days.ts:6` and `months.ts:5`. `months.ts:6` pads the month by hand, as `calendarDate` does.
- *Amount with currency:* `unsignedAmount` (`original-amount.ts:39`) and `signedAmount` (`transfer-details.ts:115,118,130`) from `shared/money/amount-text`; by hand as `` `${formatAmount(…)} ${currency}` `` in `debt-reads-as.ts:29`, `details.ts:83`, `transfer-reads-as.ts:50,77`.
- *Typed amount:* cell `amount` takes a sum (`sumAmount`, `cell-value.ts:308`); `before discount`, `printed total` and `original amount` take only a single number (`parseAmount`, `cell-value.ts:321,349`, `original-amount.ts:21`). In the quick line `*` and `fee:` take sums, `was:` does not (`read-pieces.ts:249,275,295`).
- *Yes or no:* 0/1 numbers in `ListedTransaction` (`day-cards.ts:17-30`), booleans in `GridRow`, `EmptyRow` and `TransactionLine`; tested with `=== 1` (`details.ts:156`, `grid-rows.ts:67`) or as truthy (`details.ts:70`, `matches-csv.ts:59`, `month-flows.ts:10`).
**Against the docs:** matches "whole minor units". architecture.md puts "how a date and a time are read and written" in `shared/date`; this folder has its own.

## 15 Anything else
- **Name lookup without case.** `byName` (`typed-name.ts:6`) is used in `cell-value`, `many-fields`, `pick-item`, `read-pieces`. By hand: `read-pieces.ts:228,608,635`, `search-line.ts:111`, `wallet-word.ts:49`, `category-by-name.ts:27`, and joined words in `readItem` (`read-pieces.ts:538`). `unitNamed` in `shared` is the same for units.
- **`_` and space.** `oneWord` in `shared/names` writes `_`. The reverse, `.replaceAll('_', ' ')`, is written by hand 6 times (`read-pieces.ts:227,608,630,654`, `search-line.ts:72`, `wallet-word.ts:57`). `search-line.ts:111` compares both sides through `oneWord` instead.
- **Name by id.** `list.find(({ id }) => id === x)?.name` is inline on 11 lines, with fallback `''`, `'—'`, `'Receipt'` or none.
- **Markers.** Two tables of the same prefixes: `namedMarkers` (`read-pieces.ts:101`, field `prefix`, `kind`) and `filterMarkers` (`filters.ts:24`, field `marker`, `field`). `meant-as.ts:2` and `marker-text.ts:22-30` hold the prefixes again. `was:`, `orig:`, `rate:`, `fee:`, `date:`, `period:` are string literals with `startsWith` and `slice('x:'.length)` in `cell-value.ts:515-525`, `more-words.ts:45-51`, `read-pieces.ts`.
- **Splitting text into words.** `wordsOf` (`read-pieces.ts:110`, where `;` is a word), `.split(/\s+/).filter(Boolean)` (`debt-more.ts:30`, `marker-cell.ts:21`, `wallet-word.ts:65`; `cell-value.ts:430` without the filter), `.split(' ')` (`search-line.ts:36,63`, `cell-value.ts:408`).
- **The More cell.** The ordinary, debt and transfer versions each build and read it separately: `cell-value.ts:466,710`, `debt-more.ts:16,28`, `transfer-cells.ts:31,153`. The first two share `readMoreWords`; the transfer one reads pieces with `readSlots`. The note is cut off with `split(';', 1)` in `cell-value.ts:469` and `transfer-cells.ts:156`.
- **Is it a debt or a transfer.** `isDebt(row)` everywhere but `read-ordinary-line.ts:225` and `quick-line.ts:132`, which compare the id. There is no `isTransfer`: `=== transferCategory.id` in `day-entries.ts:47`, `row-value.ts:16`, `transfer-details.ts:24,28`.
- **Active only.** `!archived` is filtered inline on 9 lines. Whether a list holds all or only active ones is told by a comment (`cell-value.ts:140`, `quick-line.ts:41,43`, `suggestions.ts:11,15`).

**Against the docs:** silent on all of these. CODING_STANDARDS.md forbids comments that say what a function does; a few of the 167 top-level `/** */` comments do, such as `selection.ts:28` and `several-lines.ts:103`.

Files skipped: none.
