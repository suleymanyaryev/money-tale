# Receipt scanning

Status: ready-for-agent

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/12, which the pull request closes. Its acceptance criteria are the "Done when" list of `docs/milestones/12-receipt-scanning.md`. Product rules: "Receipt scanning" in `docs/planning/feature-scope.md`. Tables: `docs/planning/data-model.md`. Words in **bold** are in `GLOSSARY.md`.

Beside this file:

- `notes.md`: the discussions of 2026-12-28 to 2026-12-30 that this spec was written from.
- `research.md`: which endpoints answer a browser, their lists of models, effort levels, how an image is sent.
- `research-2.md`: Tauri's HTTP plugin, HEIC decoders, how browsers turn a photo upright.
- `prototype/RESULTS.md`: nine models on 13 real receipts.
- The scripts of that test, `prototype/reader.ts` and `run.ts`, are only on the branch `prototype/receipt-scanning`. The real reader started from them.
- The look: the folders named `prototype-scan` under `src/features/transactions`, `src/features/settings` and `src/shared` (variant C of the scan at `/?variant=C`, variant D of Settings at `/settings?variant=D`). They are throwaway: ticket 01 keeps them on the branch `prototype/receipt-scanning` and removes them from this one.

The on-device reader of milestone 12.2 (issue 94) is not part of this spec.

## Problem Statement

My evening is four long paper receipts. Typing them takes most of the time I spend in the app, and almost all of it is copying: the shop prints the name, the quantity, the price and the amount, and I type each again. The same goods come back every week under the same printed words, and I name them the same way every time.

## Solution

I choose the photos of my receipts, and each becomes a **Proposal**: a new **Receipt** with its shop, date and printed total, and one row per printed line, in the same grid I type in. The photo stands beside the grid. A line the shop printed before gets the item, product, category, unit and size I gave it last time. A line the app is not sure of is marked and says why. I fix what is wrong like in any typed row and accept the whole receipt with one key. Until then nothing is saved, and discarding leaves nothing.

The reading is done by an AI model at an endpoint I set up myself in Settings, with my own key: its API style, base URL and key, a connection test, then the model, then a test that the model reads images. No server of ours is in between. The web app calls the endpoint from the page; the **Desktop app** sends the request through its own core, so it also works with an endpoint that refuses a browser.

## User Stories

Setting up the scanning endpoint

1. As the user, I want one row "Scanning endpoint" in Settings that says "Not set up", "Set up but not tested", "Ready to scan" with the host and the model, or which check failed and why, so that I see the state without opening anything.
2. As the user, I want that row to open a dialog with the steps on a numbered rail (done, current, failed, locked), so that I know what comes next.
3. As the user, I want to choose the API style, the Anthropic style or the OpenAI style, so that the app speaks to my endpoint in its language.
4. As the user, I want to type the base URL up to and including its version part, with an example of each style as a hint, so that the app guesses no paths.
5. As the user, I want to type my key in a field that hides it, so that it is not read over my shoulder.
6. As the user, I want "Test" to say whether the key is valid and the endpoint answers, so that I do not find out in the middle of a scan.
7. As the user, I want a wrong key told apart from no answer, where the endpoint lets the app see the difference, so that I know what to fix.
8. As the user, I want Enter in the base URL or the key to run "Test", so that I stay on the keyboard.
9. As the user, I want the model field locked until the connection test passed, so that I never choose from a list that is not there.
10. As the user, I want to choose the model from the models the endpoint lists, so that I do not type an id by hand.
11. As the user, I want to type a model when the endpoint lists none, so that such an endpoint still works.
12. As the user, I want models that the endpoint says cannot read images left out of the list, so that I cannot choose one by mistake.
13. As the user, I want a small image sent once a model is chosen, so that a model that cannot read images fails in Settings and not in a scan.
14. As the user, I want to choose an effort level beside the model, with "Provider default" first, so that I can trade speed for care on a model that has levels.
15. As the user, I want only the levels the endpoint lists for the model, and low, medium and high where it lists none, so that I rarely choose a level the model refuses.
16. As the user, I want advanced settings folded away, so that the dialog stays short.
17. As the user, I want to change the cap on the reply's tokens there, so that an endpoint with little credit accepts my requests.
18. As the user, I want to type extra headers there, one `name: value` per line, so that an endpoint that asks for its own headers works.
19. As the user, I want each field saved as I change it, with no Save button, so that closing the dialog halfway loses nothing.
20. As the user, I want the results of both tests kept, so that I can scan after a restart without testing again.
21. As the user, I want a change of the API style, the base URL or the key to clear the model and both tests, so that I never scan with a model of another endpoint.
22. As the user, I want a change of the model to clear only the image test, so that I do not test the connection again.
23. As the user, I want a "Ready to scan" sign once both tests passed, so that I know I am done.
24. As the user, I want the dialog to say what a scan sends and what it never sends, so that I know before I scan.
25. As the user, I want the advice to use a key with a low spend limit, so that a leaked key costs little.
26. As a user of the web app, I want a line naming the HEIC decoder and its licence, so that the app says what it carries.
27. As the user, I want the key in no **Backup**, so that a backup file I pass on does not give my key away.
28. As a user of the **Desktop app**, I want an endpoint that refuses a browser to pass the same tests and scan, so that I can use the subscription I already pay for.

