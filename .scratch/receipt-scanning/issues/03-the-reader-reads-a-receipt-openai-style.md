# 03: The reader reads a receipt, OpenAI style

**What to build:** A new feature `scanning` whose reader takes the photos of one receipt, the four lists of names and a scanning endpoint, and gives back a reading or a failure with the sentence the user reads. It speaks the OpenAI style (Chat Completions) and is handed the `fetch` it uses. Nothing in the app calls it yet; it is proven by tests that hand it a `fetch` of their own. `../prototype/reader.ts` is the starting point, with what ticket 02 found.

Two things live outside the feature, because the `logic` of `transactions` builds rows from a reading and may import only `src/shared`: the types `Reading` and `Line`, and the pure functions that read a printed amount and a printed quantity. They go into a new folder `src/shared/receipt-reading`. This ticket owns that folder and the type of the scanning endpoint.

Spec: `../spec.md` (Where the code lives; The reader; Making a photo ready; Testing Decisions 2 and 3).

**Blocked by:** None (can start immediately). Take over the prompt of ticket 02 when it is resolved; start from the prototype's when it is not.

**Status:** resolved

- [x] The request goes to `<base URL>/chat/completions` with `Authorization: Bearer`, the model, the cap on reply tokens, a streamed reply, all photos of the receipt and the names of items, products, categories and shops
- [x] The reader takes the four lists as plain texts and knows nothing of how they were made. Ticket 11 hands it the categories as they are typed in a cell
- [x] The endpoint the reader takes already holds the effort level, the cap on reply tokens (16,000 when not set) and the extra headers, and the request applies all three: no effort field for "Provider default", `reasoning_effort` otherwise, the extra headers after the style's own, so one of them can replace one. Ticket 13 only adds the fields in Settings and the list of levels
- [x] The body holds no amount, person or note; a test searches the whole body
- [x] The reply is collected from the stream, also when an event is cut between two chunks
- [x] The app's own check accepts the shape of the spec and names the first fault of a reply that fails it; a reply inside a code fence is accepted
- [x] A reply in a wrong format is sent back once in the same conversation with the reason, and the second reply is taken when it passes
- [x] Two wrong replies, no answer, a status with an error, a reply cut off at the cap and a scan longer than 3 minutes each fail with their own sentence; only the wrong format is retried
- [x] The sentence for no answer is "The endpoint did not answer. Check the connection and the base URL"
- [x] The scan can be stopped from outside, which aborts the request and reports neither a reading nor a failure. Stop and the 3 minute limit are told from other failures by the reader's own signal, not by the name of the error, since the desktop app's `fetch` rejects with another error
- [x] Printed numbers are read by pure functions in `src/shared/receipt-reading`: both separators, thousands, a lone separator with three digits (thousands in an amount, a decimal in a quantity), a trailing and a typographic minus, text around the number
- [x] `Reading` and `Line` are in `src/shared/receipt-reading` too; `scanning` checks a reply against them
- [ ] The size a photo is drawn at is a pure function with tests: 2048 pixels on the longest side, a smaller photo keeps its size. The drawing to a canvas and the JPEG at quality 80 are in `utils`, have no rotation code, and are proven by the end-to-end test of ticket 18
- [x] The pure parts of the feature are in `logic` and import no browser API; the part that calls `fetch` and the canvas is in `utils`
- [x] The feature has no `index.ts` yet: ticket 07 adds it with what it needs, and ticket 11 adds its own exports. Until then the reader is used only by its tests
- [x] Tests: pure, test-first, for the numbers, the check, the request (with each effort level, the cap and extra headers) and the stream; and the reader with a `fetch` from the test for each case above

## Answer

Built: `src/shared/receipt-reading` (`reading.ts`, `scanning-endpoint.ts`, `printed-numbers.ts`) and the feature `scanning`. In `logic`: the prompt (`prompt.ts`, the one place to change it), the interface of an API style (`api-style.ts`), the OpenAI style, the request, the events of a stream, the error sentences, the check of a reply and the size of a photo. In `utils`: `askEndpoint` (one question), `readReceipt` (a scan) and `makePhotoReady`. No real endpoint was called.

Choices and deviations:

- The type of the endpoint is in `src/shared/receipt-reading`, not in the feature: ticket 05 stores it from `src/db`, which may import only `shared`. It holds what a request needs. Ticket 05 adds the results of the two tests to it.
- The prompt is the prototype's with a list of shops added, and "shop" is asked for as spelled in that list. It was not tried on a model: that is ticket 02.
- The cap is sent as `max_tokens`, and as `max_completion_tokens` when the base URL is on `https://api.openai.com/`. OpenAI's API description says its reasoning models reject `max_tokens`. Not tried on OpenAI itself.
- The 3 minutes count for the whole scan, with its second request.
- The sentence for no answer ends in a full stop, as `CODING_STANDARDS.md` asks. A connection that breaks off in the middle of a reply gives the same sentence.
- A text with two numbers in it, such as `2 x 35.40`, is read as no number, where the prototype joined their digits. In an amount, that sends the reply back once.
- A date that is not on the calendar (`2026-02-30`) fails the check.
- `makePhotoReady` has a small test with a faked canvas, since knip fails on a file that nothing imports. It proves the size and the quality that are asked for, not the drawing, which stays with ticket 18. That criterion is not ticked for this reason; its size function is built and tested.
