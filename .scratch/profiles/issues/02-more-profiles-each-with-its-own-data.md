# 02: More profiles, each with its own data

**What to build:** on the **Profile choice**, "New profile" makes another **Profile** by name. It opens as a new app, and nothing entered in it shows in any other profile. Two tabs can have two different profiles open. The profile opened last has the focus the next time.

Spec: `../spec.md` (Part 1: The list of profiles; New profile; user stories 2, 13 to 15, 22, 23, 31, 32, 34). Sketches: `../sketches.html`, A and E.

**Blocked by:** 01

**Status:** resolved

- [x] "New profile" under the list opens the new profile screen with an empty name and a "Cancel" that goes back to the list
- [x] A name that another profile has is refused with "There is already a profile with this name", whatever its capital letters or outer spaces: with "Main" on the device, "main " is refused
- [x] The new profile opens on the first start question, and after "Continue with TMT" it has no wallets
- [x] A wallet added in one profile does not show in another, in the same tab after choosing again and in a second tab
- [x] Two tabs hold two different profiles at once, and a transaction added in one does not show in the other
- [x] The theme and the sidebar fold set in one profile are not changed by setting them in another
- [x] The profile opened last has the focus on the profile choice, in a new tab too
- [x] The pure rule for a taken name is built test-first: other capitals, outer spaces, an exact match
- [x] An end-to-end test covers: create a second profile, add a wallet, see that the first profile lacks it, and hold both open in two tabs

## Answer

- "New profile" under the list opens the new profile screen with an empty name and "Cancel". The page keeps that it is adding; the address does not change.
- `checkNewProfileForm` takes the names of the other profiles and refuses one of them, without regard to capital letters or outer spaces.
- A profile's own theme now applies as soon as its database is open (`src/app/database-gate.tsx`), not only once the app shell is there. Before, the first start question of a new profile kept the theme that was last used on the device.
- Until the database is open, a page has the theme last used on the device, which can be another profile's: there is one copy in `localStorage`, as the spec says.
- A restore still reloads the tabs of every profile; ticket 03 has that.
