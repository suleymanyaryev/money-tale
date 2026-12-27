---
name: github-prs
description: Opening or updating a GitHub pull request with `gh`, from checks to push to report. Use when about to open a PR; for only the text of a PR body, use the `pr` skill.
---

A PR is read by a reviewer with none of this chat. It says what changed and why in the user's words, shows that each acceptance criterion is met, and lists what is still open. The diff carries the how. The body follows step 3 here, not the `pr` skill's template. Go through the steps in order.

1. **Ground it.** Read these four things:
   - The source of the work: the GitHub issue (`gh issue view N --json title,body,labels`) when there is one, and the milestone file in `docs/milestones/` when the branch delivers a milestone.
   - The branch: `git log main..HEAD`, `git status` and its upstream.
   - The spec and tickets under `.scratch/<feature>/`: each ticket's `Status:` line, its unticked boxes, and its comments on what was not fixed.
   - Any PR the branch already has: `gh pr list --head <branch>`. If there is one, update it with `gh pr edit` rather than opening a second.

   The acceptance criteria come from the issue; without one, from the milestone's _Done when_ list together with "Every milestone is done only when" in `docs/milestones/README.md`; without a milestone, from the spec and tickets. The step is done when every criterion is either backed by a commit and its test, or written down as an open item, and every open question in the source is marked as settled by the branch or still open.

2. **Checks.** On a clean tree, run `pnpm check`, unless it already passed on this exact commit. Add `pnpm build && pnpm e2e` when the change needs a real browser (AGENTS.md "Tests"). Fix a failure on the branch before opening the PR; never open a PR on a red check.
3. **Write the body** in these sections, in this order. Drop a section only when it has nothing to say.
   - **`Closes #N`**: the first line, for each GitHub issue the branch finishes.
   - **Why**: one or two sentences on the need the change answers, taken from the issue's _Why_, the milestone's _Goal_ or the spec's problem.
   - **What changes**: one bold group per part of the issue or spec. Each bullet is one change in user terms, naming the feature folder or file a reviewer should open. Name every table and column the branch releases. End with the docs that changed, and a line pointing to `.scratch/<feature>/` when the branch has a spec.
   - **Acceptance criteria**: the source's own list, with each line's wording kept. Tick a line `- [x]` and name the test that proves it. Leave a line `- [ ]` with its reason.
   - **Open for review**: what the user still has to do, each open question with the way the branch went and the reason, decisions the work left to them, known deviations from the spec with their reason, and every lint rule the branch disables.
   - **Checks**: one line per command from step 2 (`pnpm check -> pass`).
4. **Visual evidence.** When the look or a flow changes, load the `playwright-cli` skill with the Skill tool, capture screenshots with it and attach them, one per theme when the theme matters. How to attach is in `references/pr-attachments.md` under the base directory that the skill prints, which may be outside this repo.
5. **Title.** Name the change in the app's words from `GLOSSARY.md`, like an issue title ("Wallets, currencies and rates"). No commit prefix and no trailing period.
6. **Create.** Write the body to a file in the scratchpad. Run `git push -u origin <branch>`, then `gh pr create --base main --head <branch> --title ... --body-file <file>`, adding `--attach` for each screenshot. Delete the body file and the screenshots afterwards. Open the PR as ready for review unless the user asks for a draft.
7. **Report.** Give the PR link, one line per check command, and every item under "Open for review". When one of those items needs the user to act, offer to mark the PR as a draft.
