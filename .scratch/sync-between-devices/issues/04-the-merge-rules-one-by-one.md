# 04: The merge rules, one by one

Type: grilling
Status: open
Blocked by: 01

When two devices changed the same thing, fixed rules decide what stays, with no question to you. GitHub issue #38 proposed them as defaults; none was confirmed.

## Question

What is the result of each conflict, the same on every device?

## For agents

To settle, with the prototype's findings in hand:

- Each row of the conflict table in GitHub issue #38: the same row edited on both, edited and deleted, tags or people added on both, a category, wallet or shop deleted but in use elsewhere, a receipt left with no lines, a transfer edited on both.
- Whole row against single fields (ADR 0003 assumed per column).
- Clocks that are wrong, on one device or both.
- The same name made on two devices (a category, a tag, a shop): duplicates fixed with "Merge into", or joined by the sync.
- A restore on one device: the other devices join again, as #38 says, or the restore travels as changes.
- Two devices on different database versions.
- Archived rows, and a transaction dated after today.
- Whether overwritten edits are listed anywhere.
