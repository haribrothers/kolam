# Site content

Everything the site renders from files lives here. Pages are MDX, compiled by Fumadocs
(`fumadocs-mdx`, declared in `src/lib/source.ts`).

| Folder   | Becomes                                            |
| -------- | -------------------------------------------------- |
| `docs/`  | `/docs/…`, the sidebar, search and `/llms.txt`     |
| `legal/` | `/legal/terms`, `/legal/privacy`, `/legal/licence` |

## Add a docs page

1. Create `docs/<slug>.mdx`, or `docs/<folder>/index.mdx` plus `docs/<folder>/<slug>.mdx` for a
   page with pages nested under it (`cli/index.mdx` is `/docs/cli`, `cli/init.mdx` is
   `/docs/cli/init`).
2. Start it with frontmatter:

   ```mdx
   ---
   title: Merging updates
   description: One sentence. It is the lead under the title and the llms.txt summary.
   release: internal
   ---
   ```

   - `release` is `internal`, `preview` or `stable` (default `stable`). **New pages start
     `internal`**: they are built only on staging. Only a wave release moves them to `preview`
     (badge and banner) or `stable`.
   - `phase: <n>` (optional) leaves the page out of production until that phase ships, such as
     `phase: 10` for the Figma page.
3. Put the slug in the right place of the `pages` list in `docs/meta.json` (or the folder's own
   `meta.json`). The list already names the planned pages in sidebar order, so most pages only need
   their file. `---Name---` starts a sidebar group; `[Text](/docs/…)` is a link that isn't a
   content page, such as "All components".

Headings (`##`, `###`) make the "On this page" outline. Links to other docs pages are written as
`/docs/<slug>`.

## Components in MDX

Defined in `src/components/docs/mdx-components.tsx`:

- `<Cards>` with `<Card title href description />`: linked cards.
- `<WhenShipped phase={n}>…</WhenShipped>`: content left out until phase `n` ships. Never put a
  heading inside it (the outline would list it); the build check refuses that.
- `<LicenceFileLink />`: the button to the repository's `LICENSE` file.

Add a component there when a page needs one, built from `packages/ui` and the tokens.

## Pages that aren't content files

A docs URL served by an app route (for example `src/app/(site)/docs/components/page.tsx` for the
component index) is found by the build check automatically, so content can link to it. Site
routes outside the docs, such as `/changelog` or `/themes`, go under `src/app/(site)/` so they get
the site header and footer.

## The build check

`pnpm --filter @internal/site check:content` runs before every build (`build:next`):

- every build fails on a bad `release` or `phase` and on a heading inside `<WhenShipped>`;
- a production build (`KOLAM_SITE_ENV=production`) also fails on a link from a published page to a
  page production leaves out or to a page that doesn't exist, and on any placeholder such as
  `[DATE]` or `[PLACEHOLDER: …]` in a legal page;
- a staging build (the default) only warns about those.

## Legal pages

`legal/<slug>.mdx` with `title`, `description` and `updated` (`YYYY-MM-DD`). Placeholders are fine
while the text is drafted; production can't be built until they are replaced.
