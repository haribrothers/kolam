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
