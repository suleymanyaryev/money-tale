---
name: github-prs
description: Opening or updating a GitHub pull request with `gh`, from checks to push to report. Use when about to open a PR, or when writing only its body.
---

A PR is read by a reviewer with none of this chat. Its top says what changed and why, in casual everyday words, and what the reviewer still has to look at. The proof for each acceptance criterion sits below it, for agents. The diff carries the how. Go through the steps in order.

1. **Ground it.** Read these four things:
   - The source of the work: the GitHub issue (`gh issue view N --json title,body,labels`) when there is one, and the milestone file in `docs/milestones/` when the branch delivers a milestone.
   - The branch: `git log main..HEAD`, `git status` and its upstream.
   - The spec and tickets under `.scratch/<feature>/`: each ticket's `Status:` line, its unticked boxes, and its comments on what was not fixed.
   - Any PR the branch already has: `gh pr list --head <branch>`. If there is one, update it with `gh pr edit` rather than opening a second.

   The acceptance criteria come from the issue; without one, from the milestone's _Done when_ list together with "Every milestone is done only when" in `docs/milestones/README.md`; without a milestone, from the spec and tickets. The step is done when every criterion is either backed by a commit and its test, or written down as an open item, and every open question in the source is marked as settled by the branch or still open.

2. **Checks.** On a clean tree, run `pnpm check`, unless it already passed on this exact commit. Add `pnpm build && pnpm e2e` when the change needs a real browser (AGENTS.md "Tests"). Fix a failure on the branch before opening the PR; never open a PR on a red check.
3. **Write the body** in two parts, as `docs/agents/writing-for-people.md` says: a short top for people, then a closed "For agents" block. Drop a part that has nothing to say.

   The top, about 15 lines:
   - **`Closes #N`**: the first line, for each GitHub issue the branch finishes.
   - **Why**: one or two sentences, with no heading, on what was wrong or missing.
   - **What you'll notice**: one short bullet per change someone using the app would see. Everything nobody sees (refactors, tooling, docs) shares one last bullet.
   - **Please check**: only what needs the user's answer or a try by hand: each open question with the way the branch went, each criterion that is not met, and each place the branch left the spec.
   - **Checks**: one line, such as "Checks: all green (check, e2e)".
   - The screenshots of step 4.

   The "For agents" block:
   - **Changes**: one bold group per part of the issue or spec, naming the feature folder or file a reviewer should open. Name every table and column the branch releases. End with the docs that changed, and a line pointing to `.scratch/<feature>/` when the branch has a spec.
   - **Acceptance criteria**: the source's own list, with each line's wording kept. Tick a line `- [x]` and name the test that proves it. Leave a line `- [ ]` with its reason.
   - **Notes**: decisions already accepted, every lint rule the branch disables, and one line per command from step 2 with its counts (`pnpm check -> pass`).
4. **Visual evidence.** When the look or a flow changes, capture screenshots with the `playwright-cli` skill and attach them, one per theme when the theme matters. Its `references/pr-attachments.md` says how to attach.
5. **Title.** Name the main change in the app's words from `GLOSSARY.md`, in about 60 characters, like an issue title ("Wallets, currencies and rates"). The smaller changes stay in the body. No commit prefix and no trailing period.
6. **Create.** Write the body to a file in the scratchpad. Run `git push -u origin <branch>`, then `gh pr create --base main --head <branch> --title ... --body-file <file>`, adding `--attach` for each screenshot. Delete the body file and the screenshots afterwards. Open the PR as ready for review unless the user asks for a draft.
7. **Report.** Give the PR link, one line per check command, and every item under "Please check". When one of those items needs the user to act, offer to mark the PR as a draft.
