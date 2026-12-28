# profiles, backup, theme, pwa, settings
Files read: 68 of 68 (paths below are relative to `src/features` unless they start with `app/`, `shared/` or `main.tsx`)

## 1 Forms
**How it is done:** 6 places take typed input, in 4 ways. No form uses `Controller`, `values` or `resetOptions`. Field errors always go through `TextField`'s `error` prop (4 of 4 RHF forms), and `onChange` on the `<form>` clears them.
- `useForm` + `checkResolver`, `defaultValues`, `reValidateMode: 'onSubmit'`, focus by `useEffect(() => setFocus('name', { shouldSelect: true }))`: profiles/components/new-profile.tsx:25-33, rename-profile.tsx:23-29.
- `usePasswordForm` from `@/shared/form` (`setError` after a refused submit): profiles/components/password-form.tsx:12, backup/components/backup-password.tsx:11.

**Variants:**
- A `<form>` with a submit button on plain `useState`, no RHF: profiles/components/delete-profile-dialog.tsx:23-42. Its Delete is disabled until the text matches, so there is no field error.
- No form, saved on blur, Enter or click: backup/components/reminder-days.tsx:17-22,49. Invalid text is dropped silently.
- Submit disabled while submitting: new-profile.tsx:54, password-form.tsx:44, delete-profile-dialog.tsx:90. Not disabled: backup/components/restore-dialog.tsx:75 ("Open" for the same kind of password try).
- First focus: `setFocus` in an effect (2 above); `autoFocus`, with a comment against using an effect (password-form.tsx:34-35); the dialog's `initialFocus` (restore-dialog.tsx:56).
- Leaving: Cancel button (new-profile.tsx:52); Escape only, by a named handler (rename-profile.tsx:36) or an inline one (password-form.tsx:22).

**Against the docs:** `RenameProfile` edits a stored name with `defaultValues`, not `values` + `keepDirtyValues` (the name is in localStorage, not a database row). The docs name only "a form with a Save button", so they are unclear on the delete form.

## 2 Writes and their failures
**How it is done:** There is no single way. No file in the group imports `IntegrityError`, `NameTakenError` or `undo`.

| Way | Where |
|---|---|
| `attempt('Could not …', work)`, shared message at the bottom | 4, all backup: utils/back-up-now.ts:10, choose-backup.ts:28, choose-backup-folder.ts:6, answer-restore.ts:49 |
| Hand-written try/catch, `console.error`, a flag in an own Zustand store, an own message component | theme/utils/save-theme.ts:20-31 with theme/components/theme-error.tsx |
| `.catch(report)` sets an own store and rethrows, logged at the end of the queue; own message component | backup/utils/write-automatic-backup.ts:30,42-58 with backup/components/automatic-backup-failure.tsx |
| try/catch, `console.error`, returns `false`; the caller shows an inline `role="alert"` | profiles/utils/delete-profile.ts:12-21 with delete-profile-dialog.tsx:78-83. `saveTheme` also returns `false`, for its hook (use-theme.ts:38-41) |
| `.then(ok, error)` into hook state, full-page `DataNotOpened` | profiles/hooks/use-profile-list.ts:15-21, pages/profiles-page.tsx:13 |
| `console.error` only, nothing shown | backup/hooks/use-backup-folder-text.ts:26, backup/utils/write-automatic-backup.ts:66-69 |
| Swallowed, with a comment | theme/utils/apply-theme.ts:20, pwa/utils/update.ts:55 |
| Not caught in the group: `void write()` or a bare promise | backup/components/reminder-days.tsx:19,49 (`saveReminderDays`), pwa/utils/storage.ts:3 (called with `void` at settings-page.tsx:118 and pwa/commands.ts:22), profiles/utils/open-profile.ts:35,43, backup/utils/answer-restore.ts:30, backup/utils/offer-backup.ts:6 |

- Three settings are written from Settings in this group, with three outcomes on failure: folder → shared message; theme → own message at the top; reminder days (2 calls) → nothing. For comparison, `MainCurrencySettings` (currencies, outside the group) shows an inline `role="alert"`.
- The same Boolean means two things: `false` = failed (`deleteProfile`, `saveTheme`), `false` = wrong password (`openWithPassword`, `answerPassword`).
- Where the function lives: `utils` in all cases but one. `ReminderDays` calls the `@/db` write from the component.

**Against the docs:** `shared/undo` is described as showing an `IntegrityError` in the shared message. The docs do not say that every failure must use it: silent.

## 3 Stores
**How it is done:** 5 stores: backup 2, pwa 2, theme 1; profiles and settings 0. All 5 are `create<…>(() => initial)`, hold state only, have no actions, and are named `use<FileTopic>` with no `Store` suffix. They are changed by `useX.setState` in utils. Examples: theme/stores/theme-error.ts:4, pwa/stores/storage.ts:4, backup/stores/restore.ts:6.

