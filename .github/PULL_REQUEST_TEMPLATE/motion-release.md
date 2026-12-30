<!-- For a pull request that moves motion-library items from internal to preview, or turns them stable.
     Open it with ?template=motion-release.md at the end of the new pull request's address. -->

## Summary

## Motion items tested by hand

One row for each item that leaves `internal`. Write what you tested it with, not only "yes": CI fails while a cell is empty. To change it later, edit this text and run the "Motion release" job again.

- **Safari** and **Firefox**: the version and the system. Look at the item moving, in light and dark, and with reduced motion on.
- **Phone**: the model and the system of a real phone. Scroll past the item and press it. For the preview, an item that isn't in `heavyItems` (`scripts/checks/check-motion-release.mjs`) may use the iPhone simulator: write "iPhone simulator" with its model and system. Before an item turns stable, it needs a row with a real phone.
- **Compared**: who compared it side by side with the nearest similar item elsewhere, and what they found. It should look and move at least as well.

| Item | Safari | Firefox | Phone | Compared |
| ---- | ------ | ------- | ----- | -------- |
|      |        |         |       |          |
