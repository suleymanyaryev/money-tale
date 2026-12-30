---
name: github-issues
description: Writing GitHub issues with `gh issue create`. Use when the user asks for an issue on GitHub; every other issue or ticket goes under `.scratch/` as docs/agents/issue-tracker.md describes.
---

An issue is read later by someone with none of this chat. It carries the **what** and the **why**; the how belongs to whoever builds it. The test for every line: it stays true whichever way the change is built. Create it with `gh`, never a `.scratch/` file, because the user asked for GitHub.

1. **Ground it.** Read the code the request touches (the feature in `src/features/<name>`, its entity file in `src/db`) to learn how the app behaves today, the rules for it in `docs/planning/feature-scope.md`, and `gh issue list --state all` for related issues. Check `docs/milestones/` too: a later milestone may already deliver the request. Every claim about today's behaviour is something you read, with its file path.
2. **Ask about the what and the why.** When the request leaves unclear what the user should see or why they want it, ask the user, all questions at once as one numbered list, with a recommended default for each. A question about how to build it (which table, which approach, which library) goes straight under _Open questions_, unasked. The step is done when you can write _Summary_, _Why_ and _What should happen_ without guessing; what the user leaves unanswered goes under _Open questions_ too.
3. **Write the body** in two parts, as `docs/agents/writing-for-people.md` says: a short top for people, then a closed "For agents" block. Drop a section that has nothing to say.

   The top, about 20 lines:
   - **Summary**: one or two sentences, the change as the user would say it.
   - **Why**: what the user can't do today, or what goes wrong, in their words where they gave them.
   - **What should happen**: what the user sees and does, one short bullet per page or case. A constraint the user stated themselves ("never converted automatically") belongs here, marked as theirs.
   - **Open questions**: one or two lines each: the question and the options seen so far, with none chosen.

   The "For agents" block:
   - **Today**: how the app behaves now (with file paths), and links to related issues (`#N`) and the milestone it belongs to.
   - **Acceptance criteria**: `- [ ]` lines, each something a person can observe in the running app. Walk each one through the code as it is today: a criterion whose starting state cannot happen (text that is already entered, a field that is never shown) is rewritten.
4. **Title.** Short, no prefix, no trailing period, in the app's words from `GLOSSARY.md`. Name the thing and the change ("Wallets: archive a wallet and bring it back"); put a key in the title when the key is the point.
5. **Label.** Pick from `gh label list`: `enhancement` for new behaviour, `bug` for broken behaviour, `documentation` for docs, `accessibility` for a barrier to using the app.
6. **Create.** Write the body to a file in the scratchpad, run `gh issue create --title ... --label ... --body-file <file>`, then delete the file. One issue per request unless the user asks to merge or split.
7. **Report** each issue as its link with a line on what it asks, then every open question left in it, and any issue, product rule or milestone it clashes with.
