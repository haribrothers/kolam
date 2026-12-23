#!/usr/bin/env node
// Every core component adds at most 6 kB (minified and gzipped) to an app on its own, and chart and
// data-table at most 8 kB (NFR-PERF-01). Only its own code counts, with
// any it loads later, such as a shader: React, the primitive libraries, the runtime packages kolam
// init installs in every project (clsx, tailwind-merge, tailwind-variants), other Kolam items it
// imports and other npm packages it declares are left out. The font packages init installs for the theme are loaded by
// the project's CSS, never imported by a component, so they never reach a measured bundle.
// Measures each built item file and each Radix variant from the staging registry with size-limit,
// and the published runtime packages against their own budgets.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuildPlugin from "@size-limit/esbuild";
import filePlugin from "@size-limit/file";
import sizeLimit from "size-limit";

const root = fileURLToPath(new URL("../../", import.meta.url));
const registryDir = path.join(root, "apps/site/public/r-staging");
const limit = 6 * 1024;
// The data components bundle sorting, filtering, virtualisation or chart layout, so they get 8 kB.
const dataComponentLimit = 8 * 1024;
const dataComponents = new Set(["chart", "data-table"]);
// Powder drift draws four kinds of speck in five motions, and loads most of it only when it is
// first in view, so it gets 9 kB.
const ownBudgets = new Map([
  ...[...dataComponents].map((name) => [name, dataComponentLimit]),
  ["powder-drift", 9 * 1024],
  // The run view is a whole screen, not a piece of one, so it gets 7 kB.
  ["tool-run-view", 7 * 1024],
  // Fluid has six looks, each with a shader or a simulation of its own. An app loads only the look
  // it shows, so each is measured with the component by itself.
  ["fluid", 12 * 1024],
  // Pulli relief draws ten marks over five surfaces. An app loads only the surface it shows, so each
  // is measured with the component by itself.
  ["pulli-relief", 9 * 1024],
  // Glyph field has five styles, measured the same way.
  ["glyph-field", 9 * 1024],
  // So are the flowing shaders, which have four to seven styles each.
  ["fabric-flow", 9 * 1024],
  ["kolam-flow", 9 * 1024],
  ["ember-field", 9 * 1024],
  // And the light and colour backgrounds, which have two to five each.
  ["spectrum", 9 * 1024],
  ["glow-orb", 9 * 1024],
  ["scan-sweep", 9 * 1024],
  ["dawn-glow", 9 * 1024],
  ["colour-wash", 9 * 1024],
  // The line, grid, ring and bolt backgrounds too.
  ["light-corridor", 9 * 1024],
  ["ripple-lines", 9 * 1024],
  ["interactive-grid", 9 * 1024],
  ["perspective-grid", 9 * 1024],
  ["lamp-rings", 9 * 1024],
  ["monsoon-bolt", 9 * 1024],
  ["dawn-rays", 9 * 1024],
  ["image-ripple", 9 * 1024],
  ["image-morph", 9 * 1024],
  // The 3D scenes: a model on its stage, a kolam line built as a ribbon, a badge with the strap's
  // cloth and its physics, and particles, which load only the moving ones or the still picture.
  ["model-stage", 8 * 1024],
  ["kolam-3d", 6.5 * 1024],
  ["badge-swing", 12 * 1024],
  ["particle-morph", 12 * 1024],
  ["light-pour", 9 * 1024],
  ["relief-tiles", 9 * 1024],
  // Small feedback moments stay small: a rangoli of SVG petals, a burst of petals, a held button
  // and a swiped row.
  ["rangoli-bloom", 4 * 1024],
  ["petal-burst", 3 * 1024],
  ["hold-to-confirm", 3 * 1024],
  ["swipe-actions", 3 * 1024],
  // Small feedback pieces and controls stay small: each does one thing.
  ["pulli-loader", 2.5 * 1024],
  ["secret-reveal", 2.5 * 1024],
  ["kolam-status", 3 * 1024],
  ["undo-action", 3 * 1024],
  ["icon-toggle", 3 * 1024],
  ["send-flight", 3 * 1024],
  ["dismiss-effect", 3 * 1024],
  ["arc-input", 3.5 * 1024],
  ["dial", 3.5 * 1024],
  ["wheel-picker", 4 * 1024],
  // Foil card draws seven patterns in three finishes and three layouts, with a back and a badge, all
  // as CSS in the component itself. An app loads only the finish it shows, so each is measured with
  // the component by itself.
  ["foil-card", 10 * 1024],
  // Card peel is a corner and a sticker in one, each drawn its own way.
  ["card-peel", 7 * 1024],
  // So do the text effects, which are mostly one thing each: a split headline, a word that
  // changes, a drawn line.
  ["split-reveal", 3.5 * 1024],
  ["scroll-text-reveal", 3 * 1024],
  ["focus-text", 3.5 * 1024],
  ["word-cycle", 3 * 1024],
  ["flap-board", 3.5 * 1024],
  ["colour-flow-text", 2.5 * 1024],
  ["text-trace", 4.5 * 1024],
  ["kolam-underline", 3.5 * 1024],
  ["text-ring", 3 * 1024],
  ["layered-text", 3 * 1024],
  ["variable-text", 4 * 1024],
  // So do the scroll effects, and a row of panels, which are mostly CSS.
  ["expanding-row", 3 * 1024],
  ["scroll-progress", 2 * 1024],
  ["sticky-reveal", 2.5 * 1024],
  ["scroll-cards", 2.5 * 1024],
  ["horizontal-scroll", 2.5 * 1024],
  ["scroll-grow", 3 * 1024],
  ["scroll-tilt", 1.5 * 1024],
  // A rail carries its own dragging, throwing and landing.
  ["cover-rail", 4.5 * 1024],
  ["depth-rail", 4.5 * 1024],
  ["helix-gallery", 5 * 1024],
  // With its dialog, and the stage and the turn that the 3D scenes share.
  ["sphere-gallery", 12 * 1024],
  // The globe carries its own small map of the world.
  ["pulli-globe", 10 * 1024],
  // Text decode has six effects and eight looks. An app loads only the part its effect needs, so
  // each part is measured with the component by itself.
  ["text-decode", 8 * 1024],
  // Navigation: a nav pill has three ways to move, one of them liquid, and a menu overlay three
  // looks that share one menu. A row that a strip covers and a header that hides are smaller.
  ["nav-pill", 8 * 1024],
  ["menu-overlay", 6.5 * 1024],
  ["marquee-menu", 4.5 * 1024],
  ["hide-on-scroll", 1.5 * 1024],
  // An image that comes out of its effect, a trail behind the pointer, and a logo drawn in light
  // load only the style they show, with what all their styles share. The logo's metal and jelly
  // also read its shape, for their relief.
  ["pulli-reveal", 7.5 * 1024],
  ["pulli-trail", 7.5 * 1024],
  ["logo-light", 10 * 1024],
]);
/** An engine `import()` loads; `import("…").Name` only names a type, so it loads nothing. */
const engineImport = /import\("\.\/([\w-]+\.engine)"\)(?!\.[A-Z])/g;
/** What some components load with every one of their engines: a pointer and a clock, a drawn logo. */
const alwaysLoaded = new Map([
  ["pulli-reveal", ["pulli-reveal.engine"]],
  ["pulli-trail", ["pulli-trail.engine"]],
  ["logo-light", ["logo-light.engine", "logo-light-shape.engine"]],
]);
/** The sample shop's items and the templates, and what each may weigh. */
const shopItems = new Map([
  ["mitti-store", 4.25 * 1024],
  ["storefront-01", 6 * 1024],
  // The templates' own code, shared by both frameworks: the blocks they are made of count above.
  ["app-links", 1 * 1024],
  ["store", 4 * 1024],
  ["agent-chat", 2 * 1024],
]);
/** The templates and what the pages of each may weigh together, without the blocks they are made of. */
const templatePages = new Map([
  ["landing", 6 * 1024],
  ["dashboard", 3 * 1024],
  // The blog is written for it, form and drawn covers included, so it gets 7 kB.
  ["blog", 7 * 1024],
]);
/** The engines `import()` names, each loaded only when its part is shown. */
const enginesOf = (source, shared) =>
  [...new Set([...source.matchAll(engineImport)].map((found) => found[1]))].filter(
    (name) => !shared.includes(name),
  );
