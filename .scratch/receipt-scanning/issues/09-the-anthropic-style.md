# 09: The Anthropic style

**What to build:** I can choose "Anthropic style" in the dialog of the scanning endpoint, pass both tests and scan. The reader gets a second module beside the OpenAI one, behind the same interface.

Spec: `../spec.md` (The reader, "The Anthropic style"; user stories 3, 10 and 12). Facts: `../research.md` (sections 1 and 2).

**Blocked by:** 03, 05, 07. Ticket 08 also touches the place where the reader is handed its `fetch` and its style: merge one after the other.

**Status:** ready-for-agent

- [ ] The request goes to `<base URL>/messages` with `x-api-key`, `anthropic-version` and Anthropic's browser opt-in header, the cap on reply tokens as `max_tokens`, and a streamed reply
- [ ] The body holds no `temperature`, `top_p` or `top_k`
- [ ] The effort level goes in `output_config.effort`, and no effort field is sent for "Provider default"; the extra headers go after the style's own, as in the OpenAI style
- [ ] The text and the stop reason are collected from the event stream, also when an event is cut between two chunks; a reply cut off at the cap fails as in the OpenAI style
- [ ] The list of models is read to the end of its pages
- [ ] A model whose entry says it cannot read images is left out of the list; one whose `capabilities` are missing is offered
- [ ] The base URL hint for this style names `/models` and `/messages` with an example
- [ ] The connection test and the image test work as for the OpenAI style, with this style's errors read into the same sentences
- [ ] Changing the style in the dialog clears the model and both tests
- [ ] Every test with a `fetch` from the test that exists for the OpenAI style (the reader, the list of models, the connection test, the image test) exists for this style
