# 04: Kept on the device

**What to build:** I never lose what I set or typed. Text left in the quick line, the add pane's date and its wallet are all still there after the app is closed and opened. When I catch up on earlier days, the date stays where I set it and never jumps back to today. I can step the date a day back or forward from anywhere on the page.

Spec: `../spec.md` (Device settings; Screen: the add pane; Keyboard).

**Blocked by:** 01 (Enter a line and see it land)

**Status:** ready-for-agent

- [ ] Three device settings in the existing `settings` table: the unsent quick-line text, the add pane's date, and its wallet
- [ ] The quick-line text is saved on every change and cleared when a line is entered or the text is cleared
- [ ] The app opens on the remembered date and wallet with the remembered text in the quick line; with no remembered date it opens on today
- [ ] A remembered wallet that was archived or deleted falls back to the first active wallet
- [ ] The date never changes by itself, also across midnight
- [ ] Alt+`[` and Alt+`]` step the date a day back or forward from anywhere on the page, including the quick line; the keys are shown beside the date and in the palette
- [ ] Tests on real SQLite cover the three settings; a page test covers opening with remembered values and the date not jumping to today
