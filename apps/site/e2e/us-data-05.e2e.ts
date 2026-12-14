import { readFile } from "node:fs/promises";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

async function download(page: Page, button: Locator): Promise<{ name: string; text: string }> {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  const text = await readFile((await file.path()) as string, "utf8");
  return { name: file.suggestedFilename(), text };
}

test.describe("US-DATA-05 Export rows to CSV", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("downloads every filtered row, in sort order, with the visible columns", async ({
    page,
  }) => {
    const block = await openTable(page);
    await block
      .locator("[data-slot=selection-bar]")
      .getByRole("button", { name: "Clear", exact: true })
      .click();
    const { name, text } = await download(page, block.getByRole("button", { name: "Export CSV" }));
    expect(name).toBe("customers.csv");
    expect(text.startsWith("﻿")).toBe(true);
    const lines = text.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe("Customer,Status,Plan,MRR,Seats,Last active");
    expect(lines).toHaveLength(49);
    expect(lines[1]).toBe("Meera Iyer,Active,Business,4810,64,5 min ago");
    // A customer with no MRR has an empty field.
    expect(lines.some((line) => line.startsWith("Ravi Kumar,Trial,Pro,,3,"))).toBe(true);
    // A name with an apostrophe stays as it is: only formula characters at the start are guarded.
    expect(lines.some((line) => line.startsWith("Xavier D'Souza,"))).toBe(true);
  });

  test("exports only the selected rows from the selection bar", async ({ page }) => {
    const block = await openTable(page);
    const { text } = await download(
      page,
      block
        .locator("[data-slot=selection-bar]")
        .getByRole("button", { name: "Export", exact: true }),
    );
    const lines = text.slice(1).trimEnd().split("\r\n");
    expect(lines.slice(1).map((line) => line.split(",")[0])).toEqual(["Arjun Shah", "Ravi Kumar"]);
  });
});
