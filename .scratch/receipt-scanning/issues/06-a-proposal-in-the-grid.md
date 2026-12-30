# 06: A proposal in the grid

**What to build:** A reading of a receipt shows in the add pane as a proposal: a new receipt in a dashed frame with "nothing saved yet", with the shop, the date, the printed total and the wallet in its header, and one row per printed line. Each row has the item, product and category the reader suggested from my lists, or the printed text as a new item name. I edit the header and the rows like typed ones, add an empty row, delete a row, and nothing is saved. The quick line is away while the proposal is open.

This ticket carries the new kind of row. Today an unsaved row with an amount saves itself as soon as a cell is edited, and every field of the slip saves to the open receipt; a proposed row and a proposal's header must never do that. Nothing starts a scan yet (ticket 11) and nothing accepts one (ticket 10): the page tests put a reading into the store. Matching to earlier printed texts and the marks are ticket 12, the photo is ticket 14, the warnings are ticket 16.

The types `Reading` and `Line` and the reading of printed numbers come from `src/shared/receipt-reading` (ticket 03). The function that builds the rows is in the `logic` of `transactions` and imports nothing of the `scanning` feature.

Spec: `../spec.md` (user stories 45 to 47, 50 to 52, 57 to 61, 70, 82, 87 and 89; The proposal; The look, "The scan"; Testing Decisions 2 and 4). Read `CODING_STANDARDS.md` ("Tabs", "Keys") first. The look is variant C of the prototype (branch `prototype/receipt-scanning`, `/?variant=C`).

**Blocked by:** 02, 03. If the user cannot do 02 soon, start without it and name the risk under `## Answer`: 02 may add a field to the reading's shape.

**Status:** resolved

- [x] The proposal is in a store of this tab and in no setting, `sessionStorage` or table. The store holds one scanned receipt as running, failed with its sentence, or ready with its header and rows; this ticket draws only the ready one. A second tab of the same profile shows nothing of it
- [x] While a proposal is open, the add pane shows it and not the open receipt: when another tab starts or continues a receipt meanwhile, this tab goes on showing the proposal, and not that receipt's slip or lines
- [x] The proposal shows in a dashed frame with "nothing saved yet", with the cursor on the item of the first row
- [x] The header: the shop is one of my shops when its name is the same ignoring case, else "Create ..." with the printed name, else empty when none was read. A printed shop name that cannot be a new shop (it starts with `-` or holds `_`) leaves the shop empty. The date as read, or the date of the add pane when none was read. The printed total as read, or empty. The wallet of the add pane, the one "Receipt: start" takes
- [x] A row takes its quantity and amount from the receipt. The read unit price is kept on the proposed row for ticket 12, shows in no cell and is not saved
- [x] The reader's item is taken when it is one of my items, its product when it is a product of that item (or, with no item, the product with its own item), its category when it is one of the categories a cell offers (active; not Transfer, Debt or Correction; a shared name by its path)
- [x] With no item, the printed text is the "Create ..." item, with each `_` in it written as a space. When it still cannot be an item name (it has no letter, or a product has that name, ignoring case as names are compared), the item stays empty, the printed text stays on the row, and the row carries the reason "no item could be proposed" for ticket 12 to show
- [x] A printed unit that is none of my units leaves the unit empty; the printed size is taken only with a unit of mine. No new product or unit is ever proposed
- [x] A line with a discount above zero has the paid amount as its amount and the printed amount as its price before discount. A discount of zero, or one that is not less than the printed amount, sets no price before discount
- [x] A line printed with a minus is proposed with its amount unsigned; ticket 12 marks it
- [x] Editing any cell of a proposed row, or any field of the proposal's header (shop, date, wallet, tags, people, event, note, printed total), writes nothing to the database; a test edits a row with an amount and a header field and finds no transaction, no receipt and no changed setting
- [x] The header's Discount field is not shown on a proposal
- [x] "Create ..." taken by hand in a cell of a proposed row creates the name at once, as in a typed row. A shop taken as "Create ..." by hand in the header is made at once too, as on a typed receipt. Only the names that the scan itself proposed wait for Accept
- [x] While a proposal is open the add pane commands do what the table below says
- [x] While a proposal is open, pane 3 is not usable and the quick line is not drawn; the page's entry pane and "Add transactions" are the grid. A line that was typed and not entered is still there when the quick line is back
- [x] When the details, the selection or the search form cover the add pane, the proposal stays in its store and shows again with the add pane. Going to another page keeps it, as it keeps unsaved rows
- [x] Building the header and the rows from a reading is a pure function with tests: a suggestion in the lists and one that is not, the new item name, a text that cannot be a name, an unknown unit, a size, a line discount, a reading with no shop, date or total
- [x] Page tests put a reading into the store and go through the proposal by keyboard, with the database functions replaced
- [x] The frame follows variant C of the prototype; pictures in both themes were looked at