Starting a scan

29. As the user, I want a command "Scan a receipt" with a prefix key on the Transactions page, so that a scan starts from the keyboard.
30. As the user, I want that command to say "No scanning endpoint is set" and to offer "Open Settings" when no endpoint is ready, so that I know what is missing before I choose a file.
31. As the user, I want to choose one or more image files, on a laptop and on a phone, so that photos from my phone can be scanned.
32. As the user, I want a HEIC photo to work in every browser, so that I do not convert my phone's photos first.
33. As the user, I want several chosen files to be one receipt each unless I say "These are one long receipt", so that both a long receipt and an evening of receipts take one step.
34. As the user, I want the photos of a long receipt sent in the order of their file names, so that the lines come out in order.
35. As the user, I want a scan to close the **Receipt** I had open, in every tab as closing does today, so that the scanned lines do not land in it.
36. As the user, I want the photo to show at once in the place of the list of days, so that I see what is being read.
37. As the user, I want a running scan to show the seconds passed and a "Stop" button, so that I know it works and can end it.
38. As the user, I want Stop to end the request and drop that receipt without a question, so that a wrong file costs nothing.
39. As the user, I want a scan that takes longer than 3 minutes to fail and offer "Scan again", so that I never wait without end.
40. As the user, I want at most three scans to run at once and the rest to wait, so that my endpoint does not refuse them.
41. As the user, I want a scan that got no answer to say "The endpoint did not answer. Check the connection and the base URL", so that I know where to look.
42. As the user, I want a reply in a wrong format sent back to the model once, so that a small slip costs me nothing.
43. As the user, I want a scan that still fails to say so, leave nothing and offer "Scan again", so that I can try once more or type the receipt.
44. As the user, I want a running scan to finish with the endpoint it started with, so that changing Settings meanwhile breaks nothing.

Checking a proposal

45. As the user, I want the **Proposal** to show as a new receipt in the add pane, in a dashed frame with "nothing saved yet", so that I never take it for saved rows.
46. As the user, I want the shop chosen from my shops, and a shop the reader did not find shown as "Create ..." with the printed name, so that the header is usually right.
47. As the user, I want the date and the printed total filled in, and the wallet I used last, so that I only change what differs.
48. As the user, I want a line the same shop printed before to get the item, product, category, unit and size of my newest transaction with that **Printed text**, so that I name goods once.
49. As the user, I want a line that differs by one letter or is cut short to get the same proposal and a mark, so that a small misreading still finds its match.
50. As the user, I want a line with no earlier match to get the reader's suggestion from my own items, products and categories, and a mark, so that new goods need little typing.
51. As the user, I want a line with no fitting item to keep its printed text as a "Create ..." item name, and a printed text that cannot be an item name to leave the item empty with a mark, so that I can accept it or pick another.
52. As the user, I want a scan to propose no new product and no new unit, and an unknown printed unit left empty and marked, so that my lists do not fill with misreadings.
53. As the user, I want a row marked when the read quantity times the read unit price is not the printed amount, with both numbers in the reason, so that I see a misread number at once.
54. As the user, I want a row marked when the reader was unsure of one of its fields, with the field in the reason, so that I look at the photo there.
55. As the user, I want each marked row to say why in a line under it, so that I do not guess.
56. As the user, I want a key that jumps to the next marked row, so that I check the doubtful rows first.
57. As the user, I want the cursor on the item of the first row when a proposal shows, so that I start at the top.
58. As the user, I want to edit a proposed row like a typed row, with the same cells and suggestions, so that I learn nothing new.
59. As the user, I want an edited proposed row to stay unsaved, so that nothing is written before I accept.
60. As the user, I want to add an empty row and to delete a row in a proposal, so that a missed or invented line is fixed in place.
61. As the user, I want a line with a printed discount to get the paid amount as its amount and the printed amount as its price before discount, so that it matches how I type discounts.
62. As the user, I want a discount on the whole receipt shown at the foot of the grid and spread over no row, with the advice to type it into Discount on the receipt after accepting, so that I decide what to do with it.
63. As the user, I want lines the reader could not place listed at the foot of the grid, word for word, so that nothing printed is dropped in silence.
64. As the user, I want the total check of a receipt to work on a proposal, so that I see when the rows do not add up to the printed total.
65. As the user, I want a warning when a saved receipt has the same shop, date and printed total, so that I do not enter a receipt twice.
66. As the user, I want to continue past that warning, so that two equal receipts are possible.
67. As the user, I want the rows I have not edited matched again when I change the shop, so that a wrongly read shop does not cost me every match.
68. As the user, I want to scroll and zoom the photo by keyboard and pointer, so that I can read small print.
69. As the user on a narrow window or a phone, I want the photo and the grid as two tabs, so that each has room.
70. As the user, I want the quick line hidden while a proposal is open, so that I do not save a line by mistake.

