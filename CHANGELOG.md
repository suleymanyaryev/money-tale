# Changelog

What changed for the person using Money Tale, release by release. The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Versions

Versions follow [Semantic Versioning](https://semver.org/), applied to the product:

- **Major**: a finished set of milestones (1.0.0 is version 1 in `docs/milestones/`), or a change that breaks what users rely on, such as old backups that no longer restore or other columns in the CSV file.
- **Minor**: something new or changed that breaks nothing. A database migration alone does not make a release major.
- **Patch**: only fixes.

## Keeping it

- `## [Unreleased]` holds what the next release delivers. Each finished issue or spec adds the changes that the user can notice (`AGENTS.md`, "Releases", says when), in one of the groups Added, Changed, Deprecated, Removed, Fixed and Security. Write what the user notices, not how the code changed. Refactors, tests, tooling and docs get no line.
- How to release is in `docs/releasing.md`.

## [Unreleased]

## [0.7.1] - 2027-01-02

### Fixed

- The products of an item, and the people and tags of a transaction, are in the Turkmen order, as the other lists are. Names that start with Ç, Ä, Ö, Ş, Ü, Ý, Ň or Ž came after Z. The CSV file lists people and tags in that order too.
- The palette opened from a product's row on Items offers "Merge product", "Delete product" and "Move product". It offered "Merge item" there, which merged the whole item.
- Items: what you typed in a product's Name or "Usual unit and size" cell, or in the row of a new product, is saved when you go to another page with a key or with Back, or start a new item with `Ctrl+B`, then `N`. It was lost.
- Items: when that text can't be saved, such as a name that is taken, a message on the page you went to says why. The text was dropped without a word, with a click too.
- Settings: "Reminder days" keeps what you typed when you go to another page with a key or with Back.

## [0.7.0] - 2027-01-02

### Added

- A scan button, joined to "Add" on Transactions, once a scanning endpoint is set up.
- Scan a receipt: a dialog where you drop the photos, straight from a folder window, or pick them with "Choose files". You can add more, and remove one, before you press Scan.

### Changed

- Nothing is scanned until you press Scan in the dialog, with one photo too.

## [0.6.0] - 2027-01-02

### Changed

- "Scan a receipt" is now on `Ctrl+B`, then `M`.

### Fixed

- `Ctrl+B`, then `F` opens Reports from Transactions too. It started a scan there.

## [0.5.0] - 2027-01-02

### Added

- Desktop app: it checks for a new version when it starts. "Install and restart" downloads it, writes the automatic backup, and opens the new version.
- Desktop app: the Version row of Settings says whether the app is up to date, and has "Check for updates".
- Desktop app: each release on GitHub has a `.dmg` for Macs with Apple Silicon, so you can install it without building it. `README.md` says how to get past the warning of macOS on the first open.
- Desktop app: before a new version changes your stored data, it saves a backup of the profile as it was, as `money-tale-before-update-<version>.json` in the profile's backup folder. It keeps the newest 3.
- Desktop app: when that backup can't be saved, the profile stays closed and nothing is changed. You can try again or choose another folder.

### Fixed

- The transactions list reaches the bottom of the window, without an empty strip under it.

## [0.4.0] - 2027-01-01

### Added

- Items: "+ New", or `Ctrl+B`, then `N`, adds an item before you have any transaction for it. Pick a Parent to put it under another item.
- Items: "+ New product", or `Ctrl+B`, then `P`, adds a product to the chosen item.
- When a product's unit doesn't exist yet, "Create unit" under the cell makes it and saves the product.
- Price history: `Ctrl+B`, then `H` on a transaction, an item or a product shows every purchase of that item with its price per kg, litre, piece or pack.
- It shows the last, lowest and highest price, with when and where you paid it, and a chart of the price over time.
- You can narrow it to one product or one shop. An item bought in different units, such as per kg and per pack, has a switch between them.
- The page of a parent item, such as Beverage, shows the purchases of all its items together.
- The details of a transaction with an item link to its price history.
- The grid of the add pane has a Size column after Unit. It shows the size of a quantity, such as `0.5 l` for `x3 bottle (0.5 l)`, and you can type or remove the size there.

### Changed

- Settings has one layout: every group is a card of the same width, with names, values and buttons each in a column of their own.
- The main currency and the rates are one group, "Currencies". Once the main currency is locked it takes one row, and "Locked" says why when you press it.
- The explanation of the rates is behind the info button beside "Currencies".
- "Back up now" is on the "Last backup" row, and "Restore a backup" has a row of its own.
- "Your data" and "App" are one group, "App", which also holds the keyboard shortcuts. The theme is under "Appearance".
- Within a day, the transaction you entered last is now at the top, on Transactions, in a search and its CSV file, and in Reports. Debts still lists the oldest first.

## [0.3.0] - 2026-12-30

### Added

- Reports, on `Ctrl+B`, then `F`: a page that says in a few sentences what you spent, earned and have left in a month, and how that compares with your usual, the average of the six months before.
- On the current month, Reports says about how much you will have spent by its end, with a chart.
- Reports lists the categories by how far they are from their usual. Choosing one shows its last 12 months, its items, its shops and the transactions behind its amount.
- Reports shows how much you have in all wallets, with a chart of the month ends.
- A report can also cover a year, compared with the year before, or all time.
- The filters of the search work in Reports too, for example to see what an event cost in total and by category.
- Scan a receipt: `Ctrl+B`, then `F` on Transactions takes photos of receipts, HEIC too, and fills in the shop, the date, the total and a row for each line. You check them beside the photo, and `Cmd+Enter` (`Ctrl+Enter`) saves it all. Nothing is saved before that.
- A line that the shop printed before gets the item, product, category, unit and size you gave it last time. A row to check says why, and `Option+M` (`Alt+M`) goes to the next one.
- Several photos scan as one receipt each, or together as one long receipt.
- A proposal warns when its rows do not add up to the printed total, or when you already saved a receipt with the same shop, date and total.
- "Scanning endpoint" in Settings connects scanning to an AI model with your own key, in the Anthropic or the OpenAI style. Only the photo and the names of your items, products, categories and shops are sent. The key is in no backup.
- The desktop app can also scan with services that refuse browsers, such as OpenCode Go.

### Changed

- "Forgive the rest" on Debts is now on `Ctrl+B`, then `G`. `F` opens Reports.
- On narrow phones, the words in the navigation are a little smaller, to make room for Reports.
- The date of a rate writes September like every other date in the app, for example "5 Sept 2026" in Chrome.
- When the theme or the main currency in Settings cannot be saved, the message at the bottom says so, like for every other action.
- Save dims while a wallet, a category, an item, a rate or an entry of the Lists page is being saved, and a second press does nothing.
- Forgive shows a missing category under Category.
- A screen reader says why a value was refused as soon as the reason appears.
- "Merge into" on categories, items and the Lists page has a Cancel button, and Escape closes it. It also closes when you choose another row or leave the page.
- While a backup is being restored, the dialog says "Restoring…" and its buttons are dimmed.
- Delete is dimmed on an item, a wallet, a category or an entry of the Lists page that cannot be deleted, and the reason stands under the buttons. Before, Delete was hidden on Lists, and elsewhere it was refused only after you pressed it.
- The palette no longer offers "Move wallet up" or "Move wallet down" when the wallet cannot move.

### Fixed

- When the reminder days, the folded sidebar, the date or the wallet of the Transactions page, or the text of the quick line cannot be saved, a message says so. Before, nothing did.
- When a rate is refused, the form says why.
- Settling a debt can no longer record the repayment twice when the debt changes in another tab during the save.
- After a refused save, the reason above Save goes away as soon as you change something in the form.
- Moving with the arrow keys onto a row whose "Merge into" was left open no longer takes the keyboard out of the list.
- Enter in "Merge into" on a category no longer saves the category, and picking there no longer clears the reason a save was refused.
- When you change many transactions at once, the first Escape goes back to the list when no suggestions show. Before, it did nothing.
- In Chrome, confirming text from an input method, such as Japanese, no longer takes a suggestion or saves the line.
- "New wallet" in the palette works from every page. Before, it did nothing outside Wallets.
- "Clear entered", "Date back" and "Date forward" in the palette open Transactions first. Before, they changed the add pane where you could not see it.
- An item can no longer be renamed to a name with `_`, which was already refused when adding one.
- `Cmd+Enter` in a cell of a typed row no longer drops what you typed.

## [0.2.1] - 2026-12-28

### Added

- `Ctrl+B`, then `Shift+Q` exits the profile from every page, also while typing. Before, this key opened the transactions to finish, which stay on `Ctrl+B`, then `Q`.
- On the profile choice, `Ctrl+B` and then `N`, `E` or `X` makes a new profile, renames the focused one or deletes it.

### Changed

- A new profile asks for a password unless you tick "No password".
- On the profile choice, Tab goes from profile to profile, and a click on an empty spot no longer stops the arrow keys and Enter.
- Escape in the new profile form goes back to the profile choice.

### Fixed

- Undoing a category merge no longer moves back a transaction that was given another category after the merge.
- The Events tab says "Choose an event" and the quick line says "needs an event name", where both said "a event".
- When archiving a wallet cannot be undone, the message says why.

## [0.2.0] - 2026-12-28

### Added

- The first numbered release. Money Tale works offline, in the browser or as a desktop app for macOS, and has:
  - wallets in several currencies with your own rates, and a category tree that is ready on the first day
  - single lines and long receipts typed by keyboard, with people, events, tags, shops, quantities and products
  - transfers with fees, refunds, debts, and a balance check that corrects a wallet
  - search, filters and changing many transactions at once
  - backup and restore, CSV export, and profiles that can have a password
