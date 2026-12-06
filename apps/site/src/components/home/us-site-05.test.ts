import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { agentDemo, homeLinks, shippedKits, whyKolamCards } from "./content";
import { renderHome, textOf } from "./render";
import { kolamThemeValues } from "./theme-samples";

describe("US-SITE-05 Why Kolam with four live cards", () => {
  it("shows the heading, the lead and all four cards in order once a kit has shipped", () => {
    const text = textOf(renderHome(9));
    const order = [
      "Why Kolam",
      "Copy-in components you can still update, theme and ship as whole apps.",
      "Update without losing your edits",
      "One theme everywhere",
      "Apps, not just components",
      "Accessible by default",
    ].map((copy) => text.indexOf(copy));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("gives each card its copy", () => {
    const text = textOf(renderHome(9));
    for (const copy of [
      "Your copy stays yours. kolam diff shows what changed upstream, and updates merge around your edits.",
      "Make a theme in Studio once; code, docs and Figma read the same tokens.",
      "Whole working screens, free and MIT, installed as source you can change.",
      "Keyboard, screen reader and contrast tested on both primitives. Motion respects reduced-motion.",
    ]) {
      expect(text).toContain(copy);
    }
  });

  it("shows the update transcript in full when it renders, before any typing", () => {
    const text = textOf(renderHome(2));
    for (const line of [
      "$ npx kolamui update dialog",
      "dialog 1.3.0 → 1.4.0",
      "✔ merged 3 upstream changes",
      "✔ kept your 2 edits",
      "Backup saved · undo with kolam restore",
    ]) {
      expect(text).toContain(line);
    }
  });

  it("types the output in 32 steps over a 10 s loop that starts part-way through", () => {
    const markup = renderHome(2);
    expect(markup).toMatch(/data-slot="terminal-output" class="home-type /);
    expect(markup).toContain('<span data-slot="terminal-command">npx kolamui update dialog</span>');
    const css = readFileSync(new URL("./home.css", import.meta.url), "utf8").replace(/\s+/g, " ");
    expect(css).toContain(
      ".home-type { animation: home-type calc(var(--duration-loop) * 6.25) steps(32) calc(var(--duration-loop) * -2.5) infinite both; }",
    );
    expect(css).toContain(
      "@keyframes home-type { 0%, 8% { clip-path: inset(0 100% 0 0); } 30%, 100% { clip-path: inset(0 0 0 0); } }",
    );
  });

  it("shows one theme's primary, accent and radius beside three labelled previews", () => {
    expect(kolamThemeValues()).toEqual([
      { name: "--primary", value: expect.stringMatching(/^#[0-9A-F]{6}$/) },
      { name: "--accent", value: expect.stringMatching(/^#[0-9A-F]{6}$/) },
      { name: "--radius-md", value: "8px" },
    ]);
    const text = textOf(renderHome(2));
    for (const label of ["--primary", "--accent", "--radius-md", "Your app", "Docs preview"]) {
      expect(text).toContain(label);
    }
    expect(text).toContain("Figma Variables");
  });

  it("shows the calendar, kanban and AI chat kits with the calendar install command", () => {
    expect(shippedKits({ shippedPhase: 9 })).toMatchObject({
      kits: [{ label: "Calendar" }, { label: "Kanban" }, { label: "AI chat" }],
      command: "npx kolamui add calendar-01",
    });
    expect(textOf(renderHome(9))).toContain("$ npx kolamui add calendar-01");
  });

  it("leaves out kits whose phase hasn't shipped, and shows the agent card while none has", () => {
    expect(shippedKits({ shippedPhase: 4 })?.kits.map((kit) => kit.label)).toEqual(["AI chat"]);
    expect(shippedKits({ shippedPhase: 3 })).toBeNull();
    expect(whyKolamCards({ shippedPhase: 3 })).toEqual(["update", "theme", "agents", "a11y"]);
    expect(whyKolamCards({ shippedPhase: 4 })).toEqual(["update", "theme", "kits", "a11y"]);
    const early = renderHome(2);
    expect(textOf(early)).not.toContain("Apps, not just components");
    expect(textOf(early)).toContain("Ready for your coding agent");
    expect(early.match(/data-slot="why-card"/g)).toHaveLength(4);
    expect(textOf(renderHome(4))).not.toContain("Ready for your coding agent");
  });

  it("shows the agent's request, its three Kolam tool calls and what agents read", () => {
    const text = textOf(renderHome(2));
    expect(text).toContain(agentDemo.request);
    for (const call of agentDemo.calls) expect(text).toContain(`${call.tool} ${call.input}`);
    expect(agentDemo.calls.map((call) => call.tool)).toEqual([
      "kolam_search",
      "kolam_get_item",
      "kolam_add",
    ]);
    for (const surface of ["MCP server", "llms.txt", "Agent skill"])
      expect(text).toContain(surface);
  });

  it("ends with the one link that names another kit, to the migration guide", () => {
    const markup = renderHome(12);
    expect(markup).toMatch(
      new RegExp(
        `href="${homeLinks.migrate}"[^>]*>Coming from shadcn/ui\\? Migrate in one command →`,
      ),
    );
    expect(textOf(markup).match(/shadcn/g)).toHaveLength(1);
  });
});
