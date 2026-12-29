# 13: Effort level and advanced settings

**What to build:** Beside the model I choose an effort level, with "Provider default" first. Under "Advanced settings", folded away, I can change the cap on the reply's tokens and type extra headers, one `name: value` per line. All three reach every request.

The reader and the tests already apply the three in both styles (tickets 03, 05 and 09). This ticket is the fields in Settings and the list of levels a model has.

Spec: `../spec.md` (user stories 14 to 18; The reader). Facts: `../research.md` (section 2).

**Blocked by:** 07, 09

**Status:** ready-for-agent

- [ ] Where the endpoint's list says which levels a model has, only those are offered: the Anthropic style's capabilities, and the fields of OpenRouter and Mistral where present
- [ ] Where it says nothing, the choices are "Provider default", low, medium and high
- [ ] A level the endpoint refuses fails the image test with the endpoint's error, and the reader's failure of a scan carries the same error (a reader test)
- [ ] Choosing another model keeps the level when the new model has it, and goes back to "Provider default" when it has not
- [ ] The cap is 16,000 until changed; a value that is no whole number above zero is refused where it is typed
- [ ] A line of the extra headers that is not `name: value` is refused where it is typed, with the line named
- [ ] A refused cap or header line is not saved: the stored value stays, and the reason shows under the field as a `FieldError`
- [ ] The extra headers typed here reach the list of models, the image test and a scan. The request builders of tickets 03 and 09 already apply them; this ticket adds no code there
- [ ] A change of the effort level, the cap or the extra headers clears no test
- [ ] Advanced settings are folded when the dialog opens, and open when one of them differs from its default
- [ ] Tests cover the levels read from each kind of list, and the page: each field saved, a refused value, the level kept or reset on another model