Accepting and discarding

71. As the user, I want Cmd+Enter (Ctrl+Enter on Windows and Linux) to accept the proposal, also while I type in a cell, so that one key ends the check.
72. As the user, I want accepting to save the receipt and all its rows together, so that a failure never leaves half a receipt.
73. As the user, I want the new item names and the new shop created in that same save, so that nothing is created for a scan I discard.
74. As the user, I want each saved transaction to keep its printed text, so that the next receipt of that shop matches.
75. As the user, I want a row with no category saved as "to finish", like a typed row, so that an incomplete row does not hold up the rest.
76. As the user, I want Accept to refuse when a row has no amount, move to that row and say why, with nothing saved, so that I fix it and press again.
77. As the user, I want the accepted receipt to be the open one, like a typed one, so that I can add a line.
78. As the user, I want the marks gone after accepting, so that saved rows look like any other.
79. As the user, I want the photo gone from the app after accepting or discarding, so that the app keeps no pictures of my receipts.
80. As the user, I want "Discard the scan" as a command that asks first, so that I do not lose my fixes by a slip.
81. As the user, I want a discarded scan to leave no transaction and no item or shop it proposed, so that a bad scan leaves no trace.
82. As the user, I want a name I created by hand in a cell to stay after a discard, as it does for a typed row, so that the grid behaves one way.

Several receipts

83. As the user, I want the receipts I chose shown as a rail of pictures above the photo, each as running, waiting, ready or failed with its reason, so that I see how the evening stands.
84. As the user, I want one proposal shown at a time and the next one shown after I accept or discard, so that I check them in order.
85. As the user, I want "Scan again" and "Remove" on a failed receipt in the rail, so that one failure does not block the others.

Tabs and leaving

86. As the user, I want the browser to ask before a refresh or a close while a scan runs or waits, so that I do not lose it by accident.
87. As the user, I want a second tab to show nothing of a scan in the first, and to be able to hold its own, and my proposal to show nothing of a receipt that another tab opens meanwhile, so that tabs do not disturb each other.
88. As the user, I want a restore or an exit in another tab to drop my scan, so that the tab reloads or leaves without a question and I never accept into replaced data.
89. As the user, I want a scan to never be saved by another tab, so that "nothing is saved until I accept" holds.

Privacy

90. As the user, I want only the photo and the names of my items, products, categories and shops sent, so that my amounts, people and notes stay on the device.
91. As the user, I want no request made by the app except to the endpoint I set, so that I know where my photos go.

## Implementation Decisions

### Tables and settings

- `transactions` gains `printed_text` (text, optional). It is released with this milestone and goes into the list of released columns in the ticket that adds it, though no tag holds it yet. Nothing else is released: there is no `receipt_photos` table.
- An index on `shop_id` exists; matching reads the transactions of one shop that have a printed text.
- The **Scanning endpoint** is one **Device setting** holding the API style, base URL, key, model, effort level, cap on reply tokens, extra headers, and whether each of the two tests passed. It lives in `settings`, which a backup leaves out, so the key is in no backup. A restore leaves it as it is.
- The key is not encrypted on its own. The profile's database is encrypted when the profile has a password (ADR 0006); without one the key is readable in that file, like the rest of the data.

### Where the code lives

