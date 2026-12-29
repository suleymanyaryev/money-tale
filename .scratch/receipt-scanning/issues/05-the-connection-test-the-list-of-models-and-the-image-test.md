# 05: The connection test, the list of models and the image test

**What to build:** The app can keep one scanning endpoint on this device and ask it three things: whether my key is valid and it answers, which models it lists, and whether a chosen model reads images. It knows what a change of each field clears and when the endpoint is ready to scan. No screen shows this yet (ticket 07); it is proven by tests that hand over a `fetch` of their own and by tests on real SQLite. This ticket builds it for the OpenAI style.

Spec: `../spec.md` (The reader, "The connection test" and "The image test"; Tables and settings; user stories 6, 7, 10 to 13 and 19 to 22; Testing Decisions 1, 2 and 3). Read the skill `add-an-entity` before adding to `src/db`.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] The scanning endpoint is one row of `settings` under a key of its own, with its query and its writes in a new file of `src/db`. It is not added to `forgotten` in `src/db/backup.ts`. A test proves that a backup does not hold it and that a restore leaves it
- [ ] It holds the API style, base URL, key, model, effort level, cap on reply tokens, extra headers and the result of each of the two tests, in the type that ticket 03 made
- [ ] The list of models is asked from `<base URL>/models`. A model that the list says cannot read images is left out; where the list says nothing, every model is given. A list that is empty or cannot be read as one counts as "lists no models"
- [ ] The connection test asks for the list of models: a wrong key (401, 403), no answer, and another error each give their own sentence; a pass gives the list
- [ ] The image test sends a small built-in image with a question whose answer is in the image. It passes when the reply holds the answer; otherwise the sentence is "This model does not read images."; an error of the endpoint is given as that error
- [ ] The three take the `fetch` they use and apply the extra headers, as the reader does
- [ ] A change of the base URL or the key clears the model and both tests, and a change of the model clears the image test only. The pure function also clears them for a change of the API style, with a test; the screen offers that change from ticket 09 on
- [ ] When the endpoint is ready (both tests passed, with a model) is a pure function with tests
- [ ] The results of both tests are saved, and an endpoint that was ready is ready when it is read again
- [ ] Each change is worked out inside its write from the stored endpoint (`changeSetting`), so a late test result never writes back a base URL, key or model that was changed meanwhile; a test proves it
- [ ] Tests: pure for what a change clears and for "ready"; with a `fetch` from the test for the list, the connection test (a list, a wrong key, no answer, an endpoint with no list) and the image test (a model that reads the image and one that does not); on the test database for the setting
