# 07: The scanning endpoint in Settings

**What to build:** In Settings a group "Receipt scanning" has one row, "Scanning endpoint". It says "Not set up", "Set up but not tested" with the host, "Ready to scan" with the host and the model, or which test failed and why. It opens a wide dialog with four steps on a rail: the API style with the base URL and the key, "Test", the model, and the image test. I work through it by keyboard; every field is saved as I change it, and closing the dialog loses nothing. This ticket builds it for the OpenAI style; the Anthropic style is offered as a choice only from ticket 09 on.

The setting, the two tests, the list of models and what a change clears exist (ticket 05). This ticket is the screen.

The look is variant D of the prototype (branch `prototype/receipt-scanning`, `/settings?variant=D`).

Spec: `../spec.md` (user stories 1 to 13 and 19 to 27; The look, "Settings"; Testing Decisions 4). Read `CODING_STANDARDS.md` ("Tabs") and `docs/architecture.md` ("Failed writes", "Forms") first.

**Blocked by:** 05

**Status:** resolved

- [x] The row shows each of its states, and the dialog's sign says the same
- [x] The base URL field shows an example and says that the app adds `/models` and `/chat/completions`; the key is hidden like a password
- [x] "Test" runs the connection test and shows its sentence for a wrong key, no answer and another error; a pass unlocks the model
- [x] Enter in the base URL or the key runs "Test", and after a pass the keyboard is on the model
- [x] The model is chosen from the endpoint's list; where the endpoint lists none, it is typed
- [x] After a model is chosen from the list, the image test runs by itself. A typed model is tested on Enter in its field or on "Test again", not while it is typed. It shows "running", passed, or "This model does not read images."
- [x] Each field is saved when it changes, with no Save button; after a restart a ready endpoint is still ready
- [x] A change of the base URL or the key shows the model and both tests cleared; a change of the model shows the image test cleared
- [x] Step 1 is not shown as done while the connection test has failed; the row has its own words after a passed test with no model chosen; opening the dialog puts the keyboard on the current step
- [x] A test that answers after the dialog was closed, or after its field changed, changes nothing it should not
- [x] With the same profile open in a second tab, a change in one tab shows in the other, but not in a field that has the keyboard there. A test running in one tab is not shown as running in the other
- [x] The dialog says what a scan sends (the photo and the names of items, products, categories and shops; no amount, person or note) and advises a key with a low spend limit
- [x] `Dialog` in `shared/ui` has a wide option with a story; on a phone the dialog fills the screen and scrolls. The dialog's footer has one button, "Close"
- [x] The `scanning` feature gets its `index.ts` with what the settings page mounts, and nothing more
- [x] Stories: the row in its states and the step rail (done, current, failed, locked); pictures in both themes were looked at
- [x] Page tests with the tests and the list replaced cover the steps, the keys, the saving, what a change clears and the late answer

## Answer

Built for the OpenAI style. No real endpoint was called. The flow was also run once by hand-written script in Chrome and WebKit, with an endpoint on this computer and two tabs; that script is not kept.

- `ScanningSettings` (`src/features/scanning/index.ts`) is the group on the settings page: `endpoint-row.tsx` and `endpoint-dialog.tsx`. Their words come from `logic/endpoint-words.ts`, the steps from `logic/endpoint-steps.ts`, the texts of an API style from `logic/style-texts.ts`.
- `hooks/use-endpoint-tests.ts` saves the fields and runs the tests. A test saves the shown field first and then tests what is saved. What shows as running, and the list of models, belong to the endpoint they were asked of, so another tab or a change needs no clearing.
- `Dialog` has `wide`.

Choices:

- **The list after a restart:** the dialog asks for it once when it opens on a passed connection, and shows the saved model meanwhile. This saves nothing, so a ready endpoint stays ready when no list comes; the step then says to test the connection again.
- **Time limits:** 30 seconds for the connection, 2 minutes for the image, since a thinking model is slow. A passed limit gives the sentence for no answer.
- **A closed dialog** does not end a test. Its result is saved when the endpoint is still the same, so the row turns to "Ready to scan" a moment later. Leaving the page does not end it either, a reload does.
- The row has two more wordings than the spec: "No model chosen" after a passed connection, and a model with no image test yet is "Set up but not tested" with the host and the model.
- A ready endpoint opens with the keyboard on "Close", as no step is current.
- A pass says "The endpoint answers and did not refuse the key.", as some endpoints give their list without looking at the key (ticket 05).
- A failed save is reported in the message at the bottom.

Changed outside the ticket, because it needed it:

- `Dialog` keeps Tab inside by itself. This is the first dialog that a `Pane` mounts, and the pane moved the keyboard out of it. It also scrolls a control clear of its buttons.
- `testConnection` fails for a base URL without `https://` with the sentence for no answer. The browser would ask the app's own site, and its page counted as "lists no models".
- The writes of `src/db/scanning-endpoint.ts` give the endpoint as it is saved.

Limit: both a base URL and a key are needed before "Test", so an endpoint with no key, such as one on this computer, needs any text as its key.

### Real endpoint, 2026-12-30

OpenRouter (`https://openrouter.ai/api/v1`), with the web build in headless Chrome and the made-up receipt of ticket 09. The account has no credit, so only free models were tried.

- `particle-ai/particle-1:free` passed the image test (2.9 s), and its scan (19 s) was right in shop, date, total, amounts and printed texts. The marks were as in ticket 09, and Accept worked.
- `google/gemma-4-31b-it:free` was rate-limited (429) and `nvidia/nemotron-3.5-super-vl:free` unavailable (503), both on OpenRouter's side. The app said only "Provider returned error.", OpenRouter's own message. Fixed in `endpoint-error.ts`: it now shows the provider's reason that comes beside it, for example "content safety screening is temporarily unavailable."
- A wrong key passes the connection test, since OpenRouter gives its list to anyone. The image test then fails with "The endpoint answered with an error (401): Invalid API key: ...".