- **A new feature `scanning`** holds the reader and its endpoint: the two API styles, the connection test, the list of models, the image test, making a photo ready (decoding HEIC, making it smaller), reading one receipt, and its part of Settings, which the settings page mounts. It knows nothing of the grid, rows or receipts. It takes the four lists of names as plain texts and gives back a reading (the type below) or a failure with its reason.
- **The `transactions` feature** holds everything from a reading on: the queue of scans, the proposal with its rows, matching, the marks, the photo beside the grid, accepting and discarding, and the commands. It imports `scanning` through its `index.ts`, but its `logic` may import only `src/shared`. `scanning` never imports `transactions`.
- **`src/shared/receipt-reading`** holds what both features need and what knows neither: the types `Reading` and `Line`, and the pure functions that read a printed amount and a printed quantity. `scanning` checks a reply against the type; the `logic` of `transactions` builds rows from it.
- **`src/db`** holds the SQL: the printed texts of a shop for matching, the receipts with the same shop, date and printed total, and accepting a proposal.
- **`shared/desktop`** holds the `fetch` that goes out through the desktop app's core. `@tauri-apps/*` stays there.
- **`shared/ui`**: `Dialog` gains a wide option. New primitives that have more than one user or visual state get stories.

### The reader

- Plain `fetch`, no SDK. One module per API style, both behind one small interface that is handed the `fetch` to use. The web app hands it the browser's `fetch`. The desktop build hands it the one of `shared/desktop`. Nothing else differs between the two builds.
- The pure parts (building a request, reading the events of a streamed reply, checking a reply, the size a photo is drawn at) are `logic`. Reading printed numbers is in `src/shared/receipt-reading`. The part that calls `fetch` and the canvas is `utils`.
- The reader takes the effort level, the cap on reply tokens (16,000 when not set) and the extra headers from its first ticket on. The later ticket on them adds only the fields in Settings and the list of levels.
- The categories are sent as they are typed in a cell: only active ones, without Transfer, Debt and Correction, and one whose name another shares as its path.
- **The Anthropic style** posts to `<base URL>/messages` with `x-api-key`, `anthropic-version` and Anthropic's browser opt-in header. It sends no `temperature`, `top_p` or `top_k`. The effort level goes in `output_config.effort`. Its list of models is `<base URL>/models`, read to the end of its pages; an entry's `capabilities` may be missing.
- **The OpenAI style** is Chat Completions only: it posts to `<base URL>/chat/completions` with `Authorization: Bearer`. The effort level goes in `reasoning_effort`. Its list of models is `<base URL>/models`.
- Extra headers are added to every request of both styles, after the style's own, so they can replace one.
- Every request sends the cap on reply tokens and asks for a streamed reply. The text and, where given, the stop reason are collected from the stream.
- A model is left out of the list only when the endpoint says it cannot read images. Where the list says nothing, every model is offered and the image test decides.
- Effort levels come from the endpoint's list where it gives them (the Anthropic style's capabilities; fields such as OpenRouter's and Mistral's are read where present). Otherwise "Provider default", low, medium, high. "Provider default" sends no effort field. A level the endpoint refuses shows as the endpoint's error.
- **The connection test** asks for the list of models. A reply with a status tells a wrong key (401, 403) from other failures; no reply at all is "the endpoint did not answer". A list that cannot be read as one counts as "lists no models", and the model is typed.
- **The image test** sends a small built-in image with a question whose answer is in the image, and passes when the reply holds it.
- **One receipt is one request** with all its photos and the four lists of names. The prompt asks for one JSON object and nothing else; the app does not rely on an endpoint's forced JSON output.
- **The reply's shape**, from the prototype, where it read 13 real receipts on nine models with no reply failing the check:

```ts
type Line = {
  printed_text: string
  quantity: string | null
  unit: string | null
  size: string | null
  unit_price: string | null
  /** The amount printed on the line, before a discount printed under it. */
  amount: string
  /** A discount printed for this line alone, as printed. Paid = amount minus this. */
  discount: string | null
  price_before_discount: string | null
  /** Names of the fields above that the reader could not read with confidence. */
  unsure: string[]
  suggestion: { item: string | null; product: string | null; category: string | null } | null
}

type Reading = {
  shop: string | null // one of the user's shops, spelled as sent, or the printed name
  date: string | null // YYYY-MM-DD
  total: string | null
  lines: Line[]
  receipt_discount: string | null
  unplaced: string[]
  unsure: string[] // "shop", "date", "total"
}
```

- Every amount, price and quantity is a string as printed. The app turns it into minor units or thousandths. A lone separator with three digits after it is thousands in an amount and a decimal in a quantity.
- **The check of a reply** is the app's own, with no validation library. A reply that fails it is sent back once, in the same conversation, with the reason. A second failure, no answer, a reply cut off at the token cap, or more than 3 minutes fail the scan with their reason. A model that refuses, as the stop reason or the refusal in the stream says, fails the scan and the image test with "The model refused to read this photo." Only a wrong format is retried.
- **Stop** aborts the request and reports neither a reading nor a failure. Stop and the time limit are told from other failures by the reader's own signal, not by the name of the error: the desktop app's `fetch` rejects an abort with another error.
- **The prompt** starts from the prototype's, which holds what the test taught: keep the printed text word for word in its own script with the size and unit in it, leave out tax, cash, change and card lines, never calculate, and name only from the lists.

