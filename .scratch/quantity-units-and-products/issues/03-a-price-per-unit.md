# 03: A price per unit with `*`

**What to build:** At the bazaar the seller names a price per kilogram. `*` in front of the amount means a price per unit, and the app multiplies it by the quantity: `potato x1.21 kg *9.62` stores 11.64. Only the amount is stored, never the price per unit.

Spec: `../spec.md` (Measures and quantities: the amount from a price per unit; The quick-line reader: Price-per-unit amount; user stories 23 to 31).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] `potato x1.21 kg *9.62` stores an amount of 11.64 and a quantity of 1.21 kg (a done-when line)
- [ ] The amount is quantity in thousandths times price in minor units, divided by 1000 and rounded half away from zero, in integers only; the function is in the shared module and built test-first with halves, tiny and large values
- [ ] `*` works before or after the quantity on the line, and a sum after `*` is summed first
- [ ] `*` with no quantity on the line is unreadable, with the reason
- [ ] With `x2 pack (40 item) *150` the price is of one pack: 300 is stored
- [ ] `-10%` and `was:` act on the amount worked out
- [ ] "Reads as" shows the amount worked out and how (`1.21 × 9.62`)
- [ ] The write-back of a saved transaction never contains `*`
- [ ] Every example receipt line of the feature scope reads as written, except the `!refund` one and those that name a product (ticket 07)
