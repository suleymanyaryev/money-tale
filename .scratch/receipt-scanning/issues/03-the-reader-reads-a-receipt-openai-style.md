# 03: The reader reads a receipt, OpenAI style

**What to build:** A new feature `scanning` whose reader takes the photos of one receipt, the four lists of names and a scanning endpoint, and gives back a reading or a failure with the sentence the user reads. It speaks the OpenAI style (Chat Completions) and is handed the `fetch` it uses. Nothing in the app calls it yet; it is proven by tests that hand it a `fetch` of their own. `../prototype/reader.ts` is the starting point, with what ticket 02 found.

Two things live outside the feature, because the `logic` of `transactions` builds rows from a reading and may import only `src/shared`: the types `Reading` and `Line`, and the pure functions that read a printed amount and a printed quantity. They go into a new folder `src/shared/receipt-reading`. This ticket owns that folder and the type of the scanning endpoint.

Spec: `../spec.md` (Where the code lives; The reader; Making a photo ready; Testing Decisions 2 and 3).

**Blocked by:** None (can start immediately). Take over the prompt of ticket 02 when it is resolved; start from the prototype's when it is not.

**Status:** ready-for-agent

- [ ] The request goes to `<base URL>/chat/completions` with `Authorization: Bearer`, the model, the cap on reply tokens, a streamed reply, all photos of the receipt and the names of items, products, categories and shops
- [ ] The reader takes the four lists as plain texts and knows nothing of how they were made. Ticket 11 hands it the categories as they are typed in a cell
- [ ] The endpoint the reader takes already holds the effort level, the cap on reply tokens (16,000 when not set) and the extra headers, and the request applies all three: no effort field for "Provider default", `reasoning_effort` otherwise, the extra headers after the style's own, so one of them can replace one. Ticket 13 only adds the fields in Settings and the list of levels
- [ ] The body holds no amount, person or note; a test searches the whole body
- [ ] The reply is collected from the stream, also when an event is cut between two chunks
- [ ] The app's own check accepts the shape of the spec and names the first fault of a reply that fails it; a reply inside a code fence is accepted
- [ ] A reply in a wrong format is sent back once in the same conversation with the reason, and the second reply is taken when it passes
- [ ] Two wrong replies, no answer, a status with an error, a reply cut off at the cap and a scan longer than 3 minutes each fail with their own sentence; only the wrong format is retried
- [ ] The sentence for no answer is "The endpoint did not answer. Check the connection and the base URL"
- [ ] The scan can be stopped from outside, which aborts the request and reports neither a reading nor a failure. Stop and the 3 minute limit are told from other failures by the reader's own signal, not by the name of the error, since the desktop app's `fetch` rejects with another error
- [ ] Printed numbers are read by pure functions in `src/shared/receipt-reading`: both separators, thousands, a lone separator with three digits (thousands in an amount, a decimal in a quantity), a trailing and a typographic minus, text around the number
- [ ] `Reading` and `Line` are in `src/shared/receipt-reading` too; `scanning` checks a reply against them
- [ ] The size a photo is drawn at is a pure function with tests: 2048 pixels on the longest side, a smaller photo keeps its size. The drawing to a canvas and the JPEG at quality 80 are in `utils`, have no rotation code, and are proven by the end-to-end test of ticket 18
- [ ] The pure parts of the feature are in `logic` and import no browser API; the part that calls `fetch` and the canvas is in `utils`
- [ ] The feature has no `index.ts` yet: ticket 07 adds it with what it needs, and ticket 11 adds its own exports. Until then the reader is used only by its tests
- [ ] Tests: pure, test-first, for the numbers, the check, the request (with each effort level, the cap and extra headers) and the stream; and the reader with a `fetch` from the test for each case above
