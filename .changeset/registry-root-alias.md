---
"@kolamui/registry": patch
---

Items install into the right folders in projects whose import alias points at the project root (`"@/*": ["./*"]`), and the error codes include `E_SOURCE_NOT_ALLOWED` for agent installs from sources a project doesn't allow.
