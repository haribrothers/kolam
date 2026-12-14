import { expect, type Page, test } from "@playwright/test";
import {
  editor,
  editorText,
  openFile,
  openPlayground,
  preview,
  previewShows,
  replaceCode,
  treeItem,
} from "./support/playground";

/** The preview's primary button colour, which the theme sets. */
async function buttonColour(page: Page): Promise<string> {
  return preview(page)
    .getByRole("button", { name: "Join waitlist" })
    .evaluate((element) => getComputedStyle(element).backgroundColor);
}

/**
 * Waits until the button shows a colour other than `from`. The preview reloads when the theme
 * changes, and a read during the reload fails, so a failed read just means "not yet".
 */
async function expectColourChange(page: Page, from: string): Promise<void> {
  await expect
    .poll(
      () =>
        buttonColour(page).then(
          (colour) => colour !== from,
          () => false,
        ),
      { timeout: 30_000 },
    )
    .toBe(true);
}

test.describe("US-SITE-30 Switch primitives and theme, add components, reset in the playground", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("switches every component file to Radix and records it, leaving App.tsx alone", async ({
    page,
  }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const app = await editorText(page);
    const primitives = page.getByRole("combobox", { name: "Primitives" });
    await expect(primitives).toHaveValue("base-ui");
    await expect(primitives.locator("option")).toHaveText(["Base UI", "Radix"]);

    await primitives.selectOption("radix");
    await expect(primitives).toHaveValue("radix");
    await openFile(page, "dialog.tsx");
    await expect(editor(page)).toContainText('from "radix-ui"');
    await openFile(page, "kolam.json");
    await expect(editor(page)).toContainText('"primitives": "radix"');
    await page.getByRole("tab", { name: "App.tsx" }).click();
    expect(await editorText(page)).toBe(app);
    // The preview runs the Radix files.
    await previewShows(page, "Join the waitlist");
    await expect(page.getByTestId("preview-error")).toHaveCount(0);
  });

  test("warns before replacing an edited component file, and can be cancelled", async ({
    page,
  }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await openFile(page, "input.tsx");
    const original = await editorText(page);
    const edited = `${original}\nexport const edited = true\n`;
    await replaceCode(page, edited);
    await expect(page.getByTestId("save-status")).toHaveText("Saved in this browser");

    const primitives = page.getByRole("combobox", { name: "Primitives" });
    await primitives.selectOption("radix");
    const dialog = page.getByRole("alertdialog", { name: "Switch to Radix?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("You edited components/ui/input.tsx.");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(primitives).toHaveValue("base-ui");
    expect(await editorText(page)).toBe(edited);

    await primitives.selectOption("radix");
    await page
      .getByRole("alertdialog", { name: "Switch to Radix?" })
      .getByRole("button", { name: "Replace files" })
      .click();
    await expect(primitives).toHaveValue("radix");
    await expect(editor(page)).not.toContainText("export const edited = true");
    await openFile(page, "kolam.json");
    await expect(editor(page)).toContainText('"primitives": "radix"');
  });

  test("puts the theme's tokens into globals.css and recolours the preview", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const theme = page.getByRole("combobox", { name: "Theme" });
    await expect(theme).toHaveValue("kolam");
    await expect(theme.locator("option")).toContainText(["Kolam", "Turmeric", "Peacock"]);
    const before = await buttonColour(page);

    await theme.selectOption("turmeric");
    await page.getByRole("tab", { name: "globals.css" }).click();
    await expect(editor(page)).toContainText("/* kolam:theme turmeric */");
    await expectColourChange(page, before);
    const turmeric = await buttonColour(page);

    await theme.selectOption("peacock");
    await expect(editor(page)).toContainText("/* kolam:theme peacock */");
    await expectColourChange(page, turmeric);
    await openFile(page, "kolam.json");
    await expect(editor(page)).toContainText('"theme": "peacock"');
  });

  test("adds a component with the components it uses, and its packages run in the preview", async ({
    page,
  }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await page.getByRole("button", { name: "+ Add component" }).click();
    const search = page.getByRole("combobox", { name: "Add component" });
    await expect(search).toBeFocused();
    await search.fill("Date pi");
    await page.getByRole("option", { name: "Date picker", exact: true }).click();
    await expect(page.getByText("Added Date picker")).toBeVisible();
    for (const name of ["date-picker.tsx", "calendar.tsx", "popover.tsx"]) {
      await expect(treeItem(page, name)).toBeVisible();
    }
    await expect(page.getByRole("tab", { name: "date-picker.tsx", selected: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "+ Add component" })).toBeFocused();

    // Date picker needs temporal-polyfill, so the preview loads its packages again and the
    // starter keeps rendering on the new copy of React.
    await expect(page.getByTestId("console-toggle")).toHaveText("Console (0)");
    await previewShows(page, "Join the waitlist");
    await page.getByRole("tab", { name: "App.tsx" }).click();
    await replaceCode(
      page,
      `import { DatePicker } from "@/components/ui/date-picker"
import { Field } from "@/components/ui/field"

export default function App() {
  return (
    <main className="p-6">
      <h1>Pick a day</h1>
      <Field label="Start date">
        <DatePicker placeholder="YYYY-MM-DD" />
      </Field>
    </main>
  )
}
`,
    );
    await previewShows(page, "Pick a day");
    await expect(preview(page).getByPlaceholder("YYYY-MM-DD")).toBeVisible();
    await expect(page.getByTestId("preview-error")).toHaveCount(0);
    await expect(page.getByTestId("console-toggle")).toHaveText("Console (0)");

    // It isn't offered twice.
    await page.getByRole("button", { name: "+ Add component" }).click();
    await page.getByRole("combobox", { name: "Add component" }).fill("Date picker");
    await expect(page.getByRole("option", { name: "Date picker", exact: true })).toHaveCount(0);
  });

  test("resets to the starter files after confirming, and deletes the saved copy", async ({
    page,
  }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(page, "export default function App() {\n  return <h1>Mine</h1>\n}\n");
    await page.getByRole("combobox", { name: "Theme" }).selectOption("turmeric");
    await previewShows(page, "Mine");

    await page.getByRole("banner").getByRole("button", { name: "Reset" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Reset the sandbox?" });
    await expect(dialog).toContainText("the copy saved in this browser is deleted");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(editor(page)).toContainText("Mine");

    await page.getByRole("banner").getByRole("button", { name: "Reset" }).click();
    await page
      .getByRole("alertdialog", { name: "Reset the sandbox?" })
      .getByRole("button", { name: "Reset" })
      .click();
    await expect(editor(page)).toContainText("Join the waitlist");
    await expect(page.getByRole("combobox", { name: "Theme" })).toHaveValue("kolam");
    await previewShows(page, "Join the waitlist");
    await expect(page.getByTestId("save-status")).toHaveText("Changes are saved in this browser");

    await page.reload();
    await previewShows(page, "Join the waitlist");
    await expect(page.getByTestId("save-status")).toHaveText("Changes are saved in this browser");
  });
});

test.describe("US-SITE-30 Playground choices on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("switches primitives, theme and resets from the More menu", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const before = await buttonColour(page);
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitemradio", { name: "Turmeric" }).click();
    await page.keyboard.press("Escape");
    await expectColourChange(page, before);

    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitemradio", { name: "Radix" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Code" }).click();
    await page.getByRole("combobox", { name: "File" }).selectOption("kolam.json");
    await expect(editor(page)).toContainText('"primitives": "radix"');
    await expect(editor(page)).toContainText('"theme": "turmeric"');

    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Reset" }).click();
    await page
      .getByRole("alertdialog", { name: "Reset the sandbox?" })
      .getByRole("button", { name: "Reset" })
      .click();
    await expect(editor(page)).toContainText("Join the waitlist");
  });
});
