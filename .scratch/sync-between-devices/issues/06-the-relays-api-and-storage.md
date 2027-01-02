# 06: The relay's API and storage

Type: grilling
Status: open
Blocked by: 03

The **Relay** takes encrypted files in and hands them out, over plain HTTP. This pins its requests and what it keeps on disk.

## Question

Which requests does the relay answer, how does it number and store what it gets, and what does it refuse?

## For agents

To settle:

- The requests: test, make a sync group, post a change, get the changes after a number, post and get a snapshot.
- Numbering: one counter per sync group, and what a device gets back after a post.
- The relay secret: where it travels, and what the relay answers without it.
- Devices: whether the relay knows them at all in the first version.
- What the relay can see without the key (which sync group, when, how big) and whether that is fine.
- Limits: body size, how many groups, a full disk.
- A post that arrives twice, and an upload cut off in the middle.
- The version the Test button checks, and how an old app meets a new relay.
- Storage on disk, from the research, and the relay's config file.
- CORS: the origins of the web app and the desktop app.
- The words **Relay**, **Sync group** and **Relay secret** go into `GLOSSARY.md`.