/** The component as an app that shows only `engine`'s part loads it, the other engines left out. */
const withOnly = (source, engine, shared) =>
  source.replace(engineImport, (all, name) =>
    name === engine || shared.includes(name) ? all : "Promise.resolve({})",
  );
const external = [
  "react",
  "react-dom",
  "react/*",
  "react-dom/*",
  "@base-ui/react",
  "@base-ui/react/*",
  "radix-ui",
  "clsx",
  "tailwind-merge",
  "tailwind-variants",
  "@/*",
];

/** The blocks measured beside the AI blocks. */
const wholeBlocks = new Set([
  "agent-chat-01",
  "tool-run-view",
  "checkout-01",
  "order-confirmation-01",
  "product-detail-01",
]);

// Published runtime packages, measured from their build. @kolamui/motion's entry stays within 4 kB,
// and each subpath adds at most 2 kB to it, 3 kB for the five page transitions and 3.5 kB for layout (measured with the entry, less the entry on its own);
// Motion (motion.dev) loads on demand, so it is left out.
const motionDist = path.join(root, "packages/motion/dist");
const motionIgnore = ["react", "react-dom", "react/*", "motion"];
const packageChecks = [
  {
    name: "@kolamui/motion",
    files: [path.join(motionDist, "index.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 4 * 1024,
  },
  {
    name: "@kolamui/motion/presence",
    files: [path.join(motionDist, "index.js"), path.join(motionDist, "presence.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 2 * 1024,
    more: "@kolamui/motion",
  },
  {
    name: "@kolamui/motion/layout",
    files: [path.join(motionDist, "index.js"), path.join(motionDist, "layout.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 3.5 * 1024,
    more: "@kolamui/motion",
  },
  {
    name: "@kolamui/motion/scroll",
    files: [path.join(motionDist, "index.js"), path.join(motionDist, "scroll.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 2 * 1024,
    more: "@kolamui/motion",
  },
  {
    name: "@kolamui/motion/transition",
    files: [path.join(motionDist, "index.js"), path.join(motionDist, "transition.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 3 * 1024,
    more: "@kolamui/motion",
  },
  {
    // The avatar art generator ships with the Avatar component, so it stays within 3 kB.
    name: "@kolamui/icons/avatar",
    files: [path.join(root, "packages/icons/dist/avatar.js")],
    ignore: [],
    gzip: true,
    budget: 3 * 1024,
  },
];

const index = JSON.parse(await readFile(path.join(registryDir, "index.json"), "utf8"));
/** The packages an item declares, by name: `three@^0.188` is `three`. */
const packageNames = (item) => (item.packages ?? []).map((spec) => spec.replace(/(?<=.)@.*$/, ""));

// Inside packages/ui so the bundler finds the packages the items import.
const work = path.join(root, "packages/ui/.size");
await rm(work, { recursive: true, force: true });
const checks = [];
try {
  for (const entry of index.items.filter((item) => ["component", "hook"].includes(item.kind))) {
    const item = JSON.parse(await readFile(path.join(registryDir, `${entry.name}.json`), "utf8"));
    const variants = [
      ["base-ui", item.files],
      ...(item.variants?.radix ? [["radix", item.variants.radix.files]] : []),
    ];
    for (const [variant, files] of variants) {
      const code = files.filter((f) => /\.[jt]sx?$/.test(f.path));
      if (code.length === 0) continue;
      const folder = path.join(work, entry.name, variant);
      await mkdir(folder, { recursive: true });
      for (const file of code) await writeFile(path.join(folder, file.path), file.content);
      // The first file is the component; what it loads later counts too. One that splits its
      // engine is measured once for each part, with the others left out.
      const main = { name: `${entry.name} (${variant})`, file: path.join(folder, code[0].path) };
      const shared = alwaysLoaded.get(entry.name) ?? [];
      const engines = enginesOf(code[0].content, shared);
      const measured = engines.length > 1 ? [] : [main];
      if (engines.length > 1) {
        for (const engine of engines) {
          const file = path.join(folder, `only-${engine}.tsx`);
          await writeFile(file, withOnly(code[0].content, engine, shared));
          measured.push({ name: `${main.name} with ${engine}`, file });
        }
      }
      const declared = packageNames(item);
      for (const { name, file } of measured) {
        checks.push({
          name,
          files: [file],
          ignore: [...external, ...declared],
          gzip: true,
          ...(ownBudgets.has(entry.name) ? { budget: ownBudgets.get(entry.name) } : {}),
        });
      }
    }
  }
  const componentCount = checks.length;
  // Each AI block adds at most 6 kB of its own, sample data included, since it is installed as
  // pieces. The other AI blocks it imports install as items of their own, so they are left out.
  // The agent chat and the run view are made of them too; the run view, a whole screen, has 7 kB.
  // Each page of the shop stays within 6 kB too.
  for (const entry of index.items.filter(
    (item) => item.kind === "block" && (item.name.startsWith("ai-") || wholeBlocks.has(item.name)),
  )) {
    const item = JSON.parse(await readFile(path.join(registryDir, `${entry.name}.json`), "utf8"));
    const code = item.files.filter((f) => /\.[jt]sx?$/.test(f.path));
    const folder = path.join(work, "blocks", entry.name);
    await mkdir(folder, { recursive: true });
    for (const file of code) {
      const own = file.content.replace(
        /from "\.\.\/(ai-[a-z-]+)\//g,
        'from "@/components/blocks/$1/',
      );
      await writeFile(path.join(folder, file.path), own);
    }
    const main = code.find((file) => file.path === `${entry.name}.tsx`) ?? code[0];
    checks.push({
      name: `${entry.name} (block)`,
      files: [path.join(folder, main.path)],
      ignore: [...external, ...packageNames(item)],
      gzip: true,
      ...(ownBudgets.has(entry.name) ? { budget: ownBudgets.get(entry.name) } : {}),
    });
  }
  const blockCount = checks.length - componentCount;
  // The shop's pages are within 6 kB each, and share a library: its cart, its
  // header and its sample products, measured together and without the photos, within 4.25 kB.
  for (const entry of index.items.filter((item) => shopItems.has(item.name))) {
    const item = JSON.parse(await readFile(path.join(registryDir, `${entry.name}.json`), "utf8"));
    const folder = path.join(work, "shop", entry.name);
    const code = item.files.filter((f) => /\.[jt]sx?$/.test(f.path));
    for (const file of code) {
      await mkdir(path.dirname(path.join(folder, file.path)), { recursive: true });
      await writeFile(path.join(folder, file.path), file.content);
    }
    const all = path.join(folder, "all.ts");
    await writeFile(
      all,
      code.map((f) => `export * from ${JSON.stringify(`./${f.path}`)};`).join("\n"),
    );
    checks.push({
      name: `${entry.name} (${entry.kind})`,
      files: [all],
      ignore: [...external, ...packageNames(item)],
      gzip: true,
      budget: shopItems.get(entry.name),
    });
  }
  // A template's own code is all its pages for Vite, which the ones for Next.js match. Its blocks
  // and components install as items of their own, and posts are what people write.
  for (const entry of index.items.filter((item) => templatePages.has(item.name))) {
    const item = JSON.parse(await readFile(path.join(registryDir, `${entry.name}.json`), "utf8"));
    const folder = path.join(work, "templates", entry.name);
    const own = `@/components/templates/${entry.name}/`;
    for (const file of [...item.files, ...(item.variants?.vite?.files ?? [])]) {
      if (file.target === "content") continue;
      const target = path.join(folder, file.target === "pages" ? "pages" : "", file.path);
      await mkdir(path.dirname(target), { recursive: true });
      // Vite fills in the glob of the posts, which this bundler doesn't know.
      const source = file.content.replaceAll("import.meta.glob", "globalThis.glob");
      await writeFile(target, source.replaceAll(`"${own}`, `"${folder}/`));
    }
    checks.push({
      name: `${entry.name} (template)`,
      files: [path.join(folder, "routes.tsx")],
      ignore: [...external, "react-router", ...packageNames(item)],
      gzip: true,
      budget: templatePages.get(entry.name),
    });
  }
  for (const pkg of packageChecks) checks.push(pkg);
  const results = await sizeLimit([esbuildPlugin, filePlugin], { checks, cwd: root });
  const over = [];
  results.forEach((result, i) => {
    const check = checks[i];
    const budget = check.budget ?? limit;
    // A subpath counts only what it adds to the entry it is measured with.
    const base = check.more ? results[checks.findIndex((c) => c.name === check.more)].size : 0;
    const size = result.size - base;
    const kb = `${check.more ? "+" : ""}${(size / 1024).toFixed(2)}`;
    if (size > budget) over.push(`${check.name}: ${kb} kB of ${budget / 1024} kB`);
    else if (process.argv.includes("--verbose")) console.log(`  ${check.name}: ${kb} kB`);
  });
  if (over.length > 0) {
    console.error(`✖ Over budget:\n${over.map((o) => `  ${o}`).join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log(
      `✔ ${componentCount} component files are within 6 kB each (8 kB for chart and data-table, 9 kB for powder-drift, for pulli-relief with any one surface and for glyph-field, fabric-flow, kolam-flow, ember-field, spectrum, glow-orb, scan-sweep, dawn-glow, colour-wash, light-corridor, ripple-lines, interactive-grid, perspective-grid, lamp-rings, monsoon-bolt, dawn-rays, image-ripple, image-morph, light-pour and relief-tiles with any one style, 8 kB for text-decode with either part, 10 kB for foil-card with any one finish, 7 kB for card-peel, 8 kB for nav-pill, 6.5 kB for menu-overlay, 7.5 kB for pulli-reveal and pulli-trail, 10 kB for logo-light with any one style, 8 kB for model-stage, 6.5 kB for kolam-3d, 12 kB for badge-swing and for particle-morph, moving or still, 12 kB for fluid with any one look and for sphere-gallery with either mode, and 10 kB for pulli-globe)`,
    );
    console.log(`✔ ${blockCount} AI and shop blocks are within 6 kB each (7 kB for tool-run-view)`);
    console.log(`✔ ${[...shopItems.keys()].join(", ")} within budget`);
    console.log(`✔ ${packageChecks.map((p) => p.name).join(", ")} within budget`);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
