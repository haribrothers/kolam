# Site content

Everything the site renders from files lives here. Pages are MDX, compiled by Fumadocs
(`fumadocs-mdx`, declared in `src/lib/source.ts`).

| Folder or file | Becomes                                            |
| -------------- | -------------------------------------------------- |
| `docs/`        | `/docs/…`, the sidebar, search and `/llms.txt`     |
| `legal/`       | `/legal/terms`, `/legal/privacy`, `/legal/licence` |
| `changelog/`   | `/changelog` and its feed, `/changelog/rss.xml`    |
| `roadmap.json` | `/roadmap`                                         |
| `showcase/`    | `/showcase`                                        |

## Add a release to the changelog

One file per release, `changelog/<version>.mdx`. Everything the page and the feed show is in the
frontmatter; leave the body empty.

```mdx
---
version: 0.2.0
date: "2026-12-01"
title: Toast rewrite
entries:
  - type: breaking
    area: components
    text: Toast moves to a `Toaster` provider with stacking and swipe to dismiss.
  - type: fixed
    area: cli
    text: "`kolam add` no longer overwrites an edited `utils.ts`."
breaking: Run `npx kolamui update toast` — your local edits are kept and conflicts are marked.
---
```

- `version` is semver and `date` is `YYYY-MM-DD`. Releases are listed newest first.
- `type` is `new`, `improved`, `fixed` or `breaking`. `area` is `components`, `blocks`, `cli`,
  `studio` or `figma`; an area gets its filter chip once a release has an entry in it.
- `text` is one sentence. Backticks make code and `[text](/docs/…)` makes a link; nothing else is
  formatted.
- A release with a `breaking` entry needs `breaking`: what to run or change, shown in the callout
  after "Breaking change". The build fails without it.
- The feed holds the latest 50 releases. Each release's address is `/changelog#v<version>`.

`/system/changelog-states` (staging only) shows the page with sample releases.

## Change the roadmap

`roadmap.json` lists `items`, each with a `title`, an `area` (the small label, such as "Studio")
and a `column`: `now`, `next` or `later`. Items keep their order in the file. An optional `href`
links the item to a page of this site.

The roadmap may name features that haven't shipped, but until pricing is public it names no plan
and no price: write a paid feature as the feature it is ("Kolam Studio theme editor"). The build
check fails on a plan name or a price, and on an `href` to a page the build doesn't publish.

## Add a site to the showcase

Sites are submitted with the "Submit a site for the showcase" issue form
(`.github/ISSUE_TEMPLATE/showcase.yml`). Nothing is listed without review. To approve one:

1. Save its screenshot as `apps/site/public/showcase/<slug>.webp`, 1280 × 800 px.
2. Add `showcase/<slug>.json`:

   ```json
   {
     "name": "Site name",
     "url": "https://…",
     "category": "dashboard",
     "theme": "Peacock",
     "image": "/showcase/<slug>.webp"
   }
   ```

   `category` is `marketing`, `dashboard`, `ecommerce`, `ai` or `docs`. `theme` is the theme's
   display name.

The site appears after the next deploy. To remove a site, delete its two files. The footer links
the showcase once six sites are listed. `/system/showcase-states` (staging only) shows the page
with sample sites.

## Themes gallery

`/themes` has no content file: it lists the theme items of the registry the build serves
(`/r/themes/<id>.json`), so an `internal` theme shows only on staging and a `preview` theme
carries the Preview badge. Descriptions come from the built-in themes in `@kolamui/tokens`. Paid
themes are listed from registry index entries that carry `pro: true`, `meta.thumbnail`,
`meta.swatches` and `meta.modes`, and only once pricing is public; their tokens never reach the
page. `/system/themes-states` (staging only) shows the gallery as it looks then.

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

- `<Cards columns={2|3}>` with `<Card title href description />`: linked cards. Without `href` a
  card is a note; its text can be the card's content instead of `description`, and `command`
  shows the command it is about.
- `<WhenShipped phase={n}>…</WhenShipped>`: content left out until phase `n` ships. Never put a
  heading inside it (the outline would list it); the build check refuses that.
  `<UntilShipped phase={n}>` is the opposite, for wording a later phase replaces.
- `<Callout tone="accent|info|warning" title="…">`: a note; see below.
- `<Columns>` puts two blocks side by side from 768 px; `<Labelled label="…">` gives a block in it
  a small heading, and `<Column>` stacks several blocks in one column.
- The Looks page's sections, generated from the look data in `@kolamui/tokens`: `<LooksIntro />`,
  `<LookCards />`, `<LookTokens />`, `<GlassEffects />` and `<LooksBand />`.
- Markdown tables render as the library's `Table`.

The CLI and registry pages have their own components in `src/components/docs/cli/` (`mdx.tsx`
lists them, `markdown.tsx` holds their Markdown forms). They read the CLI's own definitions from
`kolamui/reference.json`, which the CLI build writes, so commands, flags, prompts, MCP tools and
agent setups are never hand-copied:

- `<InitReplay />`, then `<InitFlags>` with `<InitFlag flag example>` rows and `<InitNote>`: the
  `kolam init` replay and its All flags table.
- `<KolamJsonExample />`, `<KolamJsonOptions />`: the `kolam.json` page, from the schema.
- `<GeneratedCliReference />`, `<GeneratedShadcnMap table="variables|components" />`: expanded
  into headings and tables when the page compiles (`src/lib/remark-generated.ts`).
