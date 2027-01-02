# 25: The confirming Enter of an input method in WebKit

**Type:** task

**Category:** bug

**Status:** parked

Parked on 2027-01-02, in GitHub #131: only input methods that compose can hit it. Back when someone types with one in Safari or the Mac app.

**Blocked by:** None

Found while building `.scratch/code-consistency-p3/issues/09-the-input-method-and-escape-in-the-change-form.md`. Not reproduced: no real input method was tried, in any browser.

**What may happen**

In Safari and in the Mac app, both WebKit, the Enter that confirms the text of an input method is reported to come after the composition has ended, with `isComposing` false and `keyCode` 229. Every check in the app reads only `isComposing`. If the report is right, that Enter still takes a suggestion, saves the line or commits the cell there.

**First step, by the user**

In Safari, with the Japanese input source of macOS, type a word in the quick line, in a cell and in the product Move field, and press Enter to confirm it. Do the same in Chrome, to see that the present check works with a real input method.

**If it happens**

- One helper in `shared` says whether a key belongs to an input method (`isComposing`, or `keyCode` 229), and every place that reads `isComposing` uses it.
- The changelog line that names Chrome is then followed by one for Safari and the Mac app.
