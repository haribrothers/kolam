import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`Field (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/field?primitives=${primitives}`);
    });

    test("shows the error after the person leaves the field, not while typing", async ({
      page,
    }) => {
      const email = page.getByRole("textbox", { name: "Work email" });
      await email.fill("");
      await email.pressSequentially("maya@");
      await expect(page.getByText("Enter a full email address")).toHaveCount(0);
      await page.keyboard.press("Tab");
      await expect(page.getByText("Enter a full email address")).toBeVisible();
      await expect(email).toHaveAttribute("aria-invalid", "true");
      await expect(email).toHaveAccessibleDescription("Enter a full email address");
      const danger = await email.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.color = "var(--danger)";
        document.body.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      });
      // The border colour eases in over --duration-fast; poll for where it settles.
      await expect
        .poll(() => email.evaluate((el) => getComputedStyle(el).borderColor))
        .toBe(danger);
    });

    test("puts the label to the left from 640 px and above the control below it", async ({
      page,
    }) => {
      const geometry = async () => {
        const field = page.locator("[data-slot=field][data-orientation=horizontal]");
        const label = await field.locator("label").boundingBox();
        const input = await field.getByRole("textbox").boundingBox();
        return { label, input };
      };
      await page.setViewportSize({ width: 1024, height: 900 });
      const wide = await geometry();
      expect((wide.label?.x ?? 0) + (wide.label?.width ?? 0)).toBeLessThanOrEqual(
        wide.input?.x ?? 0,
      );
      await page.setViewportSize({ width: 480, height: 900 });
      const narrow = await geometry();
      expect((narrow.label?.y ?? 0) + (narrow.label?.height ?? 0)).toBeLessThanOrEqual(
        narrow.input?.y ?? 0,
      );
    });
  });
}
