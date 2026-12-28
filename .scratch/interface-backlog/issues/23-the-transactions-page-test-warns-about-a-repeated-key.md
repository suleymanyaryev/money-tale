# 23: The transactions page test warns about a repeated key

**Type:** task

**Category:** bug

**Status:** needs-triage

**Blocked by:** None

Found while building `.scratch/code-consistency-p1/spec.md` on 2026-12-28. Older than that piece: commit `577cbb52` prints it as often.

**What happens:** `bun test --isolate src/features/transactions/pages/transactions-page.test.tsx` passes and prints "Encountered two children with the same key, `t1`" 45 times. It is the only React warning of `pnpm test:fast`, and it hides a new one.

**Open**

- Which component draws two rows with one key, and in which tests.
- Whether only the test data causes it (`t1` is the id that several tests give to a new transaction), or the app can also show a row twice, for example while a new row is being written. In that case it is a bug of the app and needs a test of its own.
