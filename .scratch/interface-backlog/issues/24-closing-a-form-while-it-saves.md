# 24: Closing a form while it saves

**Type:** task

**Category:** bug

**Status:** parked

Parked on 2027-01-02, in GitHub #131: it needs a press within the moment a local save takes, and was never reproduced. Back when it happens to someone.

**Blocked by:** None

Found by the review of `.scratch/code-consistency-p2/spec.md` on 2026-12-28, by reading the code. Neither was reproduced. Both are older than that piece, and both need a press within the moment a local save takes.

**What happens**

- **A failure with nowhere to show.** In Count or Settle, press the button and then Escape while the save runs. When the save fails, nothing says so: the reason goes to a form that is gone. The same happens when another wallet is chosen while the wallet form saves.
- **A finished save closes another form.** While Settle saves, open "Forgive the rest". When Settle is done, its parent closes whichever form is open, so Forgive closes, what was typed in it is lost, and the focus goes to the person's name. The rate card does the same: Save, Cancel, "Change rate" again, and the first save closes the new form.

**Open**

- Whether a form can be closed, or another opened, while its save runs. If it cannot, both are gone.
- If it can: whether such a failure goes to the message at the bottom, and how a save closes only its own form.
