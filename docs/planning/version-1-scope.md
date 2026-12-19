# Version 1 scope and data model: findings

Status: findings from the discussion on 2026-12-19. The scope and the data model are not worked out yet.

## The problem

- The milestones in `docs/milestones/` were outlined roughly. They are an ordered list, not a final plan.
- No milestone plans the database structure. The schema has only `app_meta` and `settings`.
- Nothing says which milestones make up version 1 and which belong to later versions.

## Why this must be settled before milestone 2

- A released table or column can never be renamed or removed, because PowerSync then deletes the data. Milestone 2 releases the first real tables.
- Designing tables one milestone at a time would freeze wallets before we know what transfers, debts, products and receipts need from them.
- The milestone README says later milestones can change based on real use. Daily use starts after milestone 6, when the core tables are already released, so the tables cannot change that freely.
- No feature code exists yet, so nothing has to be redone.

## Agreed

- Version 1 is the smallest app the user can use every day in place of their current tool.
- Version 1 contains these milestones:

  | # | Milestone |
  |---|---|
  | 1 | App shell, offline and database |
  | 2 | Wallets and currencies |
  | 3 | Categories and tags |
  | 4 | Transactions and transfers |
  | 5 | Keyboard multi-add |
  | 6 | Backup and restore |
  | 7 | Products and shops |
  | 9 | People and debts |
  | 11 | Reports |

- Later versions: receipt scanning (8), events (10), budgets, recurring entries and CSV import (12).

## Proposed, not yet agreed

- Scope each feature only as deep as the data model needs: its entities, how they relate, and what is in or out. Screens and interaction details of later versions stay rough.
- Design the data model for the later versions and for sync now, without building them.
- Produce one feature scope document with the version split and one data model document, then rewrite the milestones from those two.
- Work it out as an interview, one feature area at a time, starting with wallets and transactions.

## To resolve when scoping

- Reports (11) include spending by event, but events (10) are in a later version.
- The receipt link on a transaction belongs to receipt scanning (8), which is in a later version. The data model still has to leave room for it.
