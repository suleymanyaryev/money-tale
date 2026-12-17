# 8. Receipt scanning

**Goal:** a receipt photo becomes checked transactions with little typing.

## Scope

- Photo from the phone camera or a file
- Online reading by an AI model, using your own API key stored on the device
- Receipts in Turkmen and Russian, with the printed text kept as it is
- A check screen: receipt on one side, editable lines on the other, unsure lines marked
- Remembering "this text at this shop is this product or tag" after one confirmation
- Comparing the sum of the lines with the printed total
- Saving each line as its own transaction, joined by a receipt link
- Photos taken offline wait in a queue

## Not included

- Reading receipts offline
- Learning the layout of each shop's receipts
- Splitting one receipt between two wallets automatically

## Done when

- [ ] A typical grocery receipt can be checked and saved by keyboard
- [ ] A second receipt from the same shop recognises the items confirmed before
- [ ] A difference from the printed total is shown before saving
- [ ] Nothing is saved without your confirmation
- [ ] Without a key or connection, the app explains why and keeps the photo
- [ ] The API key is never included in backups

## Check early

- **Quality:** test about ten of your real receipts with two or three models before building the screens.
- **Direct calls:** confirm the chosen provider allows calls from a browser, since there is no backend.
- **Privacy and cost:** the photo is sent to the provider. Say this on the settings page, with the approximate cost per receipt.
