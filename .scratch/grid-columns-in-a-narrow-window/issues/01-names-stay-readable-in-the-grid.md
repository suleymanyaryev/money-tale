# 01: Names stay readable in the grid of a narrow window

**What to build:** In a window 1280 wide, the grid of entered lines shows who and which wallet. Today the People and Wallet cells shrink to "@…" and "c…" while the empty item columns keep their width, and amounts in the millions are cut in Amount and Stored.

Found by the UI check of milestone 9 on 2026-12-23. Ordinary rows are squeezed the same way; it hurts a debt row more, because the person is what identifies it. The day card beside the grid does show the name. How the columns share the width is a design question for the whole grid, so it was left out of milestone 9.

**Blocked by:** None (can start immediately)

**Status:** needs-triage

- [ ] At 1280, a person's and a wallet's name of usual length can be read in the grid, in a debt row and in an ordinary row
- [ ] An amount in the millions is not cut in Amount or Stored
- [ ] The narrow grid with folded columns still works
