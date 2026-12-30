# 09: The Anthropic style

**What to build:** I can choose "Anthropic style" in the dialog of the scanning endpoint, pass both tests and scan. The reader gets a second module beside the OpenAI one, behind the same interface.

Spec: `../spec.md` (The reader, "The Anthropic style"; user stories 3, 10 and 12). Facts: `../research.md` (sections 1 and 2).

**Blocked by:** 03, 05, 07. Ticket 08 also touches the place where the reader is handed its `fetch` and its style: merge one after the other.

**Status:** resolved

- [x] The request goes to `<base URL>/messages` with `x-api-key`, `anthropic-version` and Anthropic's browser opt-in header, the cap on reply tokens as `max_tokens`, and a streamed reply
- [x] The body holds no `temperature`, `top_p` or `top_k`
- [x] The effort level goes in `output_config.effort`, and no effort field is sent for "Provider default"; the extra headers go after the style's own, as in the OpenAI style
- [x] The text and the stop reason are collected from the event stream, also when an event is cut between two chunks; a reply cut off at the cap fails as in the OpenAI style
- [x] The list of models is read to the end of its pages
- [x] A model whose entry says it cannot read images is left out of the list; one whose `capabilities` are missing is offered
- [x] The base URL hint for this style names `/models` and `/messages` with an example
- [x] The connection test and the image test work as for the OpenAI style, with this style's errors read into the same sentences
- [x] Changing the style in the dialog clears the model and both tests
- [x] Every test with a `fetch` from the test that exists for the OpenAI style (the reader, the list of models, the connection test, the image test) exists for this style

## Answer

Built: `logic/anthropic-style.ts` beside the OpenAI style, its entries in `apiStyles` and `styleTexts`, and `'anthropic'` in `ScanningEndpoint['style']`. No real endpoint was called: every test answers from the test, in the event shapes of Anthropic's docs. The first try on a real endpoint of this style is the check by hand in the pull request.

- `readModels` of an API style now gives `{ models, nextPage }`, and `testConnection` asks for the next page until there is none. A next page is always an address below the base URL, never one taken from the reply. A page that fails fails the test. A page that comes again ends the list, and an id listed twice is offered once.
- Reading the entries of a list is shared by both styles in `logic/listed-models.ts`.
- The tests of the reader, the connection test and the image test run once for each style, over `utils/test-wires.ts`, which holds what an endpoint of each style is sent and sends back.

Choices and limits:

- `anthropic-version` is `2023-06-01`, the one that the prototype sent. The newest, `2026-10-21`, only takes away fields that the app does not send, as far as `research.md` says. An extra header can replace it.
- The Anthropic style is offered first, as in the prototype. A new endpoint still starts on the OpenAI style.
- A model that refuses says "The model refused to read this photo." in a scan and in the image test, without a second request (added after the ticket). In this style that is the stop reason `refusal`. In the OpenAI style it is a `delta.refusal` with text or the `finish_reason` `content_filter`; both are in OpenAI's reference of the streamed events. Text that came before the refusal is dropped.
- Some Anthropic organizations refuse every browser with a 401, also with a valid key (`research.md`, section 1). It reads "The endpoint did not accept the key (401)." in the web app.
- An effort level stays when the style changes, as the spec clears only the model and the tests. The levels are ticket 13.

### Real endpoint, 2026-12-30

Anthropic (`https://api.anthropic.com/v1`), `claude-sonnet-5-6`, with the web build in headless Chrome and a new profile. The receipt is made up: a shop, a date, five lines in Turkmen and Russian with one line discount, and a total of 80,40.

- A wrong key: "The endpoint did not accept the key (401)." The page can read that status.
- The list gave 15 models. The levels of this one are low, medium, high, xhigh and max, beside "Provider default".
- The image test took 1.4 s, a scan 4.8 s.
- Shop, date, total, the five amounts, the quantities and the printed texts were right, each in its own script. The discounted line had 35.00 with `was:38.90`. The total matched.
- Every row was marked "The item is new.", and with "“şt” is none of your units." or the same for "шт", where one was printed. The categories suggested were fitting ones of the user's list.
- Accept saved the five rows and opened the receipt. A second scan of the same photo then matched every row without a mark and showed the warning about a saved receipt with the same shop, date and total.

Not tried: a chosen effort level, a refusal and a reply cut off at the cap.
