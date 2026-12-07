# kolam.json

`kolam init` writes it at the project root. Read it before you add or style anything, and change it only when the person asks. Only `tailwind.css` is required; every other key has a default.

| Key                      | What it does                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `style`                  | `flat` (default) or `inset`: the layout style components are drawn for.                                                    |
| `primitives`             | `base-ui` (default) or `radix`: the library components install for.                                                        |
| `theme`                  | The built-in theme id, such as `kolam` or `peacock`. Change it with `kolam theme add`.                                     |
| `radius`                 | `none`, `sm`, `md` (default), `lg` or `full`: scales every corner.                                                         |
| `density`                | `compact`, `default` or `comfortable`: control heights.                                                                    |
| `iconLibrary`            | `lucide` (default), `phosphor`, `tabler`, `heroicons`, `remix`, `hugeicons` or `custom`. Use icons from this library only. |
| `rsc`                    | Whether the app uses React Server Components; the CLI adds or removes `"use client"`.                                      |
| `tailwind.css`           | The CSS file that imports Tailwind and holds the theme block.                                                              |
| `tailwind.prefix`        | A Tailwind class prefix the CLI adds on install.                                                                           |
| `aliases.ui`             | Where components go (default `@/components/ui`).                                                                           |
| `aliases.components`     | Where blocks go, under `blocks/<name>` (default `@/components`).                                                           |
| `aliases.lib`            | Where helpers such as `cn()` live (default `@/lib`).                                                                       |
| `aliases.hooks`          | Where hooks go (default `@/hooks`).                                                                                        |
| `registries`             | Other registries by scope, such as `"@acme": "https://acme.dev/r/{name}.json"`.                                            |
| `ai`                     | `false`, or the AI tools this project set up, such as `{ "tools": ["cursor"] }`.                                           |
| `mcp.allowRemoteSources` | When `true`, agents may install from URLs and GitHub sources too. Off by default.                                          |
| `allowPreview`           | When `false`, the CLI refuses items that are still in preview.                                                             |

Import components through the aliases (`@/components/ui/button`), never through relative paths into another app.
