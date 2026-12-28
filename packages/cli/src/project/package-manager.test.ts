import { describe, expect, it } from "vitest";
import { addCommand, windowsLine } from "./package-manager";

describe("the line Windows' shell runs", () => {
  it("quotes a version the shell would read as its own marks", () => {
    expect(windowsLine(addCommand("npm", ["date-fns@^4", "clsx", "@kolamui/motion"]))).toBe(
      'npm install "date-fns@^4" clsx @kolamui/motion',
    );
    expect(windowsLine(addCommand("pnpm", ["react-router@>=7 <9"]))).toBe(
      'pnpm add "react-router@>=7 <9"',
    );
  });

  it("keeps a quote in a package's name from ending the quotes early", () => {
    expect(windowsLine(["npm", "install", 'a" & calc "'])).toBe('npm install "a & calc "');
  });
});

describe("Kolam's own packages", () => {
  const packages = ["@base-ui/react@^1", "@kolamui/icons", "@kolamui/motion", "clsx"];

  it("come from the same canary as the CLI", () => {
    const canary = "0.0.0-canary-1a2b3c4";
    expect(addCommand("npm", packages, canary)).toEqual([
      "npm",
      "install",
      "@base-ui/react@^1",
      `@kolamui/icons@${canary}`,
      `@kolamui/motion@${canary}`,
      "clsx",
    ]);
  });

  it("keep a version an item names", () => {
    expect(addCommand("pnpm", ["@kolamui/motion@^1"], "0.0.0-canary-1a2b3c4")).toEqual([
      "pnpm",
      "add",
      "@kolamui/motion@^1",
    ]);
  });

  it("have no version with a stable CLI, so npm gives the newest release", () => {
    expect(addCommand("npm", packages, "1.2.0")).toEqual(["npm", "install", ...packages]);
  });
});
