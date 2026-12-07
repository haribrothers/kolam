import map from "kolamui/migrate/shadcn-map.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import { shadcnTables } from "./shadcn-map";

describe("US-CLI-51", () => {
  it("builds both mapping tables from the map the migration uses", () => {
    const tables = shadcnTables(map);
    expect(tables.variables).toContainEqual({ from: "--card", to: "--surface" });
    expect(tables.variables).toContainEqual({ from: "--destructive", to: "--danger" });
    expect(tables.components).toContainEqual({ from: "sheet", to: "sheet" });
    expect(tables.components).toContainEqual({ from: "sonner", to: "toast" });
    expect(tables.variables).toHaveLength(Object.keys(map.variables).length);
  });

  it("leaves out components without a Kolam match, and refuses a map without tables", () => {
    const tables = shadcnTables({
      variables: { "--card": "--surface" },
      components: { form: { kolam: null }, sheet: { kolam: "sheet" } },
    });
    expect(tables.components).toEqual([{ from: "sheet", to: "sheet" }]);
    expect(() => shadcnTables({})).toThrow(/no variables or components/);
  });
});
