# 03: Items and suggestions

**What to build:** I can say what a transaction bought by typing an item, and I pick names from suggestions instead of spelling them. While I type an item, a category or a wallet, suggestions show in place above the quick line. Up and Down choose, Tab or Enter takes. Enter on a suggestion equal to what I typed takes it and enters the line in one press. An unknown item offers "Create …", which Enter never takes unless I moved onto it and Tab takes directly. Picking an item fills the category I used with it last time.

Spec: `../spec.md` (The quick-line reader; Screen: the add pane; Tables; Database functions: Transactions, Items). Rules: "Items, products and quantity" and "Suggestions" in `docs/planning/feature-scope.md`.

**Blocked by:** 02 (The whole quick line and "Reads as")

**Status:** ready-for-agent

- [ ] The `items` table exists exactly as in the milestone: `name`, `parent_id`, `created_at`, `updated_at`
- [ ] Bare text up to the next marker or number is the item; a known item is read, an unknown one is an unreadable piece offering "Create …"
- [ ] Adding an item trims the name, refuses an empty one and one used already in any letter case
- [ ] Suggestions show for the name being typed at the end of the line: items, active categories (parents included) and active wallets; archived ones never show
- [ ] Up and Down choose; Tab takes the chosen one, or "Create …" when it is the only choice; Enter takes the chosen one, and enters the line when it equals the typed text
- [ ] Enter never takes "Create …" unless it was chosen with the arrows; a category is never created from the line
- [ ] The category is filled from the newest transaction with that item and a category, and "Reads as" says "last with <item>"
- [ ] Adding a transaction refuses a missing item
- [ ] Pure tests cover the item piece and the suggestions; tests on real SQLite cover item names and the last category; a page test covers equal-text Enter, "Create …" with Enter and with Tab
