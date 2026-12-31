# Early check: on-device receipt reading

The early check of [milestone 12.2](../../docs/milestones/12.2-on-device-receipt-reading.md), run on 31 December 2026 for GitHub issue #94.

**Result:** the reader as planned does not read these receipts well enough. Vision gets the sums and totals mostly right but loses quantities and misreads faded prices. The Apple Intelligence model refuses Russian, invents numbers, and made lines that add up to the printed total on 1 of 13 receipts.

**Verdict:** milestone 12.2 is closed as not built, and version 1 does not wait for it.

**Check again** after a major macOS update that adds Russian to the languages of Apple Intelligence. Reopen the milestone only when the model takes Russian without a trick and the lines add up to the printed total on most of the 13 receipts. Updating this Mac to macOS 27 is not such an update: Apple's support page lists the same languages for it, without Russian or Turkmen.

## What was tested

- 13 real receipts from shops in Turkmenistan, as 14 HEIC photos (receipt 4 is one 40-line receipt in two photos). Sumbar (1), Hayrat (2), ynamdar (3, 4, 7) and Milli Market (5 to 13).
- On a Mac with Apple silicon, macOS 26.7.1, Xcode 27.3, Apple Intelligence on.
- Each part alone: the text Vision returns from the photo, then the fields the model makes from that text.
- Each result was compared with its photo by eye, at reduced size. Prices, sums and totals were checked row by row; long barcode numbers were not checked digit by digit.

## Part 1: Vision

Best setting: Russian and English, language correction on. Adding Turkish changes nothing. Automatic language detection is worse.

- **Sums and totals:** right on almost every receipt.
- **Quantities:** a lone digit is dropped. On the ynamdar receipts nearly the whole Count column is missing. It happens on a clean drawn image too.
- **Prices on faded thermal print:** often wrong, while the sum of the same row is right.
- **Turkmen letters:** ş, ç, ö, ü, ä mostly survive. ň and ý often do not. Names are readable on good prints and garbage on faded ones.
- **Rows:** thermal slips keep their rows. On the long receipt about 8 of 30 rows split into a numbers row and a name row.
- **The table API** (`RecognizeDocumentsRequest`): perfect on receipt 2, partly right or nothing on the others.

| # | Shop | Item rows | What Vision got wrong |
|---|---|---|---|
| 1 | Sumbar (A4) | 3 | Quantities 1, 2, 1 missing. Row 2 jumbled, row 3 split. Prices, sums and total right. |
| 2 | Hayrat | 10 | ".36" read as "36", BADAMJAN as BADAMIAN. All prices, sums and totals right. |
| 3 | ynamdar, smudged | 3 | Sum 45.60 read as 45.00. Total Amount 70.60 for 70.80. Counts missing. Row 1 split. |
| 4.1 | ynamdar | 30 | All 30 counts missing. Three prices missing. One barcode wrong. About 8 rows split. |
| 4.2 | ynamdar | 10 | All counts missing. 13.80 read as 13.83. 3 rows split. Total 999.40 right. |
| 5 | Milli Market | 3 | All digits right. SPEARMINT read as SPERMINT. |
| 6 | Milli Market | 1 | Digits right, with noise stuck on them. |
| 7 | ynamdar | 3 | Counts missing. Barcode glued to the price twice. Totals right. |
| 8 | Milli Market, faded | 4 | Price 9,50 read as 0,50. Quantity 0,580 as 0,980. Names garbage. Sums and totals right. |
| 9 | Milli Market, faded | 1 | Digits right. Name partly wrong. |
| 10 | Milli Market, faded | 7 | Three prices and three quantities wrong. All 7 sums and the totals right. Names mostly garbage. |
| 11 | Milli Market | 3 | Price 13,50 read as "1350". Sum 4,37 as "4,3/". Totals right. |
| 12 | Milli Market | 2 | One price missing, its sum read as "-33,00". |
| 13 | Milli Market | 1 | Quantity 0,320 read as 6,320. Price, sum and totals right. |

## Part 2: the Apple Intelligence model

Input: Vision's text from the best setting.