### Making a photo ready

- A photo is drawn to a canvas at 2048 pixels on its longest side and sent as JPEG at quality 80. A smaller photo is not made larger. The size is a pure function with tests; the drawing is proven end to end, since the unit tests draw no canvas. Browsers turn a photo upright by themselves when it is drawn, so there is no rotation code.
- A HEIC file is recognised by its `ftyp` box, not by its name or type. The web build loads `libheif-js` as a chunk of its own, only when a HEIC is chosen and the browser cannot open it. The desktop build carries no decoder: its web view opens HEIC.
- The made-ready photo is held in memory for the proposal and dropped when the proposal ends. Nothing is written to storage.

### The desktop app's core

- Tauri's HTTP plugin gives the page a `fetch` whose reply is read as a stream. The desktop build sends every scanning request through it: the connection test, the list of models, the image test and the scans.
- The capability file allows `https://*:*`, `http://localhost:*` and `http://127.0.0.1:*`, with redirects limited to allowed addresses (`scopeRedirects`). The plugin is built without its `cookies` feature, so no cookies are kept.
- The plugin adds an `Origin` header. The first ticket of this part sends one real scan to OpenCode Go with a streamed reply. If the header does harm there, an own command with a channel replaces the plugin, behind the same `fetch` interface.
- Closing the window of the desktop app while a scan runs or a proposal waits drops it without a question. The one hook for a closing window is taken by the automatic backup.

### The proposal

- A proposal is interface state of one tab: a store in `transactions` with the queue (each receipt as waiting, running, ready or failed with its reason, and its photos) and, for the shown one, the header and the rows. It is never in `sessionStorage`, in a setting or in the database.
- A proposed row holds what an unsaved row of the grid holds, and in addition its printed text, the read unit price, its mark with the reasons, whether the user edited it, and a new item name that waits for the save. The grid draws it with the cells of a typed row. The unit price is not a cell and not a column: it is kept on the proposed row only, for the mark.
- **Editing a proposed row never saves.** Today an unsaved row with an amount saves itself when a cell is edited; a proposed row takes another path that only changes the store. Choosing "Create ..." for an item in a proposed cell by hand creates the name at once, as in a typed row.
- **The header of a proposal never saves either.** Its fields (shop, date, wallet, tags, people, event, note, printed total) change only the store; on a typed receipt each saves to the open receipt. The Discount field of the slip is not shown on a proposal. A shop taken as "Create ..." by hand in the header is made at once, as on a typed receipt; only the shop that the scan itself proposed waits for Accept.
- **The header from a reading:** the date as read, or the date of the add pane when none was read; the printed total as read, or empty; the wallet of the add pane, the one "Receipt: start" takes; no shop when none was read.
- **Building the rows** from a reading is a pure function: given the reading, the matches of the shop and the user's lists, it returns the header, the rows with their marks, and the warnings. Per line:
  1. the same printed text at the shop (equal after lower-casing and collapsing spaces): copy the item, product, category, unit and size of the newest such transaction, no mark;
  2. else a near one (one letter differs, or one is the beginning of the other and at least 6 letters long): the same, marked "only a near match" with the earlier text;
  3. else the reader's suggestion, marked "no earlier match": its item when it is one of the user's items, its product when it is a product of that item (or, with no item, the product with its own item), its category when it is one a cell offers;
  4. else the printed text as a new item name, marked, with each `_` written as a space. A text that still cannot be an item name (no letter, or the name of a product, ignoring case) leaves the item empty, and the row is marked "no item could be proposed".
  From a match, a category or a wallet that is archived and an item, product or unit that is gone are not taken; the row is filled as far as it can be and marked "only a part of the earlier row could be used".
  Quantity and amount always come from the receipt. A printed unit that is none of the user's units leaves the unit empty and marks the row; the printed size is taken only with a unit of the user's. A line discount above zero and below the printed amount gives amount = printed amount less the discount, and price before discount = the printed amount; any other discount sets no price before discount. A line printed with a minus is proposed with its amount unsigned and marked; the user sets `!refund` or deletes the row. A row is marked when the read quantity times the read unit price differs from the printed amount (before a line discount) by more than one minor unit, and when the reader named one of its fields as unsure. A row has one mark; the reasons are listed in it. Editing a cell takes away the reasons about it.
