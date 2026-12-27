import { describe, expect, it } from "vitest";
import { blockCode } from "../../scripts/gallery-data.ts";

const item = {
  name: "menu-01",
  kind: "block",
  title: "Menu",
  files: [
    { path: "data.ts", content: "data" },
    { path: "menu-01.tsx", content: "base ui" },
  ],
};

describe("US-BLK-08 Read and copy a block's code", () => {
  it("takes every file from the built item, the block's own file first", () => {
    expect(blockCode(item)).toEqual({
      files: [
        { path: "menu-01.tsx", code: "base ui" },
        { path: "data.ts", code: "data" },
      ],
    });
  });

  it("keeps the Radix files of a block that has its own", () => {
    const variants = { radix: { files: [{ path: "menu-01.tsx", content: "radix" }] } };
    expect(blockCode({ ...item, variants }).radix).toEqual([
      { path: "menu-01.tsx", code: "radix" },
    ]);
  });
});