**Variants:**
- State type: inline in 4; a named `PwaState` interface in 1 (pwa/stores/pwa.ts:3).
- Read by selector: 6 of 7 reads of these stores. Whole store: backup/components/automatic-backup-failure.tsx:10.
- `setState` called from a component: automatic-backup-failure.tsx:19, theme/components/theme-error.tsx:15.
- Dismissing a message: `closed` beside the data (automatic-failure.ts), `failed: false` (theme-error.tsx:15), local `useState` (pwa/components/update-prompt.tsx:10).
- Public face: pwa exports its raw stores (pwa/index.ts:3-4); theme exports a hook (`useThemeChoice`); backup exports no store.
- State outside any store, as a module-level `let`: save-theme.ts:7-8, pwa/utils/update.ts:3, write-automatic-backup.ts:19, profiles/utils/exit-profile.ts:17.
- Profiles keeps its list in localStorage, read with `useSyncExternalStore` (hooks/use-profile-list.ts:10, use-profile-name.ts:6).

**Against the docs:** the two `setState` calls in components depart from "the functions that change it live in `utils`".

## 4 Commands
**How it is done:** `commands.ts` exports `use<Feature>Commands()`, which builds a `useMemo<Command[]>` and calls `useCommands`; the app shell mounts it: backup/commands.ts:9, pwa/commands.ts:8. Ids are kebab-case verbs, titles are sentence case, and actions are in `utils`.

**Variants:**
- Registered inside a component, untyped, with `useMemo` nested in `useCommands`: `update`, pwa/components/update-prompt.tsx:12-20.
- Registered by the app shell although the feature owns the action: `theme-light/dark/system` and `exit-profile`, app/app-shell.tsx:68-71. Theme and profiles have no `commands.ts`.
- Not available: `usable: false` (backup/commands.ts:21, pwa/commands.ts:21) against an empty array (update-prompt.tsx:15; pwa/commands.ts:12 for the desktop app).

**Against the docs:** `commands.ts` "registers the feature's keyboard commands, when it has any". `update`, the theme commands and `exit-profile` are registered elsewhere (none has a shortcut).

## 5 Page structure and Settings groups
**How it is done:** `SettingsPage` uses `Panes`/`Pane` (settings/pages/settings-page.tsx:31-33). `ProfilesPage` stands before the app and uses `ProfileScreen` instead. A feature's group is a `<Feature>Settings` component that takes no props, reads its own data and wraps itself in `SettingGroup`: backup/components/backup-settings.tsx:15, profiles/components/profile-settings.tsx:10.

**Variants (who builds the group):**
- Theme: the settings page builds the markup itself from `useThemeChoice` and holds the labels: settings-page.tsx:20,42-61.
- PWA: the settings page builds "Your data" and "App" from pwa's raw stores: settings-page.tsx:25-26,65-88,108-123.
- "Keyboard shortcuts" is a bare `SettingRow` with no group: settings-page.tsx:90.

**Variants (group markup):**
- `<section><h2>` by `SettingGroup`: 4 groups (Backup, Your data, App, Profile).
- `<fieldset><legend className="mb-2 font-semibold">`: Theme (settings-page.tsx:42); also Main currency, outside the group.
- Rows inside: `SettingRow`, but a hand-made row in profile-settings.tsx:11.

**Row focus:** `document.querySelector('#…')` in profiles/components/profile-choice.tsx:21 and profile-row.tsx:58,91. The list keys use the shared `arrowRow` (profile-choice.tsx:53).

**Against the docs:** settings "mounts sections from other features"; Theme and the pwa rows are not such sections.

## 6 Reading data
**How it is done:** `useLiveQuery`, 7 calls: in the component that shows it (4), in a hook (3). While loading, render nothing.

**Variants:**
- `?.[0]?.value` in one line (settings-page.tsx:24) against `rows` kept and tested first (reminder-days.tsx:7-14, backup-time.tsx:7-8, use-theme.ts:9-13).
- Loading: `return null` (reminder-days.tsx:11, due-backup-reminder.tsx:11, profiles-page.tsx:16); an empty value in a visible row (backup-time.tsx:10, settings-page.tsx:67); the text "Checking…" (settings-page.tsx:110).

**Against the docs:** silent.

## 7 Dialogs and messages
**How it is done:** 2 dialogs, both Base UI `Dialog.Root open`, mounted only while needed (each has a "Mount it while…" comment), with the same copied shell: `fixed inset-0 z-40 bg-black/50` and `fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-… flex-col overflow-hidden rounded-xl border border-field bg-page` (delete-profile-dialog.tsx:48-51, restore-dialog.tsx:53-57).

