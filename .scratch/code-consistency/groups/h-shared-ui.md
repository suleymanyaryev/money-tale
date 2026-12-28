# shared: ui and interaction
Files read: 49 (all non-test, non-story files; two of them, `ui/test-pick.ts` and `ui/test-phone.ts`, are test helpers). Paths are under `src/`; `S/` = `shared/`, `F/` = `features/`. Counts leave out tests and stories.

## 14 Shared primitives

### Props
**How it is done:** Controls take `value: string` and `onChange: (value: string) => void`: Select, Combobox (`S/ui/options.ts:16-28`), DateField (`S/ui/desktop-date-field.tsx:13`), DateButton (`S/ui/date-button.tsx:12`). `{...props}` comes after `className`. `label` is required on every field.
**Variants:**
- `onChange` with the DOM event: TextField only (`S/ui/text-field.tsx:4`), so it works with `register`; the others need `Controller`.
- Refused value: TextField and DateField take `error` and draw the text. Select and Combobox take only `aria-invalid` (`options.ts:25`); the caller draws the text. 1 of 12 uses passes it (`F/debts/components/forgive-form.tsx:66`), with the reason at the foot of the form (`:45`).
- `hideLabel`: TextField, DateField, Select. Not Combobox.
- `id`: TextField, DateField, DateButton, Select. Not in ComboboxProps.
- `className`: Button, TextField, MessageBox, Pane, ScrollArea (plus `contentClassName`), SuggestionPopover (required). Not Select, Combobox, DateField, DateButton.
- Button has one variant, `primary`. Others come from `className`: danger (`F/profiles/components/delete-profile-dialog.tsx:91`), link look (`F/profiles/components/profile-choice.tsx:63`), narrow `px-2` (`F/items/components/product-row.tsx:92,101,112`), height (`F/profiles/components/rename-profile.tsx:58`).
- Desktop height: fields `lg:min-h-9` (`text-field.tsx:36`), Button `lg:min-h-8` (`button.tsx:13`), DateButton `min-h-8` (`date-button.tsx:38`).
**Against the docs:** silent, except `Controller` for Select, Combobox and DateField, which matches.

### Desktop and phone forms
**How it is done:** a wrapper picks by `useDesktop()`, with the desktop form in its own file: `select.tsx`, `combobox.tsx`, `date-field.tsx`.
**Variants:** DateButton keeps both in one file (`date-button.tsx:16,20`). Props types live in three kinds of place: `options.ts` (Select), the desktop file (`desktop-combobox.tsx:11`, `desktop-date-field.tsx:8`), the wrapper (`date-button.tsx:8`).

### Raw elements where a primitive exists
ESLint bans only raw `<select>`, `type="date"` and `overflow-auto|scroll` (`eslint.config.js:87-101`). Nothing covers `<button>`, `<input>`, `<textarea>` or `Dialog`.

- **Text inputs:** 19 TextField uses in features against 11 raw text inputs.
  - 7 copy the field look, `rounded-ui border border-field bg-surface px-3 … lg:min-h-9`: `F/transactions/components/limit-input.tsx:43`, `search-line.tsx:180`, `F/wallets/components/count-form.tsx:94`, `F/backup/components/reminder-days.tsx:37`, `F/categories/components/icon-picker.tsx:30`, `F/items/components/product-target.tsx:44` (`lg:min-h-8`), `F/transactions/components/create-product.tsx:100` (`px-2 py-0.5`).
  - 4 have a look of their own: `F/transactions/components/cell-editor.tsx:173`, `slip-field.tsx:98`, `chip-field.tsx:35` (the box around it copies the look, `:30`), `F/items/components/product-cell.tsx:33`.
