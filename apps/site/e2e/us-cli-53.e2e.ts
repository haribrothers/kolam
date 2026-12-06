import { expect, test } from "@playwright/test";
import { commandId, heldBack } from "../src/lib/cli-reference";
import { cliReference } from "./support/cli-reference";

const reference = cliReference();
// A command of a later phase isn't in today's CLI; if it appears early, the page leaves it out.
const commands = reference.commands.filter(
  (command) => !command.group && !(command.name in heldBack),
);

test.describe("US-CLI-53 Look up every command on the CLI reference page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/cli");
  });

  test("lists every command the CLI defines, with usage, description and flags", async ({
    page,
  }) => {
    await expect(page.getByRole("heading", { level: 1, name: "CLI reference" })).toBeVisible();
    await expect(page.locator("main")).toContainText(`kolam ${reference.version}`);
    const headings = page.locator("main h3");
    const shown = await headings.allInnerTexts();
    expect([...shown].sort()).toEqual(commands.map((command) => `kolam ${command.name}`).sort());

    for (const command of commands) {
      const heading = page.locator(`#${commandId(command.name)}`);
      await expect(heading).toHaveText(`kolam ${command.name}`);
    }
    const main = page.locator("main");
    for (const command of commands) {
      await expect(main).toContainText(command.usage);
      await expect(main).toContainText(command.description);
    }
    const add = page.getByRole("table").filter({ hasText: "--dry-run" }).first();
    await expect(add.locator("thead th")).toHaveText(["Flag", "Type", "Default", "Description"]);
    // Commands of later phases are left out.
    for (const name of ["publish", "pull", "login", "logout", "whoami", "yank"]) {
      await expect(page.locator(`#${commandId(name)}`)).toHaveCount(0);
    }
  });

  test("lists the global flags, exit codes and environment variables", async ({ page }) => {
    const flags = page.getByRole("table").filter({ hasText: "--verbose" });
    const shown = await flags.locator("tbody tr td:first-child").allInnerTexts();
    for (const flag of ["--cwd", "--json", "--yes", "--verbose", "--strict"]) {
      expect(shown.some((cell) => cell.includes(flag))).toBe(true);
    }

    const codes = page.getByRole("table").filter({ hasText: "Error codes" });
    await expect(codes.locator("tbody tr td:first-child")).toHaveText(["0", "1", "2", "3"]);
    await expect(codes.locator("tbody tr").nth(1)).toContainText("E_VALIDATION");
    await expect(codes.locator("tbody tr").nth(2)).toContainText("E_MERGE_UNRESOLVED");
    await expect(codes.locator("tbody tr").nth(3)).toContainText("E_FORBIDDEN");

    const environment = page.getByRole("table").filter({ hasText: "NO_COLOR" });
    const names = await environment.locator("tbody tr td:first-child").allInnerTexts();
    for (const name of ["GITHUB_TOKEN", "CI", "NO_COLOR", "DO_NOT_TRACK", "KOLAM_TELEMETRY"]) {
      expect(names).toContain(name);
    }
  });

  test("an outline link scrolls to its command and sets the hash", async ({ page }) => {
    const outline = page.getByRole("navigation", { name: "On this page" }).last();
    await outline.getByRole("link", { name: "kolam add", exact: true }).click();
    await expect(page).toHaveURL(/#kolam-add$/);
    await expect(page.locator("#kolam-add")).toBeInViewport();
  });

  test("links to the kolam init page, and fits a phone", async ({ page }) => {
    await expect(
      page.locator("main").getByRole("link", { name: "kolam init", exact: true }).first(),
    ).toHaveAttribute("href", "/docs/cli/init");
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
