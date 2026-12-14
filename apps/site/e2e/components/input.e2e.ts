import { expect, type Locator, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

const tokenColour = (input: Locator, token: string) =>
  input.evaluate((_el, name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, token);

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`Input (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/input?primitives=${primitives}`);
    });

    test("is 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
      const height = (name: string) =>
        page
          .getByRole("textbox", { name, exact: true })
          .evaluate((el) => el.getBoundingClientRect().height);
      expect(await height("Small")).toBe(32);
      expect(await height("Medium")).toBe(38);
      expect(await height("Large")).toBe(44);
    });

    test("focus turns the border ring-coloured with the halo", async ({ page }) => {
      const email = page.getByRole("textbox", { name: "Email", exact: true });
      await email.click();
      // The border colour eases in over --duration-fast; poll for where it settles.
      await expect
        .poll(() => email.evaluate((el) => getComputedStyle(el).borderColor))
        .toBe(await tokenColour(email, "--ring"));
      expect(await email.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
    });

    test("invalid uses the danger border and the invalid halo", async ({ page }) => {
      const work = page.getByRole("textbox", { name: "Work email" });
      await expect
        .poll(() => work.evaluate((el) => getComputedStyle(el).borderColor))
        .toBe(await tokenColour(work, "--danger"));
      expect(await work.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
    });

    test("Esc clears a search field", async ({ page }) => {
      const search = page.getByRole("searchbox", { name: "Search" });
      await expect(search).toHaveValue("Button");
      await search.press("Escape");
      await expect(search).toHaveValue("");
    });

    test("the text never runs under the start icon or the end content", async ({ page }) => {
      const search = page.getByRole("searchbox", { name: "Search" });
      const layout = await search.evaluate((el) => {
        const root = el.closest("[data-slot=input]") as HTMLElement;
        const slots = [...root.children].filter((child) => child !== el) as HTMLElement[];
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          textStart: box.left + Number.parseFloat(style.paddingLeft),
          textEnd: box.right - Number.parseFloat(style.paddingRight),
          startEnd: (slots[0] as HTMLElement).querySelector("svg")?.getBoundingClientRect().right,
          endStart: Math.min(
            ...[...(slots[1] as HTMLElement).children].map((c) => c.getBoundingClientRect().left),
          ),
        };
      });
      expect(layout.textStart).toBeGreaterThan(layout.startEnd as number);
      expect(layout.textEnd).toBeLessThanOrEqual(layout.endStart);
    });

    test("reveals the password, and the button then reads Hide password", async ({ page }) => {
      const show = page.getByRole("button", { name: "Show password" });
      const input = page.locator('input[aria-label="Password"]');
      await expect(input).toHaveAttribute("type", "password");
      await show.click();
      await expect(input).toHaveAttribute("type", "text");
      await expect(page.getByRole("button", { name: "Hide password" })).toBeFocused();
    });
  });
}

floatingLabelTests({
  item: "input",
  surface: "input",
  rise: async (field, page) => {
    await field.locator("input").fill("maya@acme.dev");
    await leave(page);
  },
});