- **Textarea:** 1, `F/transactions/components/quick-line.tsx:375` (no primitive).
- **Buttons:** 87 `<Button>` in 55 files (all of `src`) against 20 raw.
  - 8 list rows: `F/debts/components/person-row.tsx:18`, `F/lists/components/entry-list.tsx:41`, `F/wallets/components/wallet-row.tsx:33`, `F/items/components/item-list.tsx:44`, `F/categories/components/category-list-item.tsx:27`, `F/profiles/components/profile-row.tsx:51`, `F/transactions/components/list-row.tsx:51`, `receipt-row.tsx:60`.
  - 8 others in `F/transactions/components`: `search-line.tsx:187`, `quick-line.tsx:445`, `filter-chip.tsx:12`, `last-price-hint.tsx:36`, `closed-receipt-button.tsx:19`, `list-header.tsx:81`, `top-row.tsx:56,71` (icon buttons with Button's border and background, `:27`).
  - 4 in app: `app/sidebar.tsx:66,81,92`, `app/phone-nav.tsx:24`.
- **Checkbox and radio:** no primitive; 10 raw inputs, two colour classes. `accent-(--color-action)`: `F/settings/pages/settings-page.tsx:53`, `F/currencies/components/currency-options.tsx:21`, `reminder-days.tsx:45`. `size-4 accent-accent`: `F/transactions/components/selectable-row.tsx:45`, `advanced-search.tsx:115`, `F/profiles/components/protect-fields.tsx:16`. No colour: `F/categories/components/category-form.tsx:156`. Hidden input in a styled label: `category-tabs.tsx:19`, `color-picker.tsx:28`, `icon-picker.tsx:46`.
- **Tabs:** no primitive. Radio group (`category-tabs.tsx:10`) against router links with hand-written arrows (`F/lists/components/list-tabs.tsx:32`); near-identical container classes.
- **MessageBox:** 3 uses. `F/theme/components/theme-error.tsx:12` copies its classes instead.
- **Settings groups:** SettingGroup ×4. Theme and Main currency use `<fieldset><legend className="mb-2 font-semibold">` (`settings-page.tsx:42`, `F/currencies/components/main-currency-settings.tsx:30`).
- **Kbd:** 23 uses; one raw `<kbd>` (`last-price-hint.tsx:44`).

### Near-duplicate helpers
- **Key marks:** Kbd (`S/ui/kbd.tsx`), KeyPill (`S/commands/key-pill.tsx`, 49 uses), KeyBadge (`app/key-badge.tsx`). A button normally has only KeyPill. Kbd only: `top-row.tsx:86`. Both: `F/transactions/components/slip.tsx:94`, `S/undo/undo-message.tsx:51-52`. KeyPill's `command` is a literal id in 38 feature uses, `key.id` of a constant in 10.
- **Key line of a popup:** `PopupKeys` (`S/ui/popup-keys.tsx`) and `SuggestionPopover`'s `keys` (`suggestion-popover.tsx:63`) have the same classes and nearly the same text. 5 of 7 popover uses pass their own `keys`; `name-filter.tsx:75` and `many-name.tsx:58` pass exactly the PopupKeys text.
- **Filtering a list by text:** `allMatching` with `rank` (`suggestions.ts:29`); the combobox's own `includes`, untrimmed and unranked (`desktop-combobox.tsx:46`); the palette by every word (`command-palette.tsx:43-46`).
- **Moving through a list:** `moveHighlight`, wraps (`suggestions.ts:51`); the palette's own modulo (`command-palette.tsx:59,61`); `arrowRow`, stops at the ends (`S/panes/list-panes.ts:36`).

## 15 Suggestion fields: keys
**How it is done:** all 7 `SuggestionPopover` uses go through `suggestionKey`.
**Variants of the handler around it:**
- `useSuggestionField` (shared): `create-product.tsx:31`, `product-target.tsx:24`
- `useNameField` (`F/transactions/hooks/use-name-field.ts:17`): `name-filter.tsx`, `many-name.tsx`
- by hand: `search-line.tsx:108`, `quick-line.tsx:321`, `cell-editor.tsx:133`

`isComposing` is checked in `use-name-field.ts:44`, `search-line.tsx:128` and the palette (`command-palette.tsx:55`); not in `use-suggestion-field.ts:35`, `quick-line.tsx` or `cell-editor.tsx`.
**Against the docs:** silent.

## 7 Dialogs and popups
**Dialogs:** no shared primitive. 4 files use Base UI `Dialog` directly: `S/commands/command-palette.tsx:14`, `app/shortcuts-dialog.tsx:34`, `F/backup/components/restore-dialog.tsx:51`, `delete-profile-dialog.tsx:46`. The backdrop string `fixed inset-0 z-40 bg-black/50` is in all 4. Three repeat `fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-… flex-col overflow-hidden rounded-xl border border-field bg-page`, with a ScrollArea and a `text-lg font-bold` title.

| | Open state | Focus on close | Shortcuts held | Buttons |
|---|---|---|---|---|
| palette | command store | default | checks `paletteOpen` | none |
| shortcuts | command store | own `giveBack` | `useHoldShortcuts` | sticky footer |
| restore | mounted while open | default | `useHoldShortcuts` | sticky footer |
| delete profile | mounted while open | `finalFocus` prop | not held | in the form |

**Popups of a control:** Select, Combobox, DateField, DateButton all use `usePopup` with `finalFocus={false}`. SuggestionPopover is a plain positioned `div`. ProfileMenu uses Base UI `Menu` without `usePopup`, with `popupClass` and `optionClass` (`F/profiles/components/profile-menu.tsx:4`).
**Against the docs:** silent on dialogs.

## 3 Stores
**How it is done:** `create<…>(() => ({…}))` holding only state; functions outside call `setState`: `S/undo/undo-store.ts:14`, `S/panes/pane-moves.ts:22`. Read by selector.
**Variants:**
- `S/commands/commands.ts:45` holds two setters (`setPaletteOpen`, `setShortcutsOpen`); its fields `armed` and `held` are set from outside with `setState` (`:111,126`).
- State type: a named interface (`commands.ts:32`) against inline (the other 2).
- Names: `use…Store` in all 3 here; none of the 25 feature stores has the suffix.
- Store and functions share a file in all 3; in features a store file holds only the store.
**Against the docs:** the store rules are written for features; silent for `shared`.

## 2 Writes and failures
**How it is done:** `attempt(failure, work)` around the write, then `showMessage(text, () => undo(…))`. `undo` words a refusal as "Not undone. …"; `runAction` catches the rest (`undo-store.ts:31`).
**Variants:** an Undo without `undo()`, so an `IntegrityError` there would show as "Could not undo.": `F/wallets/utils/wallet-actions.ts:39`. A message without a full stop: `wallet-actions.ts:31`.

## 1 Forms
`checkResolver` matches the docs. Its check takes `{ ok, draft } | { ok, errors }`. `usePasswordForm` (2 uses: `F/profiles/components/password-form.tsx:12`, `F/backup/components/backup-password.tsx:11`) has no resolver and reports by `setError`.

## 10 User-facing text
Inline everywhere; no messages file. A failed write is worded "Could not delete the wallet." in the shared message (`attempt`), and "The wallet could not be saved. Try again." in forms (`F/wallets/components/wallet-form.tsx:68` and 6 more form files).

## 11 Styling
**How it is done:** `cn` where classes are conditional or passed in; plain strings otherwise.
**Repeated strings:**
- Popup shell `rounded-xl border border-edge bg-surface text-sm text-ink shadow-lg`: `popup-parts.tsx:5`, `calendar-popover.tsx:55`, `suggestion-popover.tsx:38`; similar in `F/transactions/components/example-lines.tsx:15`.
- Group heading `px-3 pt-1 text-[11px] font-semibold tracking-wide text-muted uppercase`: `desktop-select.tsx:92`, `suggestion-group.tsx:19`.
- Highlighted row: `bg-tint` + `shadow-[inset_3px_0_var(--color-action)]` in `popup-parts.tsx:12`, `command-palette.tsx:109` and 6 feature list rows; `bg-accent/15` + the same shadow in `suggestion-row.tsx:29`.
- Phone Back button (`data-phone-back`, `mb-4 lg:hidden`, ArrowLeft): 5 copies, in `F/debts/components/chosen-person.tsx:24`, `F/lists/components/chosen-entry.tsx:23`, `F/wallets/pages/wallets-page.tsx:114`, `F/items/pages/items-page.tsx:91`, `F/categories/pages/categories-page.tsx:100`. `list-panes.ts:23` depends on the attribute.
- Error paragraph, no primitive: `role="alert" text-danger` ×9; `role="alert" text-sm` ×3 (`product-target.tsx:48`, `product-cell.tsx:60`, `delete-profile-dialog.tsx:79`); `role="alert" text-xs font-semibold` ×1 (`create-product.tsx:104`); `role="status" text-xs font-semibold` ×4 (`search-line.tsx:208`, `slip.tsx:82`, `entered-grid.tsx:238`, `form-row.tsx:17`). TextField's has no role (`text-field.tsx:44`).

## 5 Panes
All 5 pages with a list and a form use `focusChosenRow` or a wrapper of it for pane 1, and `enterRow`/`arrowRow`. Pane 2 starts with `focusFirstControl` on 4; Debts focuses its `h2` (`F/debts/pages/debts-page.tsx:55`).

## 4 Commands
Constant list (`S/panes/pane-commands.ts:4`) or `useMemo` (`S/undo/undo-message.tsx:30`), given to `useCommands`; ids in kebab-case. A command that cannot run: `usable: false` (`undo-message.tsx:37`), or an empty list plus `onlyListed` (`S/commands/use-button-command.ts:15`).

## 9 Naming and files
**How it is done:** named exports only; kebab-case files; all 30 exported components and 8 of 9 hooks are `function` declarations.
**Variants:**
- Arrow hook: `use-desktop.ts:12`.
- Exported helpers mix `function` and arrow in one file: `commands.ts:55-103`, `suggestions.ts:20,29,34`, `undo-store.ts:21-31`.
- Inner handlers: `const` arrow (`command-palette.tsx:49,54`) against `function` (`use-suggestion-field.ts:35`, `scroll-area.tsx:29`).
- Two components in a file: `date-button.tsx`, `command-palette.tsx`. Arrows that return JSX: `desktop-select.tsx:11`, `native-select.tsx:5`.
- Props: `interface XProps` as the main way; inline for one or two props (`setting-group.tsx:3`, `setting-row.tsx:3`, `kbd.tsx:4`, `logo.tsx:1`, `option-content.tsx:5`, `panes.tsx:4`, `command-palette.tsx:32`). `type` is used only for unions, functions and derived types.
- Imports between shared topics use `@/shared/…` (29); one is relative (`S/undo/undo-actions.ts:1`).

Files skipped: none.
