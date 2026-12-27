# 02: More profiles, each with its own data

**What to build:** on the **Profile choice**, "New profile" makes another **Profile** by name. It opens as a new app, and nothing entered in it shows in any other profile. Two tabs can have two different profiles open. The profile opened last has the focus the next time.

Spec: `../spec.md` (Part 1: The list of profiles; New profile; user stories 2, 13 to 15, 22, 23, 31, 32, 34). Sketches: `../sketches.html`, A and E.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] "New profile" under the list opens the new profile screen with an empty name and a "Cancel" that goes back to the list
- [ ] A name that another profile has is refused with "There is already a profile with this name", whatever its capital letters or outer spaces: with "Main" on the device, "main " is refused
- [ ] The new profile opens on the first start question, and after "Continue with TMT" it has no wallets
- [ ] A wallet added in one profile does not show in another, in the same tab after choosing again and in a second tab
- [ ] Two tabs hold two different profiles at once, and a transaction added in one does not show in the other
- [ ] The theme and the sidebar fold set in one profile are not changed by setting them in another
- [ ] The profile opened last has the focus on the profile choice, in a new tab too
- [ ] The pure rule for a taken name is built test-first: other capitals, outer spaces, an exact match
- [ ] An end-to-end test covers: create a second profile, add a wallet, see that the first profile lacks it, and hold both open in two tabs
