# A profile is its own file, and the app stretches the password

Each **Profile** is a separate database file, and one page load opens at most one of them: choosing a profile and **Exit** both reload the page. The list of profiles is kept in the browser's `localStorage`, outside every database, because it has to be read before any file is open. For a profile with a password, the app stretches the password itself with a random salt per profile, checks it against a value in that list, and hands the result to the database as its key. The same key protects the **Protected backup**.

## Considered Options

- One database with a profile column on every row. Rejected: profiles share nothing, a password must encrypt one profile and not another, and deleting a profile becomes deleting three files.
- Swapping the open database inside a running page. Rejected: the database is a module-level value used by every file in `src/db`, and about 27 stores keep state of the open data. A reload empties all of it with no code.
- Giving the password straight to the cipher. Rejected after a run in Chrome and WebKit: the installed build wrote an all-zero salt into every file, so one password gave one key everywhere, and it stretches with only 64,007 rounds. A wrong password also took two seconds to fail, with a different message in each browser.
- Keeping the list of profiles in a database of its own. Rejected: one small entry does not need a second SQLite file and worker on the first screen.

## Consequences

- The salt, the number of rounds and the way the key is made can never change for an existing profile or backup: a change locks the data. A new way needs a version beside the salt, and the old way kept for reading.
- `money-tale.db` stays the file of the profile made from data entered before profiles existed. It is never renamed.
- A tab keeps its open profile and key in `sessionStorage`, so a tab the browser reopens or duplicates comes back unlocked. **Exit** is the sure way to lock.
- Files can be removed while an idle tab still has the profile open, so deleting a profile first makes every tab exit it.
