import * as content from "./card-content.ts";
import type { CodeSource } from "./live-playground/code.ts";

/**
 * What each card effect's code writes around its controls: the content its playground shows. It
 * reads only from the content the preview itself uses, so the two can't drift apart.
 */

type Extra = Pick<CodeSource, "declarations" | "fixed" | "children">;

const quoted = JSON.stringify;
const list = (name: string, rows: readonly object[]) =>
  `const ${name} = [\n${rows
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${quoted(value)}`)
          .join(", ")} },`,
    )
    .join("\n")}\n]`;
const pick = <T extends object>(rows: readonly T[], ...keys: (keyof T)[]) =>
  rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key]])));
/** Lines joined, so the markup below reads as it will in the copy. */
const lines = (...all: string[]) => all.join("\n");

const header = (title: string, text: string) =>
  lines(
    "<CardHeader>",
    `  <CardTitle>${title}</CardTitle>`,
    `  <CardDescription>${text}</CardDescription>`,
    "</CardHeader>",
  );
const media = (image: string, alt: string) =>
  lines("<CardMedia>", `  <img src="${content.photo(image)}" alt="${alt}" />`, "</CardMedia>");
const inside = (text: string, by = 2) =>
  text
    .split("\n")
    .map((line) => " ".repeat(by) + line)
    .join("\n");
/** A card for each row of a list. */
const mapped = (name: string, one: string, body: string) =>
  lines(`{${name}.map((${one}) => (`, inside(body), "))}");

const row = (item: string) => lines(header(`{${item}.title}`, `{${item}.text}`));

export const cardCode: Readonly<Record<string, Extra>> = {
  "tilt-card": {
    children: lines(
      media(content.lounge.image, content.lounge.alt),
      header(content.lounge.title, content.lounge.text),
    ),
  },
  "foil-card": {
    fixed: [
      `name="${content.pass.name}"`,
      `role="${content.pass.role}"`,
      `handle="${content.pass.handle}"`,
      `badge="${content.pass.badge}"`,
      `number="${content.pass.number}"`,
      `portrait="${content.pass.portrait}"`,
      `art="${content.pass.art}"`,
      `action={<Button size="lg">${content.pass.action}</Button>}`,
    ],
  },
  "flip-card": {
    fixed: ["front={<Journey />}", "back={<DayByDay />}"],
  },
  "card-deck": {
    declarations: list("letters", content.letters),
    fixed: ['label="What shop owners say"'],
    children: mapped(
      "letters",
      "letter",
      lines(
        "<Card key={letter.name}>",
        "  <CardTitle>{letter.quote}</CardTitle>",
        "  <CardFooter>{letter.name}</CardFooter>",
        "</Card>",
      ),
    ),
  },
  "card-shuffle": {
    declarations: list("journeys", pick(content.journeys, "title", "text")),
    fixed: ['label="This month\'s journeys"'],
    children: mapped(
      "journeys",
      "journey",
      lines("<Card key={journey.title}>", inside(row("journey")), "</Card>"),
    ),
  },
  "edge-trace": {
    children: lines(
      header(content.plan.name, content.plan.text),
      `<p>${content.plan.price} ${content.plan.per}</p>`,
      "<CardFooter>",
      `  <Button>${content.plan.action}</Button>`,
      "</CardFooter>",
    ),
  },
  "edge-glow": {
    fixed: ['variant="interactive"', 'href="#crafts"'],
    children: header(content.crafts[0].title, content.crafts[0].text),
  },
  "focus-grid": {
    declarations: list("plates", pick(content.plates, "title", "text", "image")),
    children: mapped(
      "plates",
      "plate",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the code shown to the reader
      lines("<Card key={plate.title} href={`#${plate.image}`}>", inside(row("plate")), "</Card>"),
    ),
  },
  "side-hover": {
    fixed: [`content={<h3>${content.places[0].title}</h3>}`],
    children: `<img src="${content.photo(content.places[0].image)}" alt="${content.places[0].alt}" />`,
  },
  "card-to-dialog": {
    fixed: [
      `title="${content.homestays[0].title}"`,
      `description="${content.homestays[0].place}"`,
      `media={<img src="${content.photo(content.homestays[0].image)}" alt="${content.homestays[0].alt}" />}`,
      "actions={<Button>Ask for dates</Button>}",
    ],
    children: `<p>${content.homestays[0].about}</p>`,
  },
  "card-peel": {
    fixed: ['peelLabel="Peel back the offer"', `under="${content.tea.offer} ${content.tea.code}"`],
    children: lines(
      media(content.tea.image, content.tea.alt),
      header(content.tea.title, content.tea.text),
    ),
  },
  "folder-open": {
    declarations: list("papers", content.papers),
    fixed: ['label="House on Lake Road"', "items={papers}"],
  },
};

/** A sticker holds an image in place of the card's content, so its code does too. */
export const stickerCode: Extra = {
  fixed: [`image="${content.sticker.image}"`, `alt="${content.sticker.alt}"`],
};
