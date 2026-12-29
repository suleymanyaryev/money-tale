# The ten-receipt test: results

Run on 2026-12-29 with `run.ts` and `reader.ts` in this folder. PROTOTYPE: the code is throwaway, the answers below are what stays.

## The question

Which model reads real receipts in Turkmen and Russian well enough to scan with? And on the way: does the JSON shape hold what the rules need, how small can the photo be, how often does a reply fail the check, how long does a scan take, and what does it cost.

## Setup

- 13 receipts in 14 phone photos (HEIC, 4032 x 3024). Receipt 4 is one long receipt in two photos, sent as one request.
- No names of items, products or categories were sent, so suggestions were not tested.
- Each photo was made a JPEG (quality 80), longest side 1568 px in the main run: 300 to 430 kB a photo.
- Every model was asked once per receipt, with the provider's default effort, streamed, with up to 2 retries after a reply in a wrong format.
- The right answers are my own reading of each receipt at full size (the agent's, not the user's). They are kept outside the repo, in the scratchpad, as `real-in/reference.json`. Every number in them was checked by quantity times price and by the sum against the printed total. The words I could not read with confidence are listed under "To check by the user"; lines with such words are left out of the text counts.

### The receipts

| # | kind | language | lines | photo |
|---|---|---|---|---|
| 1 | computer shop, A4 order sheet | Russian, with Turkmen and Russian small print around | 3 | sharp |
| 2 | supermarket, till receipt with a table | Turkmen and Russian mixed, Latin and Cyrillic | 10 | sharp |
| 3 | grocery delivery, A4 sheet | Turkmen | 3 | grey toner streaks over the text |
| 4 | grocery delivery, A4 sheet, two photos | Turkmen, brand names in Cyrillic | 40 | sharp, small print |
| 5 | small shop, till receipt | Turkmen, capitals | 3 | sharp |
| 6 | small shop, till receipt | Russian in Latin letters | 1 | sharp |
| 7 | grocery delivery, A4 sheet | Turkmen | 3 | toner streaks, text clear |
| 8 | small shop, till receipt | Turkmen and Russian in Latin letters | 4 | faint print, letters broken |
| 9 | small shop, till receipt | Russian in Latin letters | 1 | faint print |
| 10 | small shop, till receipt | Turkmen and Russian in Latin letters | 7 | the faintest: names and the first digits of quantities and prices broken |
| 11 | small shop, till receipt | Russian in Latin letters | 3 | faint print |
| 12 | small shop, till receipt | Russian in Latin letters | 2 | sharp, crumpled |
| 13 | small shop, till receipt | Russian in Latin letters | 1 | sharp |

No receipt has a discount, a unit column or a price before discount. So those parts of the shape were only tested on the synthetic receipt.

## Main run: 11 models, 13 receipts, 1568 px

"Numbers right" is a receipt where the total, the count of lines and every quantity, unit price and amount are right. "Text exact" counts lines whose printed text is the same letter for letter (quotes and spaces aside), out of the lines judged.

| model | read | numbers right | wrong numbers | of them not marked unsure | text exact | text wrong | median s | longest s | cost per receipt |
|---|---|---|---|---|---|---|---|---|---|
| anthropic/claude-sonnet-5-6 | 13/13 | 13 | 0 | 0 | 69/72 | 0 | 12 | 43 | $0.017 |
| go/kimi-k3.2-flash | 13/13 | 13 | 0 | 0 | 48/72 | 1 | 26 | 103 | $0.0048 (list) |
| go/deepseek-v4.1-flash | 13/13 | 13 | 0 | 0 | 54/72 | 1 | 34 | 110 | $0.0034 (list) |
| openrouter/mistralai/mistral-5-flash | 12/13 | 12 | 0 | 0 | 27/34 | 0 | 17 | 58 | $0.0011 |
| anthropic/claude-haiku-5-5 | 13/13 | 12 | 1 | 1 | 60/72 | 0 | 11 | 29 | $0.0012 |
| go/qwen3.8-flash | 13/13 | 12 | 1 | 1 | 49/72 | 0 | 20 | 63 | $0.0011 (list) |
| openrouter/deepseek-v4.1-flash-1214 | 11/13 | 10 | 1 | 1 | 20/30 | 0 | 22 | 68 | $0.0014 |
| go/glm-5.4 | 13/13 | 12 | 2 | 1 | 36/72 | 4 | 31 | 187 | $0.026 (list) |
| openrouter/openai/gpt-6-luna | 13/13 | 11 | 3 | 3 | 46/72 | 9 | 14 | 31 | $0.0012 |
| openrouter/google/gemini-3.5-flash-lite | 4/13 | 4 | 0 | 0 | 36/53 | 3 | - | - | $0.005 |
| openrouter/google/gemini-3.8-flash | 1/13 | 1 | 0 | 0 | 3/3 | 0 | - | - | $0.008 |

