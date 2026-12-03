import { describe, expect, it } from "vitest";
import { createProgram } from "./program";
import { cliVersion } from "./version";

describe("kolam program", () => {
  it("is called kolam and reports its version", () => {
    let output = "";
    const program = createProgram("1.2.3")
      .exitOverride()
      .configureOutput({ writeOut: (text) => (output += text) });
    expect(() => program.parse(["node", "kolam", "--version"])).toThrow();
    expect(program.name()).toBe("kolam");
    expect(output.trim()).toBe("1.2.3");
  });

  it("reads its version from package.json", () => {
    expect(cliVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });
});
