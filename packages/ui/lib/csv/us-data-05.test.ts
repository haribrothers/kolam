import { describe, expect, it } from "vitest";
import { BYTE_ORDER_MARK, csvField, toCsv } from "./csv";

describe("US-DATA-05 export rows to CSV", () => {
  it("quotes and escapes commas, quotes and line breaks per RFC 4180", () => {
    expect(csvField("Iyer, Meera")).toBe('"Iyer, Meera"');
    expect(csvField('Say "hi"')).toBe('"Say ""hi"""');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField("plain")).toBe("plain");
  });

  it.each(["=SUM(A1)", "+1", "-2", "@cmd", "\tx", "\rx"])(
    "prefixes text starting %j with an apostrophe",
    (text) => {
      expect(csvField(text).replace(/^"/, "").startsWith(`'${text[0]}`)).toBe(true);
    },
  );

  it("writes numbers as plain numbers, a negative refund with no apostrophe, and empty values as empty fields", () => {
    expect(csvField(-120)).toBe("-120");
    expect(csvField(4810)).toBe("4810");
    expect(csvField(null)).toBe("");
    expect(csvField(undefined)).toBe("");
  });

  it("starts with a byte order mark, uses the column titles as headers and ends lines in CRLF", () => {
    const csv = toCsv(
      [
        { name: "Meera Iyer", mrr: 4810 as number | null },
        { name: "Ravi Kumar", mrr: null },
      ],
      [
        { header: "Customer", value: (row) => row.name },
        { header: "MRR", value: (row) => row.mrr },
      ],
    );
    expect(csv.startsWith(BYTE_ORDER_MARK)).toBe(true);
    expect(csv.slice(1)).toBe("Customer,MRR\r\nMeera Iyer,4810\r\nRavi Kumar,\r\n");
  });
});