- `<RegistryStarter />`, `<StarterComponent />`, `<StarterManifestEntry />`, `<DevPreview />`,
  `<ItemTypes />`, `<PublishManifest />`, `<PublishBuild />`: the registry author pages.
- `<VariantPicker />`, `<ThemeSwitchSample />`: the "Build on Kolam" previews.
- `<MergeViewPicture alt caption />`, `<KeyHints hints />`: the merge view, drawn by the CLI.
- `<McpClients />`, `<McpTools />`, `<AgentSkillInstall />`, `<AgentExample request>` with
  `<ToolStep tool summary timing input output />`: the "AI & MCP" page.
- `<LicenceFileLink />`: the button to the repository's `LICENSE` file.
- `<FrameworkGuide>…</FrameworkGuide>`: framework tabs over a guide (one per framework `kolam init`
  detects, then Manual). Inside it, `<Framework id="next vite">…</Framework>` shows content for
  those frameworks only; the chosen framework is remembered across pages. Keep headings outside
  `<Framework>` so the outline lists each step once.
- `<InitTerminal />`, `<ComponentsFolder />`, `<UseIt />`, `<ManualSetup />`: the installation
  guide's per-framework parts, rendered from the real `kolam init --yes` output that
  `scripts/init-output.ts` records before every build (never hand-copied).
- `<Callout>…</Callout>`: an accent note, such as the Radix callout.
- `<TokenReference />` and `<ThemeBlockCode />`: the token tables from `@kolamui/tokens` and the
  theme block exactly as init writes it.
- `<AiDocsFiles />` and `<CopyPromptSample />`: the "Docs for any AI tool" previews and the copy
  buttons' explanation.

Add a component there when a page needs one, built from `packages/ui` and the tokens, and give it a
Markdown form in `src/components/docs/markdown-components.tsx` (see below).

Every code sample and command goes through the docs code block (`src/components/docs/code-block.tsx`),
with Copy inside the block: give each fence its language. A `bash`, `sh` or `shell` fence is a
terminal block: each command line gets the `$ ` prompt, and Copy copies only those lines, without
the prompt. Never draw a `<pre>` or a copy button of your own; `us-site-11-sweep` fails when a docs
page does.

`full: true` in the frontmatter makes a page full width with no outline column, for wide tables
such as the token reference. `wide: true` keeps the outline and widens the text column, for pages
with side-by-side blocks and tables.

## Markdown, llms.txt and search

Every docs page is also served as Markdown at `/docs/<slug>.md` (and `/docs.md`), behind its "Copy
page as Markdown" button, and in `/llms-full.txt`; `/llms.txt` lists each page's `.md` with its
`description`, then every component. Component pages (`/docs/components/<name>.md`) use the item
Markdown the registry build writes next to the item, or its summary and install command until it
does. All of it is built at build time from the pages and items the build publishes.

An MDX component that isn't plain text needs a Markdown form: a server component in
`markdown-components.tsx` that calls `asMarkdown()` and returns its content as Markdown (all
framework tabs, every token group, the whole code). Without one, the Markdown shows its JSX.

Search (⌘K) is an Orama index built at build time (`/api/search`) and searched in the browser. It
finds components (titles, names and `meta.keywords` from the registry), blocks once phase 4 ships,
and docs pages (titles and headings).

## Pages that aren't content files

A docs URL served by an app route (for example `src/app/(site)/docs/components/page.tsx` for the
component index) is found by the build check automatically, so content can link to it. Site
routes outside the docs, such as `/changelog` or `/themes`, go under `src/app/(site)/` so they get
the site header and footer.

## Component pages

`/docs/components`, every `/docs/components/<name>` page and `/docs/components/shadcn` (the
shadcn/ui coverage table) are generated from the component folders in `packages/ui/src`, never
written by hand. Before each build, `scripts/component-docs.ts` records each component's page data
in `.generated/component-docs.json` (never committed), for the components the served registry
lists: internal ones on staging, released ones on production.

A page shows the item's `title`, `summary`, `meta.category` (its index chip; none means a page but
no card), `meta.keywords` (index filter and search) and `accessibility` from `item.json`, the props
of `<Name>Props` with their JSDoc (common props such as `open` or `disabled` get a standard line
when they have none), and one example per `*.demo.tsx`: `<name>.demo.tsx` is "Default" and
`<name>.<example>.demo.tsx` adds one, ordered by `examples` in `item.json`. The registry build
fails, naming the item, when a summary, an example or the accessibility notes are missing. The same
page as Markdown is the item's `docs`, served as `/r/<name>.md` and `/docs/components/<name>.md`
and copied by "Copy as Markdown".

## The build check

`pnpm --filter @internal/site check:content` runs before every build (`build:next`):

- every build fails on a bad `release` or `phase`, on a heading inside `<WhenShipped>`, on a
  roadmap that isn't valid or names a plan or a price before pricing is public, and on a link from
  the changelog or the roadmap to a page the build leaves out;
- a production build (`KOLAM_SITE_ENV=production`) also fails on a link from a published page to a
  page production leaves out or to a page that doesn't exist, and on any placeholder such as
  `[DATE]` or `[PLACEHOLDER: …]` in a legal page;
- a staging build (the default) only warns about those.

## Legal pages

`legal/<slug>.mdx` with `title`, `description` and `updated` (`YYYY-MM-DD`). Placeholders are fine
while the text is drafted; production can't be built until they are replaced.
