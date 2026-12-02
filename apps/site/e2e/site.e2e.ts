import { expect, test } from "@playwright/test";

test("the home page says Kolam isn't released yet", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Kolam" })).toBeVisible();
  await expect(page.getByText(/private alpha/)).toBeVisible();
});

test("an unknown preview is a 404", async ({ request }) => {
  const response = await request.get("/preview/not-a-component");
  expect(response.status()).toBe(404);
});

test("previews load the token CSS, so dark mode really is dark", async ({ page }) => {
  const background = async (query: string) => {
    await page.goto(`/preview/placeholder?${query}`);
    return page.getByRole("main").evaluate((main) => getComputedStyle(main).backgroundColor);
  };
  expect(await background("mode=light")).toBe("rgb(255, 255, 255)");
  expect(await background("mode=dark")).toBe("rgb(15, 15, 17)");
});
