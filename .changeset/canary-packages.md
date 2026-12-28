---
"kolamui": patch
---

A canary of the CLI installs `@kolamui/motion`, `@kolamui/icons` and Kolam's other packages from the same canary. It used to install the last stable release, which could lack what the newest components import, so a new app didn't build.
