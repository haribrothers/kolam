import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page, width: number, query = "") => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/preview/hero-02${query}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
};

async function places(page: Page) {
  const box = async (name: string) => {
    const found =
      name === "shot"
        ? page.getByRole("img", { name: "Lumen dashboard preview" })
        : page.getByRole(name === "title" ? "heading" : "link", {
            name: name === "title" ? /^See every metric/ : name,
          });
    const bounds = await found.boundingBox();
    if (!bounds) throw new Error(`${name} isn't on the page`);
    return { ...bounds, right: bounds.x + bounds.width, bottom: bounds.y + bounds.height };
  };
  return {
    title: await box("title"),
    action: await box("Start free trial"),
    shot: await box("shot"),
  };
}

test.describe("US-BLK-16 Split hero with a product shot", () => {
  test("puts the copy left and the product shot right from 1024 px", async ({ page }) => {
    for (const width of [1024, 1280]) {
      await open(page, width);
      const { title, action, shot } = await places(page);
      expect(title.right, `${width} px`).toBeLessThanOrEqual(shot.x);
      expect(action.right, `${width} px`).toBeLessThanOrEqual(shot.x);
      expect(shot.y, `${width} px`).toBeLessThan(action.bottom);
    }
  });

  test("stacks under 1024 px, with the product shot below the actions", async ({ page }) => {
    for (const width of [1023, 768, 390]) {
      await open(page, width);
      const { action, shot } = await places(page);
      expect(shot.y, `${width} px`).toBeGreaterThanOrEqual(action.bottom);
    }
  });

  test("swaps the columns in a right-to-left page", async ({ page }) => {
    await open(page, 1280, "?dir=rtl");
    const { title, shot } = await places(page);
    expect(shot.right).toBeLessThanOrEqual(title.x);
  });

  test("draws an area chart below the stat cards, whose numbers fit at every width", async ({
    page,
  }) => {
    for (const width of [390, 768, 1280]) {
      await open(page, width);
      const shot = page.getByRole("img", { name: "Lumen dashboard preview" });
      await shot.scrollIntoViewIfNeeded();
      const area = shot.locator(".recharts-area-area");
      await expect(area).toBeVisible();
      const card = await shot.locator("[data-slot=stat-card]").last().boundingBox();
      const chart = await area.boundingBox();
      expect((chart?.y ?? 0) >= (card?.y ?? 0) + (card?.height ?? 0)).toBe(true);
      // The whole plot stays inside the picture.
      const plot = await shot.locator("[data-slot=chart]").boundingBox();
      const frame = await shot.boundingBox();
      for (const box of [plot, await shot.locator(".recharts-surface").first().boundingBox()]) {
        expect((box?.y ?? 0) + (box?.height ?? 0), `${width} px`).toBeLessThanOrEqual(
          (frame?.y ?? 0) + (frame?.height ?? 0),
        );
      }
      const clipped = await shot
        .locator("[data-slot=stat-card]")
        .evaluateAll((cards) => cards.filter((el) => el.scrollWidth > el.clientWidth).length);
      expect(clipped, `${width} px`).toBe(0);
    }
  });

  test("overlaps its four avatars", async ({ page }) => {
    await open(page, 1280);
    const boxes = await page
      .locator("[data-slot=avatar-group] [data-slot=avatar]")
      .evaluateAll((avatars) =>
        avatars.map((avatar) => {
          const { left, right } = avatar.getBoundingClientRect();
          return { left, right };
        }),
      );
    expect(boxes).toHaveLength(4);
    for (const [index, box] of boxes.slice(1).entries()) {
      expect(box.left).toBeLessThan(boxes[index]?.right ?? 0);
    }
  });
});
