---
"kolamui": minor
---

Add `kolam theme set`: change a theme's accent, neutral greys, primary style, radius or fonts with `key=value` pairs, such as `kolam theme set accent=#2F6FB0 neutral=slate`. Every colour is rebuilt from them and checked for contrast, the theme block in your CSS file is rewritten (backed up first, and a hand-edited block is shown before it's replaced), missing font packages are installed, and the settings are kept in `kolam.json` so later calls change only what they name.
