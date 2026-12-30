# 13: Effort level and advanced settings

**What to build:** Beside the model I choose an effort level, with "Provider default" first. Under "Advanced settings", folded away, I can change the cap on the reply's tokens and type extra headers, one `name: value` per line. All three reach every request.

The reader and the tests already apply the three in both styles (tickets 03, 05 and 09). This ticket is the fields in Settings and the list of levels a model has.

Spec: `../spec.md` (user stories 14 to 18; The reader). Facts: `../research.md` (section 2).

**Blocked by:** 07, 09

**Status:** resolved

- [x] Where the endpoint's list says which levels a model has, only those are offered: the Anthropic style's capabilities, and the fields of OpenRouter and Mistral where present
- [x] Where it says nothing, the choices are "Provider default", low, medium and high
- [x] A level the endpoint refuses fails the image test with the endpoint's error, and the reader's failure of a scan carries the same error (a reader test)
- [x] Choosing another model keeps the level when the new model has it, and goes back to "Provider default" when it has not
- [x] The cap is 16,000 until changed; a value that is no whole number above zero is refused where it is typed
- [x] A line of the extra headers that is not `name: value` is refused where it is typed, with the line named
- [x] A refused cap or header line is not saved: the stored value stays, and the reason shows under the field as a `FieldError`
- [x] The extra headers typed here reach the list of models, the image test and a scan. The request builders of tickets 03 and 09 already apply them; this ticket adds no code there
- [x] A change of the effort level, the cap or the extra headers clears no test
- [x] Advanced settings are folded when the dialog opens, and open when one of them differs from its default
- [x] Tests cover the levels read from each kind of list, and the page: each field saved, a refused value, the level kept or reset on another model

## Answer

Built: "Effort level" beside the model in step 3 and "Advanced settings" under the steps, with the cap and the extra headers. No real endpoint was called.

- `readModels` and `testConnection` give `ListedModel`s: an id, and `efforts` where the list says which levels the model has. `logic/effort-levels.ts` has the levels to offer and what choosing a model does to the level.
- `logic/advanced-settings.ts` reads and refuses the two typed texts. `hooks/use-checked-field.ts` is the field that saves what is typed only while it is right.

Choices:

- Levels are offered from low to high, in the endpoint's own words, so also `none`, `minimal`, `xhigh` and `max`. A model whose list says that it has no levels offers only "Provider default".
- While the list of models loads, the effort level shows the saved level and cannot be changed. When the list does not come, the usual three can be chosen.
- A saved level that the list does not give the chosen model shows as one more choice, since it is what is sent.
- A model that is typed counts as another model too: a level other than low, medium and high goes back to "Provider default".
- The reason of a refused value shows while it is typed and stays when the keyboard leaves the field, with the typed text. Closing the dialog drops the text, and the last value that was right stays saved. As every keystroke is saved, that can be the start of what was typed: `8000.5` leaves 8000.
- An emptied cap is refused. 16000 typed is saved as no cap of its own.
- A header line is also refused for a space in the name and for a character outside plain Latin ones: the browser throws for most of these, and it would read as "The endpoint did not answer".

Limits:

- OpenRouter leaves its `reasoning` field out for a model that does not reason. That counts as "says nothing", so low, medium and high are offered there.
- A changed effort level clears no test, so a level that the endpoint refuses shows only at "Test again" or in a scan.
- The footer of the dialog says "closes, everything is kept", which is not so for a refused value.

Changed in the code of ticket 07: a field that is changed while the list of models loads does not ask for the list again.
