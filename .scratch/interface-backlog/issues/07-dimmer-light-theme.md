# 07: The light theme is dimmer

**Type:** prototype, then grilling

**Status:** needs-triage

**Blocked by:** None

**The note (2026-12-25):** Light mode is too bright and not usable. It needs a dimmer look.

**What the code does today**

- `docs/branding/tokens.css`, `:root`: page `#FFFBF2`, cards `#FFFFFF`, sunk and tint `#FFF3DC`, lines `#EBDDC6`.
- The dark values are written twice, for `[data-theme="dark"]` and for the system setting.
- The story tests check contrast in both themes, so darker backgrounds may fail text and status colours that pass today.

**Decided so far**

- The light theme is retuned; no third theme.
- First a throwaway page with two or three dimmer variants (a darker cream page, off-white cards in place of pure white), and the user picks one.

**Open for grilling**

- How dim, and whether sunk areas are darker or lighter than the page.
- Which status and category colours have to move to keep their contrast.
- The theme colour of the installed app and the icons, if they follow the page colour.
