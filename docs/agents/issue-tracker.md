# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

The exception is the GitHub milestone `v1`, with one issue per file in `docs/milestones/`. Those issues only track status. The plan and its checkboxes stay in the files, and smaller tickets stay in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- A spec and a ticket start with a few lines for people, written as `docs/agents/writing-for-people.md` says: what will change and why. The rest is for agents and can be as exact as the work needs
- Triage state is recorded as a `Status:` line near the top of each issue file
- `Status: parked` is for a fault too rare to work on now. The line under it says when it was parked, why, what brings it back, and the GitHub issue that lists it
- Each acceptance criterion, also one that says "as today" or "unchanged", is walked through the code as it is today before the ticket is saved; one whose starting state cannot happen is rewritten
- For a criterion that says "every", "all" or "no", search the code first, SQL too. Each hit is changed by a ticket or named there as staying
- Before the tickets are saved, each user story and each sentence of the spec's "Implementation Decisions" is matched to a criterion of a ticket, or named under "Out of Scope". One that applies to several parts ("a chart …") is a criterion of each part's ticket
- A ticket that adds a lint rule holds its selector, files and message, so approving the tickets approves the rule
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## Before writing a spec

Search GitHub for an open issue on the same work (`gh issue list`). When there is one, name it in the spec and take over its acceptance criteria and open questions: each is met by a ticket, or is under "Out of Scope" with its reason. The pull request closes that issue and answers its list.

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## When a skill says "resolve" or "close" a ticket

Set `Status: resolved`, tick the acceptance criteria that hold, and say what was built under an `## Answer` heading.

Tickets built in parallel do not see each other's code. After the last merge, check every criterion that says "every", "all" or "no" again, against the whole merged branch, before resolving its ticket. A box of a milestone is ticked after its whole sentence was followed in the code, for each part it covers, not from the answers of the tickets.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `.scratch/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then add a context pointer (gist + link) under the `## Decisions so far` heading in `map.md`.
