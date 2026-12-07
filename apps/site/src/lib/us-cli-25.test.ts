import { registryItem } from "@kolamui/schema";
import { describe, expect, it } from "vitest";
import { buildSample } from "./publish-sample";

describe("US-CLI-25", () => {
  it("builds the sample registry with the CLI's checks: version, status and sha256 per item", async () => {
    const { items, indexLine } = await buildSample();
    expect(items.map((item) => item.name)).toEqual(["data-card", "acme-theme", "invoice-01"]);
    expect(indexLine).toBe("✔ public/r/index.json index of 3 items");
    for (const item of items) {
      const built = registryItem.parse(JSON.parse(item.json));
      expect(built.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(["stable", "preview"]).toContain(built.status);
      for (const file of built.files) expect(file.sha256).toMatch(/^sha256-/);
      expect(item.line).toMatch(new RegExp(`^✔ ${item.name} → public/r/${item.name}\\.json · `));
    }
    expect(items[1]?.line).toMatch(/· \d+ tokens? ·/);
  });
});
