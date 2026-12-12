import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { agentDemo, homeLinks, updateDemo, whyKolam } from "./content";
import { renderHome, textOf } from "./render";
import { cycledLooks } from "./why-kolam";

const css = readFileSync(new URL("./home.css", import.meta.url), "utf8").replace(/\s+/g, " ");

/** The Why Kolam section's markup. */
function why(phase: 2 | 12 = 2): string {
  const markup = renderHome(phase);
  return markup.slice(markup.indexOf('aria-labelledby="why-title"'));
}

describe("US-SITE-05 Why Kolam bento of proofs", () => {
  it("shows the eyebrow and heading, then the four tiles in order with their captions", () => {
    const text = textOf(why());
    const order = [
      "Why Kolam Yours to change, safe to update.",
      `${whyKolam.looks.title} ${whyKolam.looks.body}`,
      `${whyKolam.update.title} ${whyKolam.update.body}`,
      `${whyKolam.agent.title} ${whyKolam.agent.body}`,
      `${whyKolam.a11y.title} ${whyKolam.a11y.body}`,
    ].map((copy) => text.indexOf(copy));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect([...why().matchAll(/data-cell="(\w+)"/g)].map((match) => match[1])).toEqual([
      "looks",
      "update",
      "agent",
      "a11y",
    ]);
  });

  it("restyles the same fragment with the real looks, starting on Flat and cycling Flat, Glass and Brutal", () => {
    const markup = why();
    expect(cycledLooks).toEqual(["flat", "glass", "brutal"]);
    expect(markup).toMatch(/data-slot="looks-stage" data-look="flat" aria-hidden="true" inert=""/);
    // It does not cycle before the page runs, which is also what reduced motion shows.
    expect(markup).not.toContain("data-cycling");
    expect(textOf(markup)).toContain("Flat Glass Brutal");
  });

  it("shows the whole update transcript, each line wiping in after the last on a loop", () => {
    const text = textOf(why());
    expect(text).toContain(
      `$ ${updateDemo.command} dialog 1.3.0 → 1.4.0 ✔ merged 3 upstream changes ✔ kept your 2 edits Backup saved · kolam restore`,
    );
    expect(why().match(/class="home-line /g)).toHaveLength(5);
    expect(css).toContain(
      ".home-line { animation: home-line-0 calc(var(--duration-loop) * 6.25) var(--ease-standard) infinite both; animation-delay: calc(var(--duration-loop) * -3.125);",
    );
    for (let line = 1; line < 5; line++) {
      expect(css).toContain(
        `.home-line[data-line="${line}"] { animation-name: home-line-${line}; }`,
      );
    }
  });

  it("shows the agent's request, then its three Kolam tool calls on a 10 s loop", () => {
    const text = textOf(why());
    expect(text).toContain(agentDemo.request);
    for (const call of agentDemo.calls) expect(text).toContain(call.tool);
    expect(agentDemo.calls.map((call) => call.tool)).toEqual([
      "kolam_search",
      "kolam_get_item",
      "kolam_add",
    ]);
    expect([...why().matchAll(/data-step="(\d)"/g)].map((match) => match[1])).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(css).toContain(
      ".home-step { animation: home-step-1 calc(var(--duration-loop) * 6.25) var(--ease-enter) infinite both; animation-delay: calc(var(--duration-loop) * -3.125);",
    );
  });

  it("draws the accessibility strip's controls, a travelling focus ring and the primitive switch", () => {
    const markup = why();
    const text = textOf(markup);
    for (const copy of [
      "Save changes",
      "Notify me",
      "Remember me",
      "Monthly",
      "Base UI",
      "Radix",
    ]) {
      expect(text).toContain(copy);
    }
    expect(markup).toMatch(
      /data-slot="a11y-controls" data-primitives="base-ui" aria-hidden="true" inert=""/,
    );
    expect(markup).toContain('aria-label="Primitive"');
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
