# 12: Prove the milestone offline

**What to build:** One end-to-end test proves the milestone in a real browser, offline and by keyboard only, and the planning documents are brought in line with what was built.

Spec: `../spec.md` (Testing Decisions, point 4; Further Notes: Done-when lines, When this ships).

**Blocked by:** 05, 06, 08, 09, 11

**Status:** ready-for-agent

- [ ] One Playwright test, offline and by keyboard only: create a unit and a product from the quick line; enter `potato x1.21 kg *9.62` and a sized pack; restart the browser; type the same item again and see the hint from the earlier line; move the product to another item on the Items page and see the transaction's item change
- [ ] Every box under "Done when" in `docs/milestones/07-quantity-units-and-products.md` is ticked, each backed by a named test
- [ ] The common list of the milestone in `docs/milestones/README.md` is checked
- [ ] The released list of the schema test has `units`, `products` and the five new columns of `transactions`
- [ ] The feature scope says that products are tidied on the Items page and units on the Lists page, that product and item names are unique together, that a size needs a counted unit, that the quantity is three cells with Per unit and Last, and that suggestions open in a popover
- [ ] The architecture document's lines about the items and lists features name products and units, and its shared list has the measures module
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
