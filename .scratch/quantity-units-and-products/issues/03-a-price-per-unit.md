# 03: A price per unit with `*`

**What to build:** At the bazaar the seller names a price per kilogram. `*` in front of the amount means a price per unit, and the app multiplies it by the quantity: `potato x1.21 kg *9.62` stores 11.64. Only the amount is stored, never the price per unit.

Spec: `../spec.md` (Measures and quantities: the amount from a price per unit; The quick-line reader: Price-per-unit amount; user stories 23 to 31).

**Blocked by:** 02

**Status:** resolved

- [x] `potato x1.21 kg *9.62` stores an amount of 11.64 and a quantity of 1.21 kg (a done-when line)
- [x] The amount is quantity in thousandths times price in minor units, divided by 1000 and rounded half away from zero, in integers only; the function is in the shared module and built test-first with halves, tiny and large values
- [x] `*` works before or after the quantity on the line, and a sum after `*` is summed first
- [x] `*` with no quantity on the line is unreadable, with the reason
- [x] With `x2 pack (40 item) *150` the price is of one pack: 300 is stored
- [x] `-10%` and `was:` act on the amount worked out
- [x] "Reads as" shows the amount worked out and how (`1.21 × 9.62`)
- [x] The write-back of a saved transaction never contains `*`
- [x] Every example receipt line of the feature scope reads as written, except the `!refund` one and those that name a product (ticket 07)

## Comments

Choices where the spec is silent:

- With `-10%`, "Reads as" shows `10% off` beside Amount and how it was worked out (`1.21 × 9.62`) beside Was, because Was is then the amount worked out.
- `*` with nothing or no number straight after it is unreadable: `Type the price of one unit straight after *, such as *9.62.`
- `*` beside a quantity that is itself unreadable gives both reasons, as a percent beside an unreadable amount does.
- An amount that rounds to zero is refused on saving with "A transaction needs an amount", as a typed `0` is.
- `sleepy newborn` in the example lines is read as an item. The `persil 3kg` line is left to ticket 07.
