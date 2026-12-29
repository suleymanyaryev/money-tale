# 07: The scanning endpoint in Settings

**What to build:** In Settings a group "Receipt scanning" has one row, "Scanning endpoint". It says "Not set up", "Set up but not tested" with the host, "Ready to scan" with the host and the model, or which test failed and why. It opens a wide dialog with four steps on a rail: the API style with the base URL and the key, "Test", the model, and the image test. I work through it by keyboard; every field is saved as I change it, and closing the dialog loses nothing. This ticket builds it for the OpenAI style; the Anthropic style is offered as a choice only from ticket 09 on.

The setting, the two tests, the list of models and what a change clears exist (ticket 05). This ticket is the screen.

The look is variant D of the prototype (branch `prototype/receipt-scanning`, `/settings?variant=D`).

Spec: `../spec.md` (user stories 1 to 13 and 19 to 27; The look, "Settings"; Testing Decisions 4). Read `CODING_STANDARDS.md` ("Tabs") and `docs/architecture.md` ("Failed writes", "Forms") first.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] The row shows each of its states, and the dialog's sign says the same
- [ ] The base URL field shows an example and says that the app adds `/models` and `/chat/completions`; the key is hidden like a password
- [ ] "Test" runs the connection test and shows its sentence for a wrong key, no answer and another error; a pass unlocks the model
- [ ] Enter in the base URL or the key runs "Test", and after a pass the keyboard is on the model
- [ ] The model is chosen from the endpoint's list; where the endpoint lists none, it is typed
- [ ] After a model is chosen from the list, the image test runs by itself. A typed model is tested on Enter in its field or on "Test again", not while it is typed. It shows "running", passed, or "This model does not read images."
- [ ] Each field is saved when it changes, with no Save button; after a restart a ready endpoint is still ready
- [ ] A change of the base URL or the key shows the model and both tests cleared; a change of the model shows the image test cleared
- [ ] Step 1 is not shown as done while the connection test has failed; the row has its own words after a passed test with no model chosen; opening the dialog puts the keyboard on the current step
- [ ] A test that answers after the dialog was closed, or after its field changed, changes nothing it should not
- [ ] With the same profile open in a second tab, a change in one tab shows in the other, but not in a field that has the keyboard there. A test running in one tab is not shown as running in the other
- [ ] The dialog says what a scan sends (the photo and the names of items, products, categories and shops; no amount, person or note) and advises a key with a low spend limit
- [ ] `Dialog` in `shared/ui` has a wide option with a story; on a phone the dialog fills the screen and scrolls. The dialog's footer has one button, "Close"
- [ ] The `scanning` feature gets its `index.ts` with what the settings page mounts, and nothing more
- [ ] Stories: the row in its states and the step rail (done, current, failed, locked); pictures in both themes were looked at
- [ ] Page tests with the tests and the list replaced cover the steps, the keys, the saving, what a change clears and the late answer