- The shop of the reading is matched to the user's shops by name, ignoring case. No match makes it a new name that waits for the save. A printed name that cannot be a new shop (it starts with `-` or holds `_`) leaves the shop empty.
- Changing the shop in the header runs the matching again for the rows the user has not edited.
- The receipt-wide discount and the unplaced lines are shown at the foot of the grid and are in no row. The foot row of the discount says to type it into Discount on the receipt after accepting; nothing spreads it over proposed rows. The total check of a receipt counts every proposed row, with its amount as money out, or as money in for an income category or a refund.
- The duplicate warning asks the database for a saved receipt with the same shop, date and printed total. It is not asked while the shop is a new name.
- **Accepting** is one database function and one write: it makes the new shop and the new item names, inserts the receipt and its transactions with their positions and printed texts, and makes that receipt the open one. It saves the whole header: the event, the people, the tags and the note too. It uses the same row rules as a typed line. "To finish" means what it means today: a row with no category is saved as "to finish", and nothing else that a scan leaves empty makes it so. A row with no item is saved with no item. A row with no quantity is saved without its unit and size. A row whose amount is empty or zero is refused before the write: the cursor moves to it and the reason shows where it is typed. A name that was deleted or archived in another tab since the proposal was built makes the write refuse with its reason, and nothing is saved.
- Accepting shows no Undo. The saved rows are deleted like any others. It counts as rows entered, so the offer of a backup comes as after typing.
- Cmd+Enter while a cell is edited: the cell editor today takes Enter with any modifier. It leaves Enter with Cmd or Ctrl alone; the cell first keeps what is typed, and then the scan is accepted. A typed value that is refused stays in its cell with its reason, and nothing is accepted.
- A scan closes the open receipt before the proposal shows. The open receipt is one setting for all tabs of a profile, so it closes in every tab, as closing does today. While a proposal is open, the tab shows nothing of a receipt that another tab opens meanwhile. On Accept the scanned receipt becomes the open one, in all tabs.
- While a scan runs or a proposal waits, the page listens to `beforeunload`, so the browser asks "Leave this page?". It is the app's first such question. A restore or an exit in another tab drops the scan and removes the listener first, so the tab reloads or leaves without the question. Exit in this tab does the same; a restore in this tab drops the scan where it drops the unsaved rows.
- The quick line is not shown while a proposal is open: pane 3 is not usable, and the page's entry pane and "Add transactions" are the grid. The add pane commands that change the open receipt are not usable; "Empty row", "Repeat row", deleting a row and the date steps work on the proposal (the table is in the ticket "A proposal in the grid").
- When the details, the selection or the search form cover the add pane, the proposal stays in its store, and Accept and Discard are not usable until the add pane shows again. Going to another page keeps the proposal and a running scan.

### Keys and commands

- "Scan a receipt": `prefix f` on the Transactions page (`prefix s` is "Go to Settings"). The app hides a command that is not usable, so this one stays usable whenever an active wallet exists, as adding a row needs one. With no ready endpoint it opens no file chooser and shows the message "No scanning endpoint is set" with the action "Open Settings".
- "Accept the scan": `mod+enter`, working while typing. It needs a proposal that shows.
- "Next row to check": `alt+m`, working while typing. Not `alt+n`: Option+N starts an accent on a Mac, which can end up in the cell (ticket 12).
- "Discard the scan": in the palette, with no key of its own, behind a dialog that asks. It needs a proposal that shows.
- "Stop" and "Scan again" are buttons of the running or failed receipt, listed as commands of that part.
- Should one of these keys be taken, the ticket that adds the command says which it chose instead.

### The look

- **The scan** follows variant C of the prototype: the photo takes the place of the list of days at full height, with the rail of the queue above it; the add pane shows the proposal in a dashed frame; the reason of a mark is a line under its row; the receipt-wide discount and the unplaced lines are at the foot of the grid; below the desktop width the photo and the grid are two tabs.
- Not taken over from the prototype: a lit line on the photo and the photo following the selected row (the reply has no positions), rows that arrive while the scan runs (the rows show when the whole reply passed the check), and "Show it" on the duplicate warning.
- **Settings** follows variant D: one row in a group "Receipt scanning" and a wide dialog with the four steps on a rail. For the build: step 1 is not shown as done while the connection test has failed; the row has its own wording after a passed test with no model chosen; opening the dialog puts the keyboard on the current step; on a phone the dialog fills the screen and scrolls.

## Testing Decisions