How to read it:

- **No model got an amount or a printed total wrong at 1568 px.** Every wrong number is a quantity or a unit price on a faint receipt (8 and 10), plus one unit price on the streaked receipt 3. Each of them breaks "quantity times unit price equals the amount", so the app's own check marks the row even where the model did not.
- No model invented a line, dropped a line, invented a discount or got a date wrong, except Gemini Flash Lite, which took the delivery date of receipt 4 for its date.
- The text differences are mostly one letter (`Ý` read as `Y`, `ý` as `y`, a doubled letter). GLM and GPT-6 Luna write whole wrong words on faint print, and GLM, Luna, Kimi and Go's DeepSeek each turned a Cyrillic brand name into Latin letters, or the other way, once or more.
- Sonnet marked 5 fields unsure and was wrong on none. Haiku marked 9, Kimi 16, GLM 25, Luna 22. A mark on a right number happened once or twice per model. The marks are honest enough to show, not good enough to trust alone: 7 wrong numbers in the table carry no mark.
- The cost of the two Anthropic models is worked out from the tokens with the prices OpenRouter lists ($0.10 / $0.50 for Haiku, which Anthropic's price page confirms, and $2 / $10 for Sonnet). Go's is its "list cost"; on a subscription it is paid from the allowance.
- One request per model and receipt. A second run of the same receipt can differ: Haiku and Go's DeepSeek each read the faint quantity of receipt 10 right in one run and wrong in another.

### What failed in the main run

- **The network.** In the first pass 27 of 52 requests to OpenCode Go and 52 of 65 to OpenRouter never got an answer: some were cut off in the middle of the answer after 100 to 130 s, most were refused at once. Both hosts sit behind the same network; Anthropic lost one request in the same minutes. A second pass filled in all of Go and Anthropic. Whether the cause was this laptop's line or the hosts, I cannot tell.
- **OpenRouter's credit.** The account shows a credit of 0. `gemini-3.8-flash` was refused (HTTP 402) from receipt 2 on, and `gemini-3.5-flash-lite` from receipt 5 on. The two Gemini models are therefore not judged. The three cheap models went on to the end.
- **The token cap.** OpenRouter needed a cap on the answer (8,000 tokens) to accept requests on a small credit. DeepSeek on receipts 4 and 10 and Mistral on receipt 4 spent all of it on thinking and returned nothing. So Mistral has no result for the long receipt.
- **No reply failed the format check.** In about 350 requests the retry was never used.

## Size run

Four models, three receipts (4 the longest, 10 the worst photo, 2 an ordinary one). The 1568 px column is the main run.

Numbers right (yes / no), and exact text lines on receipt 4 (of 38):

| model | receipt | 768 px | 1024 px | 1568 px | 2048 px |
|---|---|---|---|---|---|
| claude-sonnet-5-6 | 2, 4, 10 | yes, yes, yes | yes, yes, yes | yes, yes, yes | yes, yes, yes |
| | text of 4 | 38 | 37 | 38 | 37 |
| claude-haiku-5-5 | 2, 4, 10 | yes, yes, no | yes, yes, no | yes, yes, yes | yes, yes, no |
| | text of 4 | 17 | 25 | 32 | 35 |
| go/kimi-k3.2-flash | 2, 4, 10 | yes, **no**, yes | yes, yes, yes | yes, yes, yes | yes, yes, yes |
| | text of 4 | 9 | 19 | 23 | 30 |
| go/deepseek-v4.1-flash | 2, 4, 10 | yes, **no**, no | yes, **no**, no | yes, yes, yes | yes, yes, yes |
| | text of 4 | 5 | 17 | 29 | 31 |

- **Bold "no" is a wrong amount that was not marked.** At 768 px Go's DeepSeek lost three lines of the long receipt, made up two, and got three amounts wrong; at 1024 px it still got one amount wrong. Kimi got one amount wrong at 768 px. This is the worst case, and it starts below 1568 px.
- Haiku's "no" on receipt 10 is the same faint quantity at every size; a bigger photo does not cure it.
- A bigger photo makes the open models faster, not slower: they think less. Kimi on the long receipt took 165 s at 768 px and 95 s at 2048 px; DeepSeek 162 s and 106 s.
- What a smaller photo saves is small. One photo is about 95 kB at 768 px, 160 kB at 1024, 330 kB at 1568 and 550 kB at 2048 (an A4 sheet up to 700 kB). At Anthropic a photo costs about 1,000 tokens at 768 px, 2,700 at 1568 and 4,400 at 2048: going from 1568 to 2048 costs Haiku $0.0002 more per photo and Sonnet $0.003 more. The answer costs more than the photo.

## Effort run

Three models on receipts 8 and 10, at "low" and "high" against the provider's default.

| model | effort | numbers right (8, 10) | seconds (8, 10) | cost (8, 10) |
|---|---|---|---|---|
| claude-sonnet-5-6 | low | yes, yes | 9, 9 | $0.014, $0.018 |
| | default | yes, yes | 7, 11 | $0.016, $0.019 |
| | high | yes, yes | 12, 10 | $0.019, $0.023 |
| claude-haiku-5-5 | low | no, yes | 9, 9 | $0.0010, $0.0013 |
| | default | no, yes | 8, 11 | $0.0012, $0.0014 |
| | high | no, no | 16, 12 | $0.0016, $0.0017 |
| go/deepseek-v4.1-flash | low | yes, yes | 43, 48 | $0.0041, $0.0054 |
| | default | yes, yes | 46, 79 | $0.0050, $0.0087 |
| | high | yes, yes | 45, 60 | $0.0038, $0.0061 |

Effort changed nothing in correctness. "High" did not fix Haiku's faint quantity and cost a third more. "Low" was as right as the default and a little cheaper. Both styles took the effort field without an error (`output_config.effort` at Anthropic, `reasoning_effort` at Go).

## What the prompt, the shape and the code got wrong on real receipts

Changed, because several models showed it:

- **Printed text was cut short.** With the first prompt 7 models moved a unit or pack size out of the printed text into `unit` or `size` (a name ending in a weight or in "KG" lost its end). The app matches by printed text, so it must be whole. The prompt now says the size stays in the text and is copied to `size`. Receipts 2, 8, 10, 11, 12 and 13 were run again on the nine models that still had credit, and the table above holds those second results for them; the other seven receipts are from the first prompt. Exact text on those six receipts rose for every model (for example Haiku 11 to 15 of 21, Luna 6 to 11).
- **An amount with the currency after it** ("70.80 m.") was read as 7080.00 by `toMinorUnits`. Fixed: separators at the end are dropped.
- **Phone photos lie on their side** in the file and carry a flag that says how to turn them. `sips` keeps both. The script now turns the pixels and drops the flag, which also drops the phone's place and time from what is sent. The app must do the same; drawing the photo on a canvas does both.

Seen on one model only, so not changed:

- Section headings of the delivery sheets landed in `unplaced` (Qwen), and the lines for cash and change (Luna).
- Gemini Flash Lite left the size out of the text even more than the others.

Not a fault of the reader, but it bears on a rule:

- On receipt 2 the till prints a rounded weight, so quantity times price is off by 6 and 32 hundredths on two correctly read rows. The rule "marked when quantity times unit price does not equal the amount" will mark such rows on every receipt of that shop.
- Quantities are printed as "1,000" and ".36". The first is read as 1 and the second as 0.36, as they should be. The open doubt in `reader.ts` (a lone "1,234" as money) did not come up: no amount on these receipts reaches a thousand.

## Verdict per open point of `spec.md`

- **Which model (4).** `claude-sonnet-5-6` read all 13 receipts without one wrong number, kept the letters best, and was among the fastest. It costs about 1.7 cents a receipt (6 cents for the 40-line one). `claude-haiku-5-5` costs a tenth of a cent, was as fast, never got an amount or total wrong, and misread one faint quantity. Both are reachable from a browser. `mistral-5-flash` through OpenRouter was right on all 12 receipts it finished, at Haiku's price, but is untested on the long receipt.
- **Go's DeepSeek against them.** At 1568 px and above it matched Sonnet on numbers and was behind on letters (54 against 69 exact lines). It took three times as long (median 34 s, up to 110 s; 162 s in one run) and got amounts wrong below 1568 px. It does not read better than a model the browser can reach, so reading quality gives no reason for a desktop-only path. The only reason left is that a Go subscription is already paid.
- **Retries (1).** No reply failed the check in about 350 requests, so one retry is enough and two do no harm. What did fail was the connection and the token limit, and asking again in the same conversation fixes neither. A connection that fails needs "scan again"; an answer cut off at the token limit should fail at once with that reason (the script does this).
- **Photo size (8).** 1568 px on the longest side is the least that was safe for every model tried; below it the open models got amounts wrong. 2048 px reads small print on A4 sheets better and costs almost nothing more. Send at 2048 px, JPEG quality 80, about 0.5 to 0.7 MB. The kept photo can be the same file.
- **Time limit and stopping (11).** The answer must be streamed: without it a wait of about 2 minutes is cut off. The Anthropic models never took over 46 s. The open models took up to 187 s on a faint or long receipt. A limit of 3 minutes with a Stop button fits; with Anthropic alone 90 s would do. Streaming also lets the app show that the model is working.
- **JSON shape (9).** It held: unsure fields per line and for the header, a receipt-wide discount, unplaced lines, and a per-line discount beside the printed amount. These receipts used only the unsure fields and, by mistake of two models, `unplaced`. The discount fields and the price before discount were only tried on the synthetic receipt.
- **Effort levels (10).** "Provider default" is right as the first choice. A higher level did not read better. "low" was as right and a little cheaper and faster. Nothing here argues for more than low, medium, high in the fixed list.
- **Cost per receipt (3).** Go and OpenRouter report a cost with every answer; Anthropic reports only tokens. So the app can show the tokens of the last scan for every endpoint, and a cost only where the endpoint gives one. A typed price would be needed for the rest.
- **A cap on the answer's tokens** is a new point. OpenRouter refuses a request when the credit does not cover the model's full limit, and with a cap a thinking model can spend it all and return nothing. 8,000 was too low for the long receipt; the Anthropic style already sends 16,000, which was enough.

## To check by the user

My reference is unsure about these words. No number is in doubt.

- Receipt 2: the first word of line 3 (Latin or Cyrillic letters), and whether line 4 starts with `Süyt` or `Süýt` (four models read `ý`).
- Receipt 4: the first word of line 18 (`Baget` or `Bagel`), and `Peynirli` or `Peýnirli` in line 32.
- Receipt 8: the first word of line 1 and of line 4 (I could not read line 4's; Sonnet reads another word than I guessed).
- Receipt 9: `Y` or `Ý` in two words.
- Receipt 10: the names of lines 1, 2 and 3.
- The first letter `Ý` of the apple line on receipts 8, 10, 11 and 13. It is clear only on receipt 12; most models read `Y`.

## Not tested

- The two Gemini models (OpenRouter's credit), and Mistral on the long receipt.
- Suggestions from the user's names, since none were sent.
- A real discount, a unit column, a price before discount, a receipt in three or more photos, a photo taken at an angle or in bad light, a photo sent on its side.
- The retry after a reply in a wrong format: it never happened.
- Any call from a real browser.

## Spent

- Anthropic: about $0.73, worked out from the tokens (67 requests; Sonnet is nearly all of it).
- OpenCode Go: $0.91 at list price over 131 requests, taken from the subscription's allowance, plus about $0.03 for the first tries with curl.
- OpenRouter: $0.117, as its account reports.
