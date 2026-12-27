import { describe, expect, it } from "vitest";
import { blockCode } from "../../scripts/gallery-data.ts";

describe("US-BLK-40 A block that brings photos", () => {
  it("lists a photo by the address it is served at, without its bytes", () => {
    const item = {
      name: "shelf-01",
      kind: "block",
      title: "Shelf",
      files: [
        { path: "images/shelf/cup.jpg", content: "/9j/", encoding: "base64" as const },
        { path: "shelf-01.tsx", content: "shelf" },
      ],
    };
    expect(blockCode(item).files).toEqual([
      { path: "shelf-01.tsx", code: "shelf" },
      { path: "images/shelf/cup.jpg", code: "", picture: "/images/shelf/cup.jpg" },
    ]);
  });
});
