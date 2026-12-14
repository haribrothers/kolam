// @vitest-environment node
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  customerCount,
  matchesFilters,
  matchesSearch,
  seatCount,
  summaryLine,
} from "../blocks/data-table-01/data-table-01";
import { customers, sampleSelection } from "../blocks/data-table-01/sample-data";
import { largeCustomers } from "../blocks/data-table-01/sample-data-large";

const item = JSON.parse(
  await readFile(new URL("../blocks/data-table-01/item.json", import.meta.url), "utf8"),
) as { kind: string; packages: string[]; uses: string[] };

const byMrr = [...customers].sort((a, b) => (b.mrr ?? 0) - (a.mrr ?? 0));
const count = (status: string) => customers.filter((c) => c.status === status).length;

describe("US-DATA-01 Install the data table with sorting and pages", () => {
  it("is a block that uses every item the spec lists, the csv lib and TanStack Table", () => {
    expect(item.kind).toBe("block");
    expect(item.packages).toEqual(["@tanstack/react-table"]);
    expect(item.uses).toEqual(
      expect.arrayContaining([
        "data-table",
        "table",
        "checkbox",
        "badge",
        "avatar",
        "button",
        "dropdown-menu",
        "pagination",
        "select",
        "input",
        "input-group",
        "popover",
        "alert-dialog",
        "toast",
        "empty-state",
        "skeleton",
        "segmented-control",
        "drawer",
        "radio-group",
        "csv",
      ]),
    );
  });

  it("ships 48 customers: 24 Active, 7 Trial, 9 Past due and 8 Cancelled", () => {
    expect(customers).toHaveLength(48);
    expect(new Set(customers.map((c) => c.id)).size).toBe(48);
    expect([count("Active"), count("Trial"), count("Past due"), count("Cancelled")]).toEqual([
      24, 7, 9, 8,
    ]);
  });

  it("has no MRR for Trial and Cancelled customers, so they sort as 0", () => {
    for (const customer of customers) {
      const none = customer.status === "Trial" || customer.status === "Cancelled";
      expect(customer.mrr === null, customer.name).toBe(none);
    }
    expect(byMrr.slice(0, 8).map((c) => c.name)[0]).toBe("Meera Iyer");
    expect(byMrr.at(-1)?.mrr ?? 0).toBe(0);
  });

  it("ships a 10,000-row sample for the virtualized table", () => {
    expect(largeCustomers).toHaveLength(10_000);
    expect(new Set(largeCustomers.map((c) => c.id)).size).toBe(10_000);
  });
});

describe("US-DATA-02 Filter rows by text and by facets", () => {
  it("matches the name or email, ignoring case, and treats blank text as no filter", () => {
    const pri = customers.filter((c) => matchesSearch(c, "PRI"));
    expect(pri.length).toBeGreaterThan(0);
    for (const c of pri) expect(`${c.name} ${c.email}`.toLowerCase()).toContain("pri");
    expect(customers.filter((c) => matchesSearch(c, "   "))).toHaveLength(48);
  });

  it("needs a row to match every facet with values picked", () => {
    const activeOrTrial = customers.filter((c) =>
      matchesFilters(c, "", { status: ["Active", "Trial"] }),
    );
    expect(activeOrTrial).toHaveLength(31);
    const businessOnly = customers.filter((c) =>
      matchesFilters(c, "", { status: ["Active", "Trial"], plan: ["Business"] }),
    );
    for (const c of businessOnly) {
      expect(c.plan).toBe("Business");
      expect(["Active", "Trial"]).toContain(c.status);
    }
  });
});

describe("US-DATA-03 Select rows and act on them together", () => {
  it("starts with Arjun Shah and Ravi Kumar selected", () => {
    expect(sampleSelection.map((id) => customers.find((c) => c.id === id)?.name).sort()).toEqual([
      "Arjun Shah",
      "Ravi Kumar",
    ]);
  });

  it('counts "1 customer" and "2 customers"', () => {
    expect(customerCount(1)).toBe("1 customer");
    expect(customerCount(2)).toBe("2 customers");
  });
});

describe("US-DATA-07 Switch between cards and a table on phones", () => {
  it('reads "1 seat", not "1 seats"', () => {
    expect(seatCount(1)).toBe("1 seat");
    expect(seatCount(64)).toBe("64 seats");
  });
});

describe("US-DATA-08 Filter and sort from a sheet on phones", () => {
  it("sums up the sort and the count", () => {
    expect(summaryLine([{ id: "mrr", desc: true }], 48)).toBe(
      "Sorted by MRR, highest first · 48 customers",
    );
    expect(summaryLine([{ id: "mrr", desc: true }], 31)).toBe(
      "Sorted by MRR, highest first · 31 customers",
    );
  });
});
