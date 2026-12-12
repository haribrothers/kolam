import { expect, type Page, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`Field (${primitives})`, () => {
    test("shows the error after the person leaves the field, not while typing", async ({
      page,
    }) => {
      await page.goto(`/preview/field?example=sign-up-form&primitives=${primitives}`);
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
      await page.goto(`/preview/field?example=horizontal-settings&primitives=${primitives}`);
      const geometry = async () => {
        const field = page.locator("[data-slot=field][data-label-placement=side]").first();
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

/** The Email input and its floating label. */
async function floating(page: Page) {
  const email = page.getByRole("textbox", { name: "Email" });
  const label = page.locator("[data-slot=field-float] label");
  return { email, label };
}

const colour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);

test.describe("Field with a floating label", () => {
  test("sits in the control, 16 px taller, and rises to 80 % at the top on focus in accent-text", async ({
    page,
  }) => {
    await page.goto("/preview/field");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const above = await page.getByRole("textbox", { name: "Email" }).boundingBox();
    await page.goto("/preview/field?p.labelPlacement=floating");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const { email, label } = await floating(page);
    const box = await email.boundingBox();
    expect(Math.round((box?.height ?? 0) - (above?.height ?? 0))).toBe(16);
    await expect(label).toHaveAttribute("for", (await email.getAttribute("id")) ?? "");
    // At rest the label sits in the middle, where a placeholder would be; the placeholder hides.
    const rest = await label.boundingBox();
    const middle = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(Math.abs((rest?.y ?? 0) + (rest?.height ?? 0) / 2 - middle)).toBeLessThan(3);
    expect(await email.evaluate((el) => getComputedStyle(el, "::placeholder").color)).toBe(
      "rgba(0, 0, 0, 0)",
    );
    await email.focus();
    const accent = await colour(page, "--accent-text");
    await expect.poll(() => label.evaluate((el) => getComputedStyle(el).color)).toBe(accent);
    await expect.poll(() => label.evaluate((el) => getComputedStyle(el).scale)).toBe("0.8");
    const risen = await label.boundingBox();
    expect(risen?.y ?? 0).toBeLessThan(rest?.y ?? 0);
    expect(risen?.y ?? 0).toBeGreaterThan(box?.y ?? 0);
    expect(await email.evaluate((el) => getComputedStyle(el, "::placeholder").color)).not.toBe(
      "rgba(0, 0, 0, 0)",
    );
    // With a value it stays up once focus leaves.
    await email.fill("sam@example.com");
    await page.keyboard.press("Tab");
    await expect.poll(() => label.evaluate((el) => getComputedStyle(el).scale)).toBe("0.8");
  });

  test("turns danger-coloured with an error and keeps the help below the control", async ({
    page,
  }) => {
    await page.goto("/preview/field?p.labelPlacement=floating&p.error=true");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const { email, label } = await floating(page);
    const danger = await colour(page, "--danger-text");
    await expect.poll(() => label.evaluate((el) => getComputedStyle(el).color)).toBe(danger);
    const box = await email.boundingBox();
    const error = await page
      .getByText("Enter an email address like name@example.com.")
      .boundingBox();
    expect(error?.y ?? 0).toBeGreaterThan((box?.y ?? 0) + (box?.height ?? 0));
  });

  for (const primitives of ["base-ui", "radix"]) {
    test(`rests on an empty Select and rises once a value is chosen, ${primitives}`, async ({
      page,
    }) => {
      await page.goto(`/preview/field?example=floating-label&primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const scale = (name: string) =>
        page
          .locator("[data-slot=field-float]", { hasText: name })
          .locator("label")
          .evaluate((el) => getComputedStyle(el).scale);
      await expect.poll(() => scale("Plan")).toBe("0.8");
      await expect.poll(() => scale("Team size")).not.toBe("0.8");
      await page.getByRole("combobox", { name: "Team size" }).click();
      await page.getByRole("option", { name: "11 to 50" }).click();
      await page.locator("body").click({ position: { x: 2, y: 2 } });
      await expect.poll(() => scale("Team size")).toBe("0.8");
    });
  }

  test("moves without animating under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/preview/field?p.labelPlacement=floating");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const { label } = await floating(page);
    expect(await label.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
  });

  for (const look of ["flat", "glass", "brutal", "material", "enterprise"]) {
    for (const mode of ["light", "dark"]) {
      test(`stays inside the border in the ${look} look, ${mode}`, async ({ page }) => {
        await page.goto(
          `/preview/field?p.labelPlacement=floating&p.error=false&look=${look}&mode=${mode}`,
        );
        await expect(page.locator("main[data-ready]")).toBeVisible();
        if (look !== "flat") await expect(page.locator("body")).toHaveAttribute("data-look", look);
        const { email, label } = await floating(page);
        await email.fill("sam@example.com");
        await expect.poll(() => label.evaluate((el) => getComputedStyle(el).scale)).toBe("0.8");
        const inside = await email.evaluate(
          (input, labelElement) => {
            const box = input.getBoundingClientRect();
            const style = getComputedStyle(input);
            const top = box.top + Number.parseFloat(style.borderTopWidth);
            const bottom = box.bottom - Number.parseFloat(style.borderBottomWidth);
            const text = (labelElement as HTMLElement).getBoundingClientRect();
            return text.top >= top && text.bottom <= bottom && text.left > box.left;
          },
          await label.elementHandle(),
        );
        expect(inside).toBe(true);
      });
    }
  }
});
