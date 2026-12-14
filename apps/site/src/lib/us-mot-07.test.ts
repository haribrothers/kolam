import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import {
  defaultValues,
  easePath,
  type PlaygroundControl,
  parseValue,
  sliderLabel,
  valuesFromQuery,
} from "./live-playground/controls";
import { llmsIndex } from "./llms";
import {
  easeCurve,
  loopNote,
  presetNavGroups,
  presetPages,
  relatedPresets,
  springHint,
  stageCaption,
} from "./preset-page";
import { searchDocuments } from "./search-index";

const pages = presetPages(motionPresets, tokens);
const page = (name: string) => {
  const found = pages.find((item) => item.name === name);
  if (!found) throw new Error(name);
  return found;
};
const control = (name: string, prop: string) => {
  const found = page(name).controls.find((item) => item.prop === prop);
  if (!found) throw new Error(`${name} ${prop}`);
  return found;
};
const labels = (name: string) => page(name).controls.map((item) => item.label);

describe("US-MOT-07 a preset's page", () => {
  it("has a page for each of the 22 presets, in the package's order", () => {
    expect(pages.map((item) => item.name)).toEqual(Object.keys(motionPresets));
  });

  it("lists the presets under Enter, Exit, Layout, Attention and Kolam, with 3D marked", () => {
    const groups = presetNavGroups(motionPresets);
    expect(groups.map((group) => group.label)).toEqual([
      "Enter",
      "Exit",
      "Layout",
      "Attention",
      "Kolam",
    ]);
    expect(groups[1]?.items.map((item) => item.name)).toEqual([
      "fade-out",
      "scale-out",
      "slide-out",
    ]);
    const depth = groups.flatMap((group) => group.items.filter((item) => item.badge === "3D"));
    expect(depth.map((item) => item.name)).toEqual(["flip-in", "tilt-in", "flip"]);
  });

  it("tags each preset with its group, CSS or JS, and 3D and Loops where they apply", () => {
    expect(page("fade-up").tags).toEqual(["Enter", "CSS"]);
    expect(page("pop").tags).toEqual(["Enter", "JS"]);
    expect(page("flip-in").tags).toEqual(["Enter", "CSS", "3D"]);
    expect(page("flip").tags).toEqual(["Layout", "JS", "3D"]);
    expect(page("shimmer").tags).toEqual(["Attention", "CSS", "Loops"]);
    expect(page("fade-up").groupTitle).toBe("Enter");
    expect(page("fade-up").lead).toMatch(/^Rises 12 px while it fades in\./);
  });

  it("plays stagger-list and collapse on a list, trace on the logo, the rest on the toast", () => {
    expect(page("stagger-list").subject).toBe("list");
    expect(page("collapse").subject).toBe("list");
    expect(page("trace").subject).toBe("logo");
    const others = pages.filter(
      (item) => !["stagger-list", "collapse", "trace"].includes(item.name),
    );
    for (const item of others) expect(item.subject, item.name).toBe("toast");
  });

  it("offers Duration, Easing and Delay, From or To on the slides and Stagger on stagger-list", () => {
    expect(labels("fade-up")).toEqual(["Duration", "Easing", "Delay"]);
    expect(labels("slide-in")).toEqual(["Duration", "Easing", "Delay", "From"]);
    expect(labels("slide-out")).toEqual(["Duration", "Easing", "Delay", "To"]);
    expect(labels("stagger-list")).toEqual(["Duration", "Easing", "Delay", "Stagger"]);
    const from = control("slide-in", "from");
    expect(from).toMatchObject({ default: "inline-start", appearance: "segmented" });
    expect(from.control === "select" && from.options.map((option) => option.label)).toEqual([
      "start",
      "end",
      "top",
      "bottom",
    ]);
    expect(control("slide-out", "to").default).toBe("inline-end");
  });

  it("runs Duration from 80 to 1200 ms in 20 ms steps, trace from 480, and Delay to 1000 ms", () => {
    expect(control("fade-up", "duration")).toMatchObject({
      min: 80,
      max: 1200,
      step: 20,
      default: 200,
    });
    expect(control("trace", "duration")).toMatchObject({ min: 480, max: 1200, default: 1200 });
    // A loop's own cycle is --duration-loop, so its slider reaches that far.
    expect(control("pulse-ring", "duration")).toMatchObject({ max: 1600, default: 1600 });
    expect(control("fade-up", "delay")).toMatchObject({ min: 0, max: 1000, step: 20, default: 0 });
    expect(control("stagger-list", "stagger")).toMatchObject({
      min: 20,
      max: 120,
      step: 10,
      default: 40,
    });
    const duration = control("fade-up", "duration");
    if (duration.control !== "slider") throw new Error("slider");
    expect(sliderLabel(duration, 320)).toBe("320 ms");
  });

  it("takes an exit's own duration though it sits between two steps", () => {
    const duration = control("fade-out", "duration");
    expect(duration.default).toBe(150);
    expect(parseValue(duration, "150")).toBe(150);
    expect(parseValue(duration, "170")).toBeUndefined();
    expect(parseValue(duration, "160")).toBe(160);
  });

  it("draws each Easing card's curve from its token, with in-out only for trace", () => {
    const ease = control("fade-up", "ease");
    if (ease.control !== "easing") throw new Error("easing");
    expect(ease.default).toBe("enter");
    expect(ease.options.map((option) => option.value)).toEqual([
      "standard",
      "enter",
      "exit",
      "linear",
    ]);
    expect(ease.options.find((option) => option.value === "linear")?.curve).toEqual([0, 0, 1, 1]);
    expect(easeCurve(tokens, "enter")).toEqual([0, 0, 0.2, 1]);
    expect(easePath([0, 0, 0.2, 1], 32)).toBe("M0 32 C0 32 6.4 0 32 0");
    const trace = control("trace", "ease");
    expect(trace.default).toBe("in-out");
    expect(trace.control === "easing" && trace.options.map((option) => option.value)).toContain(
      "in-out",
    );
  });

  it("turns off pop's Duration and Easing, which hold only their defaults", () => {
    const duration = control("pop", "duration");
    expect(duration).toMatchObject({ disabled: true, valueLabel: "spring" });
    expect(control("pop", "ease")).toMatchObject({ disabled: true });
    expect(control("pop", "delay").disabled).toBeUndefined();
    const { values, invalid } = valuesFromQuery(
      page("pop").controls,
      new URLSearchParams("duration=320&ease=linear&delay=100"),
    );
    expect(values).toMatchObject({ duration: 200, delay: 100 });
    expect(invalid).toEqual(["duration", "ease"]);
    expect(springHint).toBe("Springs set their own timing.");
    expect(loopNote).toBe("Loops while shown.");
  });

  it("falls back to the default for a value a control can't take", () => {
    const controls: readonly PlaygroundControl[] = page("fade-up").controls;
    const { values, invalid } = valuesFromQuery(
      controls,
      new URLSearchParams("duration=333&ease=bouncy&delay=100"),
    );
    expect(values).toEqual({ ...defaultValues(controls), delay: 100 });
    expect(invalid).toEqual(["duration", "ease"]);
  });

  it("says what each preset does with reduced motion", () => {
    expect(page("fade-up").reducedLine).toBe(
      "Reduced motion: plays as a 120 ms fade, with no rise.",
    );
    expect(page("fade-out").reducedLine).toBe("Reduced motion: plays as a 120 ms fade out.");
    expect(page("shake").reducedLine).toBe("Reduced motion: plays nothing; it stays where it is.");
    expect(page("wiggle").reducedLine).toBe("Reduced motion: plays nothing; it stays where it is.");
    expect(page("highlight").reducedLine).toBe(
      "Reduced motion: keeps its colour flash, with no movement.",
    );
    expect(page("shimmer").reducedLine).toBe(
      "Reduced motion: stops on its final frame, with no sheen.",
    );
    expect(page("fade-up").reducedText).toMatch(
      /^With reduced motion on, fade-up plays as a 120 ms fade, with no rise\. The fade uses --duration-fast/,
    );
  });

  it("lists duration, easing, distance and the matching exit under Timing", () => {
    expect(page("fade-up").timing).toEqual([
      {
        property: "Duration",
        value: "200 ms",
        token: "--duration-base",
        notes: "80 to 1200 ms in the playground.",
      },
      {
        property: "Easing",
        value: "enter",
        token: "--ease-enter",
        notes: "cubic-bezier(0, 0, .2, 1)",
      },
      {
        property: "Distance",
        value: "12 px",
        token: "--space-3",
        notes: "Upward rise before it settles.",
      },
      {
        property: "Exit",
        value: "fade-out",
        token: "--ease-exit",
        notes: "150 ms, 25% faster than the enter.",
      },
    ]);
    expect(page("fade-out").timing[0]).toMatchObject({ token: "--duration-base × 0.75" });
    expect(page("fade-out").timing.at(-1)).toMatchObject({ property: "Enter", value: "fade-up" });
    expect(page("pop").timing[0]).toMatchObject({ property: "Spring", token: "--spring-bouncy" });
  });

  it("relates three presets, the same group first", () => {
    expect(page("fade-up").related.map((item) => item.name)).toEqual([
      "fade",
      "slide-in-right",
      "slide-in",
    ]);
    for (const item of pages) expect(item.related, item.name).toHaveLength(3);
    // Exit has only two others, so the nearest preset of another group joins them.
    expect(relatedPresets("scale-out", pages).map((item) => item.name)).toEqual([
      "fade-out",
      "slide-out",
      "tilt-in",
    ]);
  });

  it("captions the stage with the preset, its duration and its easing", () => {
    expect(stageCaption(page("fade-up").code, { duration: 320, ease: "enter" })).toBe(
      "fade-up · 320 ms · enter",
    );
    expect(stageCaption(page("pop").code, page("pop").code.defaults)).toBe("pop · spring-bouncy");
  });

  it("lists the preset pages in search and in llms.txt", () => {
    const documents = searchDocuments({
      docs: [],
      items: [],
      presets: pages,
      environment: "staging",
    });
    expect(documents).toHaveLength(22);
    expect(documents[1]).toMatchObject({
      url: "/motion/fade-up",
      title: "fade-up",
      path: "Motion / Enter",
    });
    // Production leaves them out until phase 3 ships.
    expect(
      searchDocuments({ docs: [], items: [], presets: pages, phaseContext: { shippedPhase: 2 } }),
    ).toEqual([]);
    const index = llmsIndex({
      docs: [],
      components: [],
      motion: [{ title: "fade-up", url: "/motion/fade-up", summary: "Rises." }],
      siteUrl: "https://kolamui.com",
    });
    expect(index).toContain(
      "## Motion presets\n\n- [fade-up](https://kolamui.com/motion/fade-up.md): Rises.",
    );
  });
});
