# 05: The connection test, the list of models and the image test

**What to build:** The app can keep one scanning endpoint on this device and ask it three things: whether my key is valid and it answers, which models it lists, and whether a chosen model reads images. It knows what a change of each field clears and when the endpoint is ready to scan. No screen shows this yet (ticket 07); it is proven by tests that hand over a `fetch` of their own and by tests on real SQLite. This ticket builds it for the OpenAI style.

Spec: `../spec.md` (The reader, "The connection test" and "The image test"; Tables and settings; user stories 6, 7, 10 to 13 and 19 to 22; Testing Decisions 1, 2 and 3). Read the skill `add-an-entity` before adding to `src/db`.

**Blocked by:** 03

**Status:** resolved

- [x] The scanning endpoint is one row of `settings` under a key of its own, with its query and its writes in a new file of `src/db`. It is not added to `forgotten` in `src/db/backup.ts`. A test proves that a backup does not hold it and that a restore leaves it
- [x] It holds the API style, base URL, key, model, effort level, cap on reply tokens, extra headers and the result of each of the two tests, in the type that ticket 03 made
- [x] The list of models is asked from `<base URL>/models`. A model that the list says cannot read images is left out; where the list says nothing, every model is given. A list that is empty or cannot be read as one counts as "lists no models"
- [x] The connection test asks for the list of models: a wrong key (401, 403), no answer, and another error each give their own sentence; a pass gives the list
- [x] The image test sends a small built-in image with a question whose answer is in the image. It passes when the reply holds the answer; otherwise the sentence is "This model does not read images."; an error of the endpoint is given as that error
- [x] The three take the `fetch` they use and apply the extra headers, as the reader does
- [x] A change of the base URL or the key clears the model and both tests, and a change of the model clears the image test only. The pure function also clears them for a change of the API style, with a test; the screen offers that change from ticket 09 on
- [x] When the endpoint is ready (both tests passed, with a model) is a pure function with tests
- [x] The results of both tests are saved, and an endpoint that was ready is ready when it is read again
- [x] Each change is worked out inside its write from the stored endpoint (`changeSetting`), so a late test result never writes back a base URL, key or model that was changed meanwhile; a test proves it
- [x] Tests: pure for what a change clears and for "ready"; with a `fetch` from the test for the list, the connection test (a list, a wrong key, no answer, an endpoint with no list) and the image test (a model that reads the image and one that does not); on the test database for the setting

## Answer

Built for the OpenAI style; no real endpoint was called.

- `src/shared/receipt-reading/scanning-endpoint.ts`: `SavedEndpoint` is the reader's `ScanningEndpoint` with `connectionTest` and `imageTest`. `changeEndpoint` clears what a change makes untrue, and `isReadyToScan` says when it is ready. They are in `shared` because `src/db` works a change out inside its write.
- `src/db/scanning-endpoint.ts`: the setting `scanning-endpoint`, its query and three writes. A test result is saved with the endpoint that was tested, and dropped when the style, base URL or key (for the image test also the model) is another one by then.
- `src/features/scanning/utils`: `testConnection`, which gives the models, and `testImageReading`. Reading a list is `readModels` of an API style.

Choices and limits:

- A wrong key reads "The endpoint did not accept the key (401)."
- A 404 for `/models` fails the connection test as another error, since a wrong base URL gives the same. "Lists no models" is an answer without an error that holds no list, or an empty one. So an endpoint with no `/models` at all cannot be set up.
- An endpoint that gives its list without a key, as `research.md` found for OpenRouter, probably passes the connection test with a wrong key too. The image test would then show the error.
- The list is not saved. After a restart it has to be asked for again to choose another model.
- The spec names no time limit for the two tests, so both take a signal from their caller. A test ended by it gives the sentence for no answer, which the caller should not save when it ended the test itself.
- The image holds a four-digit number, because some endpoints take the image out without an error and the model then guesses. No model was asked, so ticket 07 or the check by hand is the first real try.