**Variants:**
- Open state: `useState` in the parent (profile-choice.tsx:35) against a store (backup/stores/restore.ts).
- Busy: "Deleting…", disabled and not closable (delete) against no visible sign, with Cancel ignored (answer-restore.ts:25).
- Shortcuts: `useHoldShortcuts` in restore only (delete opens before the app shell exists).
- Destructive button: a class override on `Button` (delete-profile-dialog.tsx:91); Restore, which also replaces data, is `primary`.
- Message boxes: `MessageBox role="status"` in the bottom stack (update-prompt.tsx:26, automatic-backup-failure.tsx:15) against an own `div role="alert"` fixed at the top that repeats `rounded-xl border border-field bg-surface p-3 shadow-lg` (theme-error.tsx:10-12).

**Against the docs:** silent.

## 8 Logic functions
**How it is done:** checks return a union on `ok`.

**Variants:**
- `{ ok, draft } | { ok, errors: { field: 'sentence' } }`, types inferred with `as const`: profiles/logic/new-profile-form.ts:9-38.
- `{ ok, summary, backup } | { ok, refusal: 'key' }`, named types, with the texts in the component: backup/logic/restore-check.ts:13-26, restore-dialog.tsx:13.
- `Refusal | undefined` for inner checks: restore-check.ts:86,104,122.
- Booleans `is…` (backup-due.ts, theme.ts:4), but `confirmsDelete` (delete-confirmation.ts:2).
- Return types written out: 7 of 9 functions in profile-list.ts and the checks in restore-check.ts. Inferred: new-profile-form.ts, backup-due.ts, profile-folder.ts.

**Against the docs:** matches ("a draft or a reason").

## 9 Naming and file conventions
**How it is done:** named exports only; components and hooks are function declarations; one-expression helpers are often arrow constants. Props are `interface <Component>Props` in 11 places.

**Variants:**
- Inline props: profile-screen.tsx:5, backup-time.tsx:6, restore-backup.tsx:5, settings-page.tsx:108. `type SummaryProps`: restore-dialog.tsx:99.
- Second component in the file: `Summary` (restore-dialog.tsx:103), `PersistedStatus` (settings-page.tsx:108); 24 of 26 `.tsx` files hold one.
- One-expression functions as declarations: `markOpened`, `listToStart`, `profileStillOpen` (profile-list.ts:27,51,78), `ownFolder` (backup/logic/profile-folder.ts:16).
- File against export: one file per action (rename-profile.ts, choose-backup-folder.ts) against topic files (open-profile.ts, update.ts, answer-restore.ts).
- The same name in two layers: `renameProfile` in logic and utils, imported `as renameInList` (rename-profile.ts:1); backup has `profile-folder.ts` in both.

**Against the docs:** silent on these.

## 10 User-facing text
**How it is done:** inline in JSX, or in the `attempt` call.

**Variants:**
- Constant maps: `refusals` (restore-dialog.tsx:13), `themeNames` (settings-page.tsx:20).
- Failure wording: "Could not back up." (4 `attempt` calls); "The theme could not be saved, so it was changed back."; "The automatic backup failed. Could not write to …"; "“X” was not fully deleted."
- Wrong password: "Wrong password. Nothing was opened." (password-form.tsx:14) against "Wrong password" (backup-password.tsx:11).

## 11 Styling
**How it is done:** Tailwind strings inline; `cn` only for a condition or a merge (4 uses in 2 files).

**Variants:**
- Checkbox and radio: `size-4 accent-accent` (protect-fields.tsx:16) against `accent-(--color-action)` (reminder-days.tsx:45, settings-page.tsx:53). Both are the same colour.
- Checkbox label: `flex min-h-11 items-center gap-2 lg:min-h-8` (protect-fields.tsx:15) against `lg:min-h-9` (reminder-days.tsx:41).
- A raw text `<input>` that copies `TextField`'s classes: reminder-days.tsx:28-38. Its error state does not exist.

## 12 Dates, ids
**How it is done:** ids by `crypto.randomUUID()` (2 of 2, profiles). Dates are shown with `dateTimeText`/`dayText`; the file date uses `calendarDate(now)`.

**Variants:**
- Today: `useToday()` in a component (due-backup-reminder.tsx:9) against `new Date()` in utils (back-up-now.ts:26, offer-backup.ts:7).
- Age of a backup: 24 hours elapsed (`isOfferDue`, backup-due.ts:5) against calendar days (`daysSince`, :27).
- Counts: `toLocaleString('en-US')` by hand (restore-dialog.tsx:116, backup-reminder.tsx:10); no shared helper.

## 15 Anything else: messages between tabs
**How it is done:** a module-level `BroadcastChannel` with a listener that compares the profile id: exit-profile.ts:8, answer-restore.ts:17.
**Variants:** the channel name `'money-tale-restore'` is written twice, in two features (answer-restore.ts:17, delete-profile.ts:40, which opens and closes it per call). The profile list uses the `storage` event (stored-list.ts:22). Theme follows the live query.

Files skipped: none.
