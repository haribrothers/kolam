---
"@kolamui/registry": patch
---

Items install into the right folders when `tsconfig.json` maps an alias to the project root (`"@/*": ["./*"]`, as many Next.js apps do). They used to land in a folder named after the alias.