A good test checks what the user or a later milestone can rely on: given this reply and these earlier transactions, these rows with these marks; after Accept, these transactions and nothing else; with "Provider default", a request with no effort field. It does not check which function was called or how components are split.

The seams are the four the earlier milestones use. The one new thing is what is faked: the reader is tested by handing it a `fetch` that answers from the test, which is the same hand-over the desktop build uses. No test calls a real endpoint.

1. **Database functions on real SQLite.** Prior art: the receipts and transactions tests on the in-memory test database.
   - accepting: the receipt, the transactions with positions and printed texts, the new shop and item names, the open receipt; a row saved as "to finish"; nothing written when a name has gone; nothing written for a discard, since a discard calls nothing
   - the printed texts of a shop: the newest wins; another shop's texts are not returned
   - a saved receipt with the same shop, date and printed total is found; one that differs in any of the three is not
   - `printed_text` in the released list; the scanning endpoint in no backup and unchanged by a restore
2. **Pure functions, test-first.** Prior art: the quick-line reader and grid rows tests.
   - printed numbers: both separators, thousands, three decimals in a quantity, a trailing and a typographic minus, text around the number
   - the check of a reply: each fault with its reason; a reply in a code fence; a reply that is not JSON
   - the request of each style: the headers, the photos, the names, the cap, the extra headers, no effort field for "Provider default", no amount, person or note anywhere in the body
   - the events of a streamed reply of each style, cut at awkward places
   - same and near printed texts: case, spaces, one letter, a prefix of 5 and of 6 letters, two letters
   - building the rows: each of the four cases, each mark with its reason, an unknown unit, a line discount, a suggestion that is not in the lists, a text that cannot be an item name, a match that names something archived or gone, the receipt-wide discount and unplaced lines kept out of the rows
   - what a change of each endpoint field clears, and when the endpoint is ready
   - recognising a HEIC by its first bytes
3. **The reader with a `fetch` from the test.** New tests on the existing kind of seam (a function with its outside world handed in).
   - a good reply in each style gives a reading
   - a wrong format is sent back once with the reason, and the second reply is taken
   - two wrong replies, no answer, a status with an error, a reply cut at the cap, a refusal and a passed time limit each fail with their own reason and without a retry, except the wrong format
   - Stop aborts the request
   - the connection test: a list of models, a wrong key, no answer, an endpoint with no list
   - the image test: a model that reads the image and one that does not
4. **The Transactions page and the Settings page, rendered with the database functions and the reader replaced.** Prior art: the Transactions page tests with the commands and the shortcut listener mounted.
   - the scan by keyboard: the command, the running state with Stop, the proposal with the cursor on the first item, the jump to the next mark, an edit that saves nothing, Accept and what shows after, Accept refused on a row with no amount, Discard with its question
   - several files: the choice of one long receipt, three running and one waiting, the next proposal after Accept, a failed one with "Scan again"
   - the command when no endpoint is ready
   - the shop changed: unedited rows matched again, an edited row kept
   - the warnings at the foot of the grid and the duplicate warning
   - the quick line hidden and back
   - Settings: each step locked until the one before passed, Enter running the test, the keyboard moving to the model, each field saved on change, what a change clears, the row's four states, a late answer of a test after the dialog was closed
5. **End-to-end, in Chrome and WebKit.** Prior art: the flows of milestones 4 to 11.
   - the main flow with an endpoint answered by the test: set the endpoint in Settings, scan a JPEG, fix a row, accept, restart the browser and find the receipt saved and open
   - a HEIC file scans in Chrome
   - a refresh with a waiting scan asks first, after a key press on the page; a second tab shows no scan
6. **By hand, written down in the pull request:** one scan in the desktop app against an endpoint that refuses a browser; one scan against a real endpoint of each style; the evening with four long receipts, timed.

Stories: the mark line under a row (each reason), the rail of the queue (waiting, running, ready, failed), the running scan, the photo view, the foot rows of the grid, the Settings row in its states, the step rail, and the wide `Dialog`.

A change to how a component looks is checked with `pnpm story:shot` in both themes.

## Out of Scope

