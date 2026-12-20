# 3. Categories

**Goal:** a category tree that is ready on the first day and can be changed completely.

## Stories

- I start with a ready list of categories and can change all of it.
- I can add, rename, move, merge, archive and delete categories on the categories page.
- I can give every category an icon, and every top-level category a colour.

## Rules

[Categories](../planning/feature-scope.md#categories), including the starting list.

## Not included

- The four built-in categories. Transfer and Commission arrive in milestone 8, Debt and Correction in milestone 9
- Picking a category on a transaction (milestone 4). Until then "merge" and "delete" have no transactions to move or to check
- More than two levels, a hand-made order and custom icons (later versions)

## Done when

- [x] A new database starts with the starting list, each category with an icon and each top-level one with a colour
- [x] An expense category cannot be moved under an income category or merged with one
- [x] A name is refused when it is already used under the same parent, without regard to upper and lower case
- [x] A category with children cannot become a child
- [x] Archiving a parent archives its children
- [x] Every action on the page works by keyboard

## Tables released

| Table | Columns |
|---|---|
| `categories` | `name`, `kind`, `parent_id`, `icon`, `color`, `archived`, `created_at`, `updated_at` |
