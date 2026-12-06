import { expect, test } from "@playwright/test";
import { captureInitOutputs } from "../scripts/init-output";

test.describe("US-SITE-12 Follow the installation guide for my framework", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows the lead and the framework tabs, without Astro or TanStack Start yet", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expect(
      page.getByText(
        "Set up Kolam in a new or existing React project. The CLI detects your framework, writes kolam.json and adds the theme tokens to your CSS.",
      ),
    ).toBeVisible();
    const tabs = page.getByRole("tablist", { name: "Framework" }).getByRole("tab");
    await expect(tabs).toHaveText(["Next.js", "Vite", "React Router", "Manual"]);
    await expect(page.getByRole("tab", { name: "Astro" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "TanStack Start" })).toHaveCount(0);
  });

  test("walks through the four Next.js steps", async ({ page }) => {
    await page.goto("/docs/installation");
    await expect(page.getByRole("tab", { name: "Next.js" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const article = page.locator("article");
    await expect(article.getByRole("heading", { level: 2 })).toHaveText([
      "1. Create a project",
      "2. Run init",
      "3. Add a component",
      "4. Use it",
    ]);
    await expect(
      article.getByText(
        "Skip this step if you already have a Next.js project with Tailwind CSS 4.",
      ),
    ).toBeVisible();
    await expect(
      article.locator("pre", { hasText: "npx create-next-app@latest my-app" }),
    ).toBeVisible();
    await expect(
      article.locator("pre", { hasText: "npx kolamui add button dialog" }),
    ).toBeVisible();
    await expect(
      article.locator("pre", { hasText: "<Button>Save changes</Button>" }),
    ).toBeVisible();
  });

  test("shows the real kolam init --yes output for each framework", async ({ page }) => {
    const outputs = await captureInitOutputs();
    await page.goto("/docs/installation");
    for (const [tab, id] of [
      ["Next.js", "next"],
      ["Vite", "vite"],
      ["React Router", "react-router"],
    ] as const) {
      await page.getByRole("tab", { name: tab }).click();
      const terminal = page.locator(`pre[data-terminal="${id}"]`);
      const expected = [`$ ${outputs.command}`, ...(outputs.frameworks[id].lines ?? [])].join("\n");
      await expect(terminal).toHaveText(expected, { useInnerText: true });
    }
  });

  test("shows the Radix callout", async ({ page }) => {
    await page.goto("/docs/installation");
    await expect(page.locator("[data-slot=alert]")).toHaveText(
      'Using Radix already? Choose Radix at the Primitives prompt, or set "primitives": "radix" in kolam.json. Components without a Radix version fall back to Base UI and the CLI tells you which.',
    );
  });

  test("lists the packages, the tokens CSS and a minimal kolam.json on the Manual tab", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await page.getByRole("tab", { name: "Manual" }).click();
    const article = page.locator("article");
    await expect(
      article.locator("pre", { hasText: "npm install clsx tailwind-merge tailwind-variants" }),
    ).toBeVisible();
    await expect(article.locator("pre", { hasText: "/* kolam:theme kolam */" })).toBeVisible();
    const config = article.locator("pre", { hasText: '"$schema"' });
    await expect(config).toBeVisible();
    await expect(config).not.toContainText('"tsx"');
  });

  test("keeps the chosen framework when I open another docs page with framework tabs", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await page.getByRole("tab", { name: "Vite" }).click();
    await page.goto("/docs");
    await page.goto("/docs/installation");
    await expect(page.getByRole("tab", { name: "Vite" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator('pre[data-terminal="vite"]')).toBeVisible();
  });

  test("copies a command without the $ prompt", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/installation");
    const terminal = page.locator("[data-slot=code-block]", {
      has: page.locator('pre[data-terminal="next"]'),
    });
    await terminal.getByRole("button", { name: "Copy" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui@latest init --yes",
    );
    const add = page.locator("[data-slot=code-block]", {
      hasText: "npx kolamui add button dialog",
    });
    await add.getByRole("button", { name: "Copy" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui add button dialog",
    );
  });
});