The add pane commands while a proposal is open:

| Command | Key | Today | While a proposal is open |
|---|---|---|---|
| Empty row | `alt+r` | adds an unsaved row | adds an empty row to the proposal |
| Repeat row | `alt+a` | repeats the last saved row | repeats the last proposed row, unsaved |
| Delete the entered row | `prefix x` | deletes with Undo | drops the proposed row, no Undo, no write |
| Clear just entered | `alt+c` | clears just entered | not usable |
| Date back, date forward | `alt+[`, `alt+]` | step the stored date | step the proposal's date in the store |
| Receipt: start or close | `prefix r` | starts or closes a receipt | not usable |
| Receipt: continue, add in, take out | `prefix k`, `p`, `o` | change the open receipt | not usable |
| Add transactions | `prefix n` | moves to pane 3, the quick line | moves to the proposal's grid |

## Answer

A reading shows in the add pane as a proposal, and nothing of it is saved. The parts, all in `src/features/transactions`:

- `logic/proposal.ts`: `buildProposal(reading, lists, top)` makes the header and the rows, as a pure function. `lists.categories` are those with their paths, archived ones too, and `top` is the date and the wallet of the add pane.
- `stores/scan.ts`: `useScan` holds `scan`, which is undefined, `running`, `failed` with its `reason`, or `ready` with `header` and `rows`. `openProposal(state)` gives the ready one.
- `utils/show-proposal.ts`: `showProposal(reading, lists, top)` builds it, opens it and puts the cursor on the first item.
- `utils/proposal.ts` and `utils/edit-proposal-header.ts`: the only ways to change it. A keep that ends after its row or the proposal is gone changes nothing.
- `components/proposal-pane.tsx`: the pane. Its grid is `EnteredGrid`, and its header the fields of `Slip`, which moved to `slip-fields.tsx`.

The header and the rows are shaped as `acceptProposal` takes them. A proposed shop is in the `newNames` of the header and a proposed item in those of its row, each with its stand-in id in `shopId` or `itemId`. A row has a wallet, an event, people or tags only when they differ from the header's. Before Accept, a row may have no amount (an empty or repeated row), and `toFinish` may be missing.

**Risk:** this was built before ticket 02. If 02 adds a field to a line or changes what a suggestion holds, `buildProposal` is the only function here that reads one.

Choices that the ticket leaves open:

- A suggested item that is not in my lists counts as no item: then the product is taken with its own item, and without one the printed text is the new name.
- When one of my items has the printed text as its name, that item is taken and none is created.
- A discount printed in percent is not taken off, as it is no amount. A printed total of zero or below is left empty, and so is a quantity of zero.
- The size is taken only when the unit of the line is a unit of mine that is counted, such as pack, and the unit of the size is mine too.
- An emptied amount of an unsaved row is refused with "a row needs an amount", as nothing is saved that the old sentence could speak of. This sentence is new, and it also shows on an empty row that was typed.
- With no rows left, the frame says "No rows in this proposal" and that the key of "Empty row" adds one. These sentences are new.
- The row's reason is in the store (`reasons`) and shows nowhere yet: ticket 12 draws it.

Not tested with two real tabs: that a second tab shows nothing follows from the store, which writes nowhere. The tests check that `sessionStorage` stays empty and no setting changes.