- **Languages:** neither Russian nor Turkmen is supported. Russian text is refused before anything is generated (`unsupportedLanguageOrLocale`). Turkmen in Latin letters passes because it is taken for Turkish.
- **The way around it is not documented.** Apple's documented phrase did not help (9 failures of 9). An English paragraph in front of the rows did, on every piece. An update of macOS could close it.
- **One piece of a grocery receipt** was stopped as "may contain unsafe content".
- **Wrong fields are the model's own, not only Vision's:** invented amounts and discounts, quantity and price swapped, barcodes taken as prices, pack sizes multiplied as quantities, names put on the neighbouring row's numbers.
- **Two runs gave the same output** for all 13 receipts.

| # | Lines on paper | Lines found | Name and amount right | Lines add up to the total | Time |
|---|---|---|---|---|---|
| 1 | 3 | 4 | 2 | no total read | 6 s |
| 2 | 10 | 11 | 8 | no | 12 s |
| 3 | 3 | 3 | 2 | no | 7 s |
| 4 | 40 | 44 | about 17 | no | 62 s |
| 5 | 3 | 3 | 3 | yes | 9 s |
| 6 | 1 | 3 | 0 | no total read | 15 s |
| 7 | 3 | 3 | 0 | no | 5 s |
| 8 | 4 | 5 | 2 | no total read | 17 s |
| 9 | 1 | 2 | 0 | no total read | 28 s |
| 10 | 7 | 7 | 5 | no total read | 9 s |
| 11 | 3 | 2 | 1 | no total read | 4 s |
| 12 | 2 | 2 | 1 | no total read | 4 s |
| 13 | 1 | 2 | 0 | no total read | 3 s |

## The questions of the milestone

- **The reading:** not well enough, in either part.
- **Long receipts:** a 40-line receipt can be read in pieces. The model takes 4096 tokens for everything, so the rows went in 14 pieces of about 6 rows, in 62 seconds. A piece boundary can cut a name from its numbers.
- **Suggesting from the user's lists:** the lists do not fit, so no suggestion was made.
- **Plain code instead of the model:** not tried on its own. Vision's text lacks quantities and has wrong prices, and each shop lays its rows out differently, so plain code would need rules per shop. The milestone leaves "remembering how one shop lays out its receipt" out.

## For agents

- Scripts and all output are outside the repo, in `/Users/suleyman/Projects/misc/money-tale-receipt-check/`: `vision/ocr.swift` with `vision/out/<receipt>/<setting>.txt` and `.json`, and `fields/fields.swift` with `fields/out/real-run1/<receipt>.fields.json`.
- Photos: `/Users/suleyman/Downloads/receipts/*.HEIC`.
- Vision settings compared: `a-ru-en-corrected` (the pick), `b-auto-detect`, `c-ru-en-uncorrected`, three with `tr-TR` added (the same output as `a` and `c`), and `g-documents-tr-ru-en`.
- Vision's languages for `RecognizeTextRequest` revision 3 include `ru-RU`, `uk-UA` and `tr-TR`, not Turkmen. The model's `supportsLocale` is false for `ru_RU` and `tk_TM`.
- The model's fields follow `Reading` and `PrintedLine` in `src/shared/receipt-reading/reading.ts`. `suggestion` is always null. `unsure` and `unplaced` were filled by code, since the model filled them with junk.
- The fields script does a lot in plain code around the model: picking the goods rows, dropping total and cash rows by a word list, joining a discount row to the line above, dropping values that are not printed. Without it the results were worse.
- Not tried: the other Vision settings or the table output as the model's input, one row per call, upscaling or cropping the photo to recover lone digits, more than two rounds of prompt tuning.
- macOS 27 languages: https://support.apple.com/en-us/121115, read on 31 December 2026. It lists the languages of Apple Intelligence as a whole. The developer pages on the model's own list did not load, so that list is not confirmed for macOS 27.
- To check again: `swift ocr.swift /Users/suleyman/Downloads/receipts` in `vision/`, copy each `a-ru-en-corrected.txt` to `fields/real/<receipt>.txt` (4.1 and 4.2 joined as `4.txt`), then `./fields real --out out/<run>` in `fields/`.
- The SDK is for macOS 27 and the Mac runs 26.7.1, so the script uses the macOS 26 names, which build with deprecation warnings.
