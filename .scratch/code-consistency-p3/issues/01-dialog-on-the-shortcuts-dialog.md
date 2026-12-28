# 01: `Dialog`, on the shortcuts dialog

**What to build:** One shared `Dialog` that the three dialogs of the app will be made from, with the shortcuts dialog as its first user. The shortcuts dialog looks and acts as today, except that the description under its title is no longer muted. See "`Dialog`" in `../spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] **The component** is in `shared/ui`. It takes the title, an optional description, the buttons of the footer, the body as children, what to do when it is asked to close, and optionally where the focus starts and where it goes back. It has no width, size, style or busy option.
- [ ] **Its look** is the one the shortcuts dialog has today: the same backdrop, a popup of 448px at most, 10dvh from the top and 80dvh at most, the title in bold, the body in the scroll area, and a footer that stays at the bottom with a line above it. The description is small and not muted.
- [ ] **Mounted while open.** It is always open while it is mounted, and holds the app's shortcuts for that time. A test shows that a shortcut does not act while it is mounted and acts again once it is gone.
- [ ] **Asked to close.** Escape and a click outside call the caller's function. A caller that ignores the call stays open.
- [ ] **Focus back.** With no place given, the focus goes to what had it when the dialog was mounted, if that is still in the page, and otherwise to the active pane. With a place given, it goes there. A test covers the three cases.
- [ ] **The shortcuts dialog** is made from it and is rendered only while it is open, with no root that stays mounted. Its own code for the backdrop, the popup, the footer and the focus back is gone.
- [ ] **As today in the shortcuts dialog:** it opens from "Keyboard shortcuts" and its key; the focus starts on the list, with no ring, so that the arrows scroll; Escape, a click outside and Close close it; the focus goes back to where it was, or to the pane after the palette opened it; the headings, the order and the spacing of its content are unchanged. Its present tests pass without a change to what they expect.
- [ ] **A story** for `Dialog` shows it with and without a description, with a body long enough to scroll. `pnpm story:shot` pictures of that story and of the shortcuts dialog are read in both themes, and the shortcuts dialog is compared with a picture taken before the change: only the colour of the description differs.
- [ ] The command palette still uses Base UI directly and is unchanged.
- [ ] The tests pass in both `pnpm test` and `pnpm test:fast`.

## Notes

- Searched: Base UI's dialog is imported in four files today: the shortcuts dialog, the delete-profile dialog (ticket 02), the restore dialog (ticket 03) and the command palette (stays).
- The story of the shortcuts dialog opens it by setting the command store. It still does, since the parent reads that store.
- No changelog line: this is a spec's ticket.
