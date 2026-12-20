# 01: Choose the main currency at first start

**What to build:** When I open the app and it has no **Main currency** yet, it asks for one before anything else: a page of its own, without the sidebar, with the seven currencies as a list, TMT already chosen, and one button, "Continue with TMT". After that the app opens and never asks again. Settings shows the main currency above Theme and lets me change it.

Spec: `../spec.md` (Screens, Currencies and money, Tables, Database functions, Where the code lives). The look is the first start of variant A on the branch `prototype/wallets-currencies-and-rates`; its code is not to be copied.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A new database shows the question on every address, also on a direct link to Settings
- [ ] A database from milestone 1 gets the question too and keeps its saved theme
- [ ] The page works with the arrow keys and Enter alone, and says that the main currency is locked after the first transaction
- [ ] After choosing, the app opens; a reload does not ask again
- [ ] Nothing of the question flashes when the app starts with a main currency already chosen
- [ ] An answer in one tab opens the app in another open tab
- [ ] When saving fails, the page says so and I can try again
- [ ] The choice is stored as a data setting, in its own table, and never in the device settings
- [ ] Settings shows the main currency with its name, and I can change it there
- [ ] Tests on real SQLite cover setting, changing and reading the main currency, apart from device settings
- [ ] The existing Playwright tests answer the question and pass
- [ ] The page is readable at phone width and right in light and dark
- [ ] `pnpm check` passes

Until ticket 02 the app opens on the page that was asked for. Ticket 02 makes it open the Wallets page after the choice.
