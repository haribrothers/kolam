import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { shareAddress, shareComment } from "./live-playground/code";
import { queryFor } from "./live-playground/controls";
import { exitUsageJsx, presetCss, presetJsx, presetPages } from "./preset-page";

const pages = presetPages(motionPresets, tokens);
const page = (name: string) => {
  const found = pages.find((item) => item.name === name);
  if (!found) throw new Error(name);
  return found;
};
const code = (name: string, values: Record<string, string | number> = {}) => {
  const { code: source } = page(name);
  const all = { ...source.defaults, ...values };
  return { jsx: presetJsx(source, all), css: presetCss(source, all) };
};

describe("US-MOT-08 a preset's code", () => {
  it("writes fade-up at 320 ms with enter as JSX and as CSS", () => {
    const { jsx, css } = code("fade-up", { duration: 320 });
    expect(jsx).toBe(
      [
        'import { Motion } from "@/components/motion"',
        "",
        '<Motion preset="fade-up" duration={320}>',
        '  <Toast title="Theme published" />',
        "</Motion>",
      ].join("\n"),
    );
    expect(css).toBe("/* CSS only */\n.toast { animation: k-fade-up 320ms var(--ease-enter); }");
  });

  it("leaves out values at the preset's defaults, and writes the tokens instead", () => {
    const { jsx, css } = code("fade-up");
    expect(jsx).toContain('<Motion preset="fade-up">');
    expect(css).toContain(
      ".toast { animation: k-fade-up var(--duration-base) var(--ease-enter); }",
    );
    // An exit is a quarter quicker than the enter it matches, and stays gone.
    expect(code("fade-out").css).toContain(
      ".toast { animation: k-fade-out calc(var(--duration-base) * 0.75) var(--ease-exit) forwards; }",
    );
  });

  it('adds ease="standard" as var(--ease-standard), "linear" as linear, and delay={100}', () => {
    const standard = code("fade-up", { ease: "standard" });
    expect(standard.jsx).toContain('<Motion preset="fade-up" ease="standard">');
    expect(standard.css).toContain("var(--ease-standard)");
    expect(code("fade-up", { ease: "linear" }).css).toContain(
      "k-fade-up var(--duration-base) linear;",
    );
    const delayed = code("fade-up", { delay: 100 });
    expect(delayed.jsx).toContain('<Motion preset="fade-up" delay={100}>');
    expect(delayed.css).toContain("k-fade-up var(--duration-base) var(--ease-enter) 100ms;");
  });

  it("wraps a list preset's rows in MotionList and writes a changed stagger", () => {
    const list = code("stagger-list", { stagger: 60, delay: 100 });
    expect(list.jsx).toBe(
      [
        'import { MotionList } from "@/components/motion"',
        "",
        '<MotionList preset="stagger-list" delay={100} stagger={60}>',
        "  {rows.map((row) => (",
        "    <Row key={row.id} {...row} />",
        "  ))}",
        "</MotionList>",
      ].join("\n"),
    );
    expect(list.css).toContain("animation-delay: calc(100ms + 60ms * min(var(--index), 7));");
    expect(code("stagger-list").css).toContain("calc(var(--stagger) * min(var(--index), 7))");
    expect(code("collapse").jsx).toContain('<MotionList preset="collapse">');
    expect(code("collapse").css).toContain("k-collapse var(--duration-base) var(--ease-standard)");
  });

  it("writes the side a slide enters from or leaves toward, only once it differs", () => {
    expect(code("slide-in").jsx).toContain('<Motion preset="slide-in">');
    const top = code("slide-in", { from: "top" });
    expect(top.jsx).toContain('<Motion preset="slide-in" from="top">');
    expect(top.css).toContain("--k-from-y: -100%;");
    expect(code("slide-out", { to: "bottom" }).jsx).toContain(
      '<Motion preset="slide-out" to="bottom">',
    );
  });

  it("draws the logo for trace, and says a JavaScript preset has no CSS form", () => {
    expect(code("trace").jsx).toContain("<KolamLogo />");
    expect(code("trace").css).toContain("k-trace var(--duration-trace) var(--ease-in-out) both");
    expect(code("pop").css).toMatch(/^\/\* CSS only: pop is a spring/);
    expect(code("flip").css).toMatch(/^\/\* CSS only: flip turns with Motion/);
    // A spring's timing is never written.
    expect(code("pop", { duration: 600 }).jsx).toContain('<Motion preset="pop">');
  });

  it("names the preset in both blocks for every preset", () => {
    for (const item of pages) {
      const { jsx, css } = code(item.name);
      expect(jsx, item.name).toContain(`preset="${item.name}"`);
      expect(css, item.name).toContain(item.name);
    }
  });

  it("shows an exit inside MotionPresence in Usage", () => {
    const usage = exitUsageJsx(page("scale-out").code);
    expect(usage).toContain('import { MotionPresence } from "@kolamui/motion/presence"');
    expect(usage).toContain('<Motion key="card" preset="scale-in" exit="scale-out">');
  });

  it("keeps only changed values in the share link", () => {
    const { controls } = page("fade-up");
    const query = queryFor(controls, { duration: 320, ease: "standard", delay: 0 });
    expect(query).toBe("duration=320&ease=standard");
    expect(
      shareComment(shareAddress("https://kolamui.com", "/motion/fade-up", query), "values"),
    ).toBe(
      "// Only changed values are written. Share this setup: kolamui.com/motion/fade-up?duration=320&ease=standard",
    );
  });
});
