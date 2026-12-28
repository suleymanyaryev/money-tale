# Receipt scanning: the reader with the key

Status: needs-triage

GitHub issue: https://github.com/suleymanyaryev/money-tale/issues/12. The plan is `docs/milestones/12-receipt-scanning.md` and the rules are "Receipt scanning" in `docs/planning/feature-scope.md`. This file holds what the discussion of 2026-12-28 settled about how the reader of milestone 12.1 is called. Nothing here has been built or tried yet. The settled points were written into the docs the same day (see "Where it stands in the docs"). What is not settled is under "Yet to settle" and is in no doc.

The on-device reader of milestone 12.2 (issue 94) is not touched by any of this.

## Settled

### No back end

- The app calls the AI endpoint straight from the browser, with the user's own key. No proxy is added, also not for an endpoint that refuses calls from a browser.
- The desktop app uses the same browser code path at first.
- Anyone who opens the app can scan by putting in their own key. There is no sign-in flow.

### Any endpoint of two API styles, not one provider

- The app supports any endpoint that speaks the Anthropic style or the OpenAI style of API. It has no built-in list of providers.
- The ten-receipt test stays, as the way the user picks a model for himself. It is planned in the next planning flow and runs as a throwaway script outside the app.

### Settings and the connection check

1. The user fills in the API style, the base URL and the key.
2. A "Test" button checks the connection: the key is valid and the endpoint answers a browser.
3. Only after that the model is chosen. The list of models comes from the endpoint's own list (`GET /v1/models` in both styles), with free text for an endpoint that has no list.
4. Only after a model is chosen, the image test runs: a small image is sent, so a model that cannot read images fails in settings and not in the middle of a scan.

- An effort level is chosen beside the model. Its first choice is "Provider default", which sends no effort field.
- When the endpoint says which levels a model supports (the capabilities of the Anthropic style), only those are offered. Otherwise a fixed list (low, medium, high) is offered, and a level the endpoint refuses is reported.
- Where the endpoint says whether a model reads images, models that cannot are left out of the list.

### What is sent

- One request per receipt. A long receipt in several photos is one request with all its photos. Several receipts at once are one request each.
- The photo is made smaller before it is sent.
- All names of the user's items, products and categories go with every scan. The lists are short, so they are not narrowed down.

### What comes back

- The model returns JSON: the header (shop, date, printed total) and per line the printed text, quantity, unit price, amount and discount. The app builds the proposed rows itself. The model does not write quick line text.
- Amounts come back as printed text, and the app turns them into minor units.
- The app asks for JSON in the prompt and checks the reply itself. It does not rely on an endpoint's forced JSON output, since compatible endpoints differ.
- A reply that fails the check is sent back to the model with the error, so that it can fix its reply. A scan that still fails says so and leaves nothing, and the receipt can be scanned again or typed by hand.
- Matching a line to an earlier printed text at the same shop stays in the app, as the rules say. The model only suggests for a line with no match.

## Where it stands in the docs

- `docs/milestones/12-receipt-scanning.md`: Rules, Check early, six checks under "Done when", and the device settings.
- `docs/planning/feature-scope.md`: the reader rules under "Receipt scanning", and the row "Scanning endpoint" in the table of settings.
- `docs/planning/data-model.md`: the `settings` row names the scanning endpoint.
- Left as they are, since they still hold: "the scanning key" in `GLOSSARY.md`, in the backup rule of the feature scope and in the check "The scanning key is in no backup".

## Known limits

- An endpoint that does not allow calls from a browser cannot be used. The browser reports this only as a network failure, so the Test button can say that the endpoint did not answer, not why.
- The key sits in the browser's storage, where any script of the page can read it. The settings should advise a key with a low spend limit.
- The list of models of an OpenAI-style endpoint says nothing about images or effort levels.
- Not verified: which compatible providers allow browser calls and have a list of models. The Anthropic facts were read in its docs on 2026-12-28; the OpenAI ones are from memory.

## Yet to settle

Proposed in the discussion and not answered:

1. **How many retries** after a reply in a wrong format. Proposed: two, then the scan fails.
2. **One saved endpoint or several** to switch between. Proposed: one; another provider is tried by overwriting the fields.

Raised and left open:

3. **The rough cost per receipt.** The rule "Settings says this and shows the rough cost per receipt" is unchanged in the feature scope, but with any endpoint the app does not know the price. Drop it, show the number of tokens of the last scan, or let the user type a price.
4. **Which model the user scans with.** The ten-receipt test decides, and the test itself is planned in the next planning flow.
5. **The desktop app calling from its Rust side** later, which could reach endpoints that refuse a browser.

Not discussed yet:

6. **Where the key is kept** in the browser, and whether a profile with a password encrypts it.
7. **What a change of the base URL or the key does** to the chosen model and the passed tests. Likely both are cleared.
8. **How small the photo is made** before it is sent, and whether that is the same size as the kept photo.
9. **The exact shape of the JSON.** It needs a place for a number the reader was unsure of, for a receipt-wide discount and for lines the reader cannot place, since the rules mark or list all three.
10. **The fixed list of effort levels** for an endpoint that lists none. The OpenAI style names its levels differently per model.
11. **A scan that takes long:** a time limit, and whether a running scan can be stopped.
12. **The hosted app's rules on where it may connect.** A base URL the user types must not be blocked by a content security policy. To check when planning.
