# 01: `FieldError`, and `error` on `Select` and `Combobox`

**What to build:** A refusal under any field is one small red text that a screen reader says at once, and a select or a combobox can show one like a text field. See "`FieldError`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] **`FieldError`** is in `shared/ui`: a paragraph with `role="alert"`, small and red, that takes an `id`. It has no size option and no role option. It has a story.
- [x] **`TextField` and `DateField`** show their `error` through it. `DateField` draws its reason with `TextField` in both its forms, so one change serves both. Today that paragraph has no role. A wrong profile password and a wrong backup password, which use `TextField`, are therefore said at once with no change to those forms.
- [x] **`Select` and `Combobox`** take `error`. With it, the reason stands under the field, the field has `aria-invalid` and the red border, and `aria-describedby` names the reason. This holds in the desktop form and in the phone form of each. Without it they look as today.
- [x] **Stories.** `TextField`, `DateField`, `Select` and `Combobox` each have a refused state. `pnpm story:shot` pictures of the four were read in the light and the dark theme, and the reason, the border and the spacing look alike in all four.
- [x] **The hand-written paragraphs that are no form message** use `FieldError`: the product cell and the product target of the items page, the first start question, and the delete-profile dialog. The first start's line becomes small; the three others were small already. Each keeps its text and its place.
- [x] **What stays**, untouched by this ticket: every `role="status"` paragraph, the reason of "Create product" in the add pane, the refused-change box and the data-not-opened page. The form messages above Save are tickets 02 to 04, and the main currency's line in Settings is ticket 06.
- [x] The tests pass in both `pnpm test` and `pnpm test:fast`, and `pnpm test:stories` passes.

## Notes

- No form passes `error` to a `Select` or a `Combobox` yet. Forgive does in ticket 04.
- No changelog line here: the spec's changelog session comes after the last ticket.

## Answer

`FieldError` is in `src/shared/ui/field-error.tsx`. It also takes a `className`, only for where it stands. The two selects and the combobox share `use-refusal.tsx`. The `Refused` pictures of the four fields were read in both themes, wide and at phone width.
