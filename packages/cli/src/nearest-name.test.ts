import { describe, expect, it } from "vitest";
import { nearestName } from "./nearest-name";

const names = ["badge", "button", "card", "date-picker", "tabs"];

describe("nearestName", () => {
  it("finds the name behind a typo", () => {
    expect(nearestName("buton", names)).toBe("button");
    expect(nearestName("crad", names)).toBe("card");
    expect(nearestName("datepicker", names)).toBe("date-picker");
  });

  it("suggests nothing when no name is close", () => {
    expect(nearestName("spreadsheet", names)).toBeUndefined();
    expect(nearestName("ab", names)).toBeUndefined();
  });
});
