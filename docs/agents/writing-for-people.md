# Writing for people

For GitHub issues, pull requests, commit messages, reports to the user, and the summary at the top of a spec or ticket in `.scratch/`. A person reads these first, skimming, with none of the chat.

## How to write

- **Start with what changed**, the way someone using the app would notice it.
- **Write like you'd tell a teammate.** Casual, everyday English, short sentences, "you" and "can't" are fine.
- **One line per point.** If a bullet needs a second sentence, the second sentence probably belongs under "For agents".
- **Keep it short.** Aim for about 15 lines in a pull request and 20 in an issue, before the "For agents" part. A commit subject fits in about 70 characters and names the main change only; the rest goes in the commit body.
- **Use the app's own names** from `GLOSSARY.md` for things on screen (Wallets, Merge into, the palette).

## Everyday words

| Write | Rather than |
| --- | --- |
| greyed out, disabled | dimmed |
| shows an error, blocks it | refuses |
| like before, same as now | as today, as before |
| is, sits | stands |
| you can't delete it | a Delete that is not allowed |
| works from any page | is usable from every page |
| flaky test | a test that fails now and then |
| not decided yet | is not settled |
| nothing visible changed | nothing to see |

## For agents

Everything only an agent or a careful reviewer needs goes in one part at the end:

- File paths, function names, tables and columns.
- The full list of acceptance criteria with the test for each.
- Spec and ticket paths, exact commands with their counts, lint rules that were disabled.
- Decisions already made that need no answer.

On GitHub, wrap it so it is closed by default, with an empty line after the opening tag so the markdown inside still renders:

```markdown
<details>
<summary>For agents</summary>

...

</details>
```

In a `.scratch/` file, use a `## For agents` heading. The writing there can be as exact and as long as the work needs.

## Example

The top of a pull request:

```markdown
Closes #92

Small fixes where features did the same thing in different ways.

**What you'll notice**

- Delete is greyed out when you can't delete something, and says why.
- "New wallet" works from any page.
- The palette no longer shows commands that do nothing.

**Please check**

- Items that already have `_` in the name can't be saved until renamed. OK?

Checks: all green (check, e2e, webkit).
```
