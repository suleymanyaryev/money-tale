# 08: The Sync section of Settings

Type: prototype
Status: open
Blocked by: 07

Settings gets a Sync section: the relay address and secret with a Test button, Start sync, Join, the join code, and a live status. This shows how it looks before it is specified.

## Question

How do setup, joining, the status and the errors look, on a laptop and at phone width?

## For agents

- Show the choices as options to pick from. The scanning endpoint in Settings is the nearest pattern, with its tests.
- States to cover: sync off, testing, test failed (each reason), syncing, relay unreachable, changes waiting, joining with its question, the join code shown as text and QR, stop sync.
- Light and dark, phone width, and Back.
- Build and run it in a subagent (`prototype` skill).
