import { expect, test } from "@playwright/test";

test.describe("US-CLI-20 Learn the five rules on Build on Kolam", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/build-on-kolam");
  });

  test("lists the five rules in the outline", async ({ page }) => {
    for (const heading of [
      "1 · Add a variant",
      "2 · Build from Kolam pieces",
      "3 · Style with tokens, never raw values",
      "4 · Work with both primitives",
      "5 · Stay in sync with Kolam",
      "Share what you built",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }
  });

  test("the variant picker changes the button and its code", async ({ page }) => {
    const picker = page.getByRole("region", { name: "Preview · pick a variant" });
    const preview = picker.getByTestId("variant-preview").getByRole("button");
    await expect(picker.getByRole("group", { name: "Variant" }).getByRole("button")).toHaveText([
      "Default",
      "Secondary",
      "Outline",
      "Ghost",
      "Delete",
      "Brand",
    ]);
    await expect(picker).toContainText('<Button variant="brand">');
    await expect(preview).toHaveText("Brand");

    await picker.getByRole("group", { name: "Variant" }).getByText("Outline").click();
    await expect(preview).toHaveText("Outline");
    await expect(picker).toContainText('<Button variant="outline">');
    await picker.getByRole("group", { name: "Variant" }).getByText("Delete").click();
    await expect(picker).toContainText('<Button variant="destructive">');
  });

  test("shows a component composed from Kolam pieces and what uses does", async ({ page }) => {
    await expect(page.getByText("Compose; don't copy the insides.")).toBeVisible();
    const source = page.locator("[data-starter-component]");
    await expect(source).toContainText("registry/ui/data-card.tsx");
    await expect(source).toContainText('from "@/components/ui/card"');
    await expect(source).toContainText('from "@/components/ui/badge"');
    const entry = page.locator("[data-starter-manifest]");
    await expect(entry).toContainText("kolam-registry.json");
    const manifest = JSON.parse(((await entry.locator("pre").textContent()) ?? "").trim());
    expect(manifest.uses).toEqual(expect.arrayContaining(["card", "badge"]));
    await expect(page.getByText("What uses does")).toBeVisible();
    await expect(
      page.getByText(
        "Anyone who runs kolam add @acme/data-card also gets Kolam's card and badge, if they don't have them. If they changed their own button or card, Kolam leaves their version alone.",
      ),
    ).toBeVisible();
  });

  test("the For / Use / Not table strikes through raw values", async ({ page }) => {
    const table = page.getByRole("table").filter({ hasText: "Control height" });
    await expect(table.locator("thead th")).toHaveText(["For", "Use", "Not"]);
    await expect(table.locator("tbody tr td:first-child")).toHaveText([
      "Colour",
      "Corners",
      "Control height",
      "Motion",
      "Text colour",
    ]);
    await expect(table.locator("tbody del")).toHaveCount(5);
  });

  test("the sample card re-renders in each theme", async ({ page }) => {
    const sample = page.getByTestId("theme-sample");
    await expect(sample).toContainText("Active members");
    await expect(sample).toContainText("1,284");
    await expect(sample).toContainText("+12%");
    const button = sample.getByRole("button", { name: "View members" });
    const colour = () => button.evaluate((node) => getComputedStyle(node).backgroundColor);
    const kolam = await colour();
    const themes = page.getByRole("radiogroup", { name: "Theme" });
    await themes.getByText("Peacock").click();
    await expect(sample).toHaveAttribute("data-sample-theme", "peacock");
    await expect.poll(colour).not.toBe(kolam);
    const peacock = await colour();
    await themes.getByText("Acme").click();
    await expect(sample).toHaveAttribute("data-sample-theme", "acme");
    await expect.poll(colour).not.toBe(peacock);
  });

  test("covers both primitives, staying in sync and sharing", async ({ page }) => {
    for (const title of [
      "Import from your UI folder",
      "Say what you support",
      "Let the checks prove it",
    ]) {
      await expect(page.locator('[data-slot="card"]').filter({ hasText: title })).toBeVisible();
    }
    await expect(page.getByText("$ npx kolamui diff button")).toBeVisible();
    await expect(
      page.getByText("✔ Updated button.tsx to 1.4.0. Your brand variant is kept."),
    ).toBeVisible();

    await expect(page.getByRole("link", { name: /Start a registry →/ })).toHaveAttribute(
      "href",
      "/docs/start-a-registry",
    );
    const publish = page.getByRole("link", { name: /Publish a registry →/ });
    await expect(publish).toHaveAttribute("href", "/docs/publish-a-registry");
    const publishCard = page
      .locator('[data-slot="card"]')
      .filter({ hasText: "Publish a registry →" });
    await expect(publishCard).toContainText("Host it yourself.");
    await expect(publishCard).not.toContainText("Kolam Cloud");
    await expect(page.getByText("List it on the Marketplace")).toHaveCount(0);

    await page.getByRole("link", { name: "See a merge with conflicts →" }).click();
    await expect(page).toHaveURL(/\/docs\/merging-updates$/);
  });
});
