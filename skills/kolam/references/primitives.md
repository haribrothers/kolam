# Base UI or Radix

Kolam components run on one of two headless libraries. `kolam.json` `primitives` picks it for the whole project, and `kolam add` installs each component's file for that library. Components look and behave the same either way; only the code underneath and a few props differ.

|                           | Base UI (`base-ui`)           | Radix (`radix`)                  |
| ------------------------- | ----------------------------- | -------------------------------- |
| Package                   | `@base-ui/react`              | `radix-ui`                       |
| Render as another element | `render={<a href="/docs" />}` | `asChild` with one child element |
| When to pick it           | New projects; the default     | Projects that already use Radix  |

Rules:

- Use the props of the project's primitives. In a Base UI project write `<Button render={<a href="/pricing" />}>Pricing</Button>`; in a Radix project write `<Button asChild><a href="/pricing">Pricing</a></Button>`.
- Don't import the other library, and don't add components from it by hand.
- Some items exist only for Base UI. In a Radix project the CLI installs their Base UI file and says so; that is expected.
- To move the whole project, run `npx kolamui migrate primitives --to radix` or `--to base-ui`. It rewrites the installed components and installs the packages the other library needs.