- **Keeping the photo**: looking at a receipt's photo later, "Export photos", the photo archive in a restore, the `receipt_photos` table and the setting "keep receipt photos". Later versions. The user decided on 2026-12-30 that 12.1 keeps no photo.
- **The camera inside the app, pasting an image and dropping a file.** Later versions. On a phone the file chooser already offers the camera.
- **A queue of photos taken on the phone**, picked up on the laptop. Later versions, with sync.
- **The on-device reader** and the "reader" setting. Milestone 12.2, issue 94.
- **The Responses shape of the OpenAI style**, and any other API style.
- **Several saved endpoints.** One at a time; another is tried by overwriting the fields.
- **The cost of a scan.** The rule on showing a rough cost was dropped: the app does not know an endpoint's prices.
- **Telling "offline" apart.** A scan with no answer says so; the app does not watch the connection.
- **A proposal that survives a refresh or shows in another tab.**
- **Lighting the read line on the photo.** It needs positions that no tested model was asked for.
- **A proxy of ours** for endpoints that refuse a browser. The desktop app's core is the way to those.
- **A built-in list of providers or a recommended model.** Which model to scan with is the user's choice; the test's results are in `prototype/RESULTS.md`.
- **Undo of Accept, and "Delete all" for a scanned receipt.**
- **Training anything, or keeping what the reader returned** once the user corrected it.

## Further Notes

**What the test showed** (`prototype/RESULTS.md`), for whoever tunes the reader:

- No reply failed the format check in about 350 requests. What failed was the connection and the token cap.
- At 1568 pixels no model got an amount or a total wrong. Below it, two open models did, without marking it. Hence 2048.
- Without streaming, a reply that takes over about 2 minutes is lost.
- A cap of 8,000 tokens was too low for a 40-line receipt on thinking models; 16,000 was enough.
- A higher effort level did not read better.
- One model wrote Cyrillic text in Latin letters, which breaks matching. The prompt asks to keep each script as printed.
- The judge of the test was itself a model, so the counts on printed text are softer than those on numbers.

**To do first in the build:**

1. The desktop app's core: one real scan to OpenCode Go through the plugin, with a streamed reply. It needs the headers `x-opencode-session` (any made-up text) and an own `user-agent`.
2. The reader's suggestions: the test sent no names. Run the prototype script once with the user's real names of items, products, categories and shops, and adjust the prompt before the proposal's rows are built on it.

**Choices this spec makes that the grilling did not ask about.** Each is the smallest reading, and the user should say so where one is wrong:

1. The keys: "Scan a receipt" is `prefix f`, since `prefix s` is "Go to Settings"; "Next row to check" is `alt+m`, as Option+N starts an accent on a Mac; "Accept the scan" is Cmd/Ctrl+Enter, and the cell keeps what is typed first.
2. Accepting shows no Undo.
3. The photos of a long receipt go in the order of their file names.
4. The duplicate warning is not asked while the shop is a new name.
5. A row has one mark with all its reasons, not one mark per reason.
6. The split into a `scanning` feature (the reader and its endpoint) and the proposal inside `transactions`.
7. The scanning endpoint is one setting, not one per field.
8. With no ready endpoint "Scan a receipt" stays usable and shows "No scanning endpoint is set" with "Open Settings". It also needs a wallet.
9. A printed text that cannot be an item name gets `_` written as a space; if it still cannot, the item stays empty, the row is marked "no item could be proposed", and Accept saves it with no item.
10. The Discount field of the slip is not shown on a proposal; the foot row of a receipt-wide discount says to type it after accepting.
11. A scan closes the open receipt in every tab; a proposal shows nothing of a receipt another tab opens; on Accept the scanned receipt is the open one.
12. A restore or an exit in another tab drops the scan and removes the "Leave this page?" listener first.
13. "To finish" means what it means today: no category.
14. From a match, what is archived or gone is not taken; the row is filled as far as it can be and marked.
15. The unit price is not a cell and not a column; the read one is kept on the proposed row only, for the mark.
16. `Reading`, `Line` and the functions for printed numbers are in `src/shared/receipt-reading`.
17. The reader takes the effort level, the cap and the extra headers from its first ticket.
18. The header fields of a proposal save nothing until Accept; a shop made by hand in the header is made at once.
19. The desktop app asks nothing when its window closes on a scan.

**Known limits, to say in the pull request:**

- On a first scan at a shop every row is marked, since no line has an earlier match.
- The desktop app asks nothing when its window is closed while a scan runs or a proposal waits; the scan is lost.
- Every install of the web app downloads the HEIC decoder once, in the background, about 0.5 MB packed.
- The key of a profile without a password is readable in its database file, and any script of the page could read it. Settings advises a key with a low spend limit.
- The web app cannot use an endpoint that refuses a browser, and can only say that it did not answer.
- `libheif-js` is under the LGPL-3.0. It ships as a file of its own, unchanged, and Settings names it.
- The desktop app's capability for `https://*:*` is wide by necessity: the user types the address.

The changelog session with the user comes after the last ticket (`AGENTS.md`, "Releases").
