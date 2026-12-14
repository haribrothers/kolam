import { stripVTControlCharacters } from "node:util";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cancel = Symbol("cancel");
const answers: unknown[] = [];
const keys: (string | undefined)[] = [];
interface Asked {
  message: string;
  options?: { label: string }[];
  initialValue?: unknown;
  initialValues?: unknown;
}
const asked: Asked[] = [];
/** The option labels each prompt showed while it was open, before its key was pressed. */
const shown: string[][] = [];

vi.mock("@clack/prompts", () => {
  const next = (options: Asked) => {
    asked.push(options);
    shown.push((options.options ?? []).map((option) => option.label));
    const key = keys.shift();
    if (key) process.stdin.emit("keypress", "", { name: key });
    return Promise.resolve(answers.shift());
  };
  return { select: next, multiselect: next, isCancel: (value: unknown) => value === cancel };
});

const { askAll, Cancelled, promptOptions } = await import("./prompts");

const steps = [
  {
    kind: "select" as const,
    key: "primitives",
    message: "Primitives",
    initial: "base-ui",
    options: [],
  },
  { kind: "select" as const, key: "theme", message: "Theme", initial: "kolam", options: [] },
  { kind: "multiselect" as const, key: "tools", message: "Tools", initial: ["a"], options: [] },
];

beforeEach(() => {
  answers.length = 0;
  keys.length = 0;
  asked.length = 0;
  shown.length = 0;
});

describe("askAll", () => {
  it("asks each step in order and returns the answers", async () => {
    answers.push("radix", "turmeric", ["a", "b"]);
    expect(await askAll(steps)).toEqual({
      primitives: "radix",
      theme: "turmeric",
      tools: ["a", "b"],
    });
    expect(asked.map((a) => a.message)).toEqual(["Primitives", "Theme", "Tools"]);
  });

  it("reopens the previous question with its answer when Esc is pressed", async () => {
    answers.push("radix", cancel, "radix", "kolam", []);
    keys.push(undefined, "escape");
    expect(await askAll(steps)).toEqual({ primitives: "radix", theme: "kolam", tools: [] });
    expect(asked.map((a) => a.message)).toEqual([
      "Primitives",
      "Theme",
      "Primitives",
      "Theme",
      "Tools",
    ]);
    expect(asked[2]?.initialValue).toBe("radix");
  });

  it("stops with nothing written on Ctrl-C", async () => {
    answers.push("radix", cancel);
    keys.push(undefined, "c");
    await expect(askAll(steps)).rejects.toBeInstanceOf(Cancelled);
  });

  it("shows a noted prompt's rows as columns while open and only the name once answered", async () => {
    answers.push("kolam");
    keys.push("return");
    await askAll([
      {
        kind: "select",
        key: "font",
        message: "Fonts for headings, body and code",
        initial: "kolam",
        options: [
          { value: "kolam", label: "Kolam", hint: "geist/geist/geist-mono", note: "default" },
          { value: "plex", label: "Plex", hint: "ibm-plex-serif/ibm-plex-sans/ibm-plex-mono" },
        ],
      },
    ]);
    expect(shown[0]?.map((label) => stripVTControlCharacters(label))).toEqual([
      "Kolam  geist/geist/geist-mono                      default",
      "Plex   ibm-plex-serif/ibm-plex-sans/ibm-plex-mono",
    ]);
    expect(asked[0]?.options?.map((option) => option.label)).toEqual(["Kolam", "Plex"]);
  });

  it("treats Esc on the first question as a stop", async () => {
    answers.push(cancel);
    keys.push("escape");
    await expect(askAll(steps)).rejects.toThrow("Cancelled. Nothing was written.");
  });
});

describe("promptOptions", () => {
  it("passes options without notes through as they are", () => {
    const options = [{ value: "flat", label: "flat", hint: "Solid surfaces" }];
    expect(promptOptions(options)).toBe(options);
  });

  it("lines up every row's label, hint and dim note when any option has a note", () => {
    const rows = promptOptions([
      { value: "kolam", label: "Kolam", hint: "geist/geist/geist-mono", note: "default" },
      { value: "plex", label: "Plex", hint: "ibm-plex-serif/ibm-plex-sans/ibm-plex-mono" },
      { value: "tamil", label: "Tamil", hint: "anek-tamil/hind-madurai/geist-mono", note: "Tamil" },
    ]);
    expect(rows.map((row) => [row.value, stripVTControlCharacters(row.label), row.hint])).toEqual([
      ["kolam", "Kolam  geist/geist/geist-mono                      default", undefined],
      ["plex", "Plex   ibm-plex-serif/ibm-plex-sans/ibm-plex-mono", undefined],
      ["tamil", "Tamil  anek-tamil/hind-madurai/geist-mono          Tamil", undefined],
    ]);
  });

  it("reads each row as its plain label once the question is answered", () => {
    let answered = false;
    const rows = promptOptions(
      [{ value: "kolam", label: "Kolam", hint: "geist/geist/geist-mono", note: "default" }],
      () => answered,
    );
    expect(stripVTControlCharacters(rows[0]?.label ?? "")).toBe(
      "Kolam  geist/geist/geist-mono  default",
    );
    answered = true;
    expect(rows[0]?.label).toBe("Kolam");
  });
});
