import { starterApp } from "../src/lib/playground/sandbox";
import {
  editor,
  editorText,
  openFile,
  openPlayground,
  preview,
  previewFrame,
  previewShows,
  replaceCode,
  treeItem,
} from "./support/playground";
import { pagePolicy } from "./support/policy";
import { bundlerOrigin } from "./support/sandpack";
import { expect, test } from "./support/test";

const app = (heading: string, body = "") => `import { Button } from "@/components/ui/button"

export default function App() {
${body}  return (
    <main className="p-6">
      <h1>${heading}</h1>
      <Button>Save</Button>
    </main>
  )
}
`;

// The bundler and every npm file it fetches are served from this repository's packages, so these
// run without the internet; the hosted bundler is the same build.
test.describe("US-SITE-29 Edit code and see a live preview in the playground", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("opens on the starter: the name, the file tree, App.tsx and its preview without an error", async ({
    page,
  }) => {
    await openPlayground(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Playground/ untitled-sandbox",
    );
    for (const name of [
      "App.tsx",
      "components/ui",
      "button.tsx",
      "dialog.tsx",
      "field.tsx",
      "input.tsx",
      "globals.css",
      "kolam.json",
    ]) {
      await expect(treeItem(page, name)).toBeVisible();
    }
    await expect(page.getByRole("tab", { name: "App.tsx", selected: true })).toBeVisible();
    await expect(editor(page)).toContainText("Join the waitlist");
    await previewShows(page, "Join the waitlist");
    await expect(preview(page).getByRole("button", { name: "Join waitlist" })).toBeVisible();
    await expect(preview(page).getByPlaceholder("you@company.com")).toBeVisible();
    await expect(page.getByTestId("preview-error")).toHaveCount(0);
    await expect(page.getByTestId("console-toggle")).toHaveText("Console (0)");
    await expect(page.locator("footer")).toContainText("Vite + React 19 · Tailwind CSS 4");
  });

  test("runs an edit after a 500 ms pause, without reloading the preview", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const frame = await previewFrame(page);
    await frame.evaluate(() => {
      (window as unknown as { untouched: boolean }).untouched = true;
    });

    // The edit keeps the starter's components, so it needs the same npm packages: the bundler
    // reloads the frame when a run stops using a package the last one loaded.
    await replaceCode(page, starterApp.replace("Join the waitlist", "Hello, Vikram"));
    // Nothing runs while typing has only just paused.
    await expect(preview(page).getByText("Join the waitlist", { exact: true })).toBeVisible();
    await previewShows(page, "Hello, Vikram");
    expect(
      await (await previewFrame(page)).evaluate(
        () => (window as unknown as { untouched?: boolean }).untouched,
      ),
    ).toBe(true);
    await expect(page.getByTestId("preview-error")).toHaveCount(0);
  });

  test("sets the frame to the full pane, 768 px or 390 px", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const iframe = page.getByTestId("playground-preview");
    const widths = page.getByRole("radiogroup", { name: "Preview width" });
    const pane = page.getByRole("region", { name: "Preview" });
    const paneWidth = (await pane.boundingBox())?.width ?? 0;
    expect((await iframe.boundingBox())?.width).toBeCloseTo(paneWidth, 0);

    await widths.getByRole("radio", { name: "Tablet" }).click();
    await expect(iframe).toHaveAttribute("data-width", "tablet");
    expect((await iframe.boundingBox())?.width).toBe(768);

    await widths.getByRole("radio", { name: "Phone" }).click();
    expect((await iframe.boundingBox())?.width).toBe(390);
    // The phone frame still renders the sandbox at its width.
    await previewShows(page, "Join the waitlist");

    await widths.getByRole("radio", { name: "Desktop" }).click();
    expect((await iframe.boundingBox())?.width).toBeCloseTo(paneWidth, 0);
  });

  test("counts console messages and shows an error with its line", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(
      page,
      app(
        "Logging",
        '  console.log("rendered for", "vikram@acme.example")\n  console.warn("careful")\n',
      ),
    );
    await previewShows(page, "Logging");
    const toggle = page.getByTestId("console-toggle");
    await expect(toggle).toHaveText(/Console \([1-9]\d*\)/);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const messages = page.getByRole("list", { name: "Console messages" });
    await expect(messages.getByText("rendered for vikram@acme.example").first()).toBeVisible();
    await expect(messages.locator('[data-method="warn"]').first()).toHaveText("careful");
    const count = await messages.getByRole("listitem").count();
    await expect(toggle).toHaveText(`Console (${count})`);

    // A syntax error on line 6 of App.tsx.
    await replaceCode(page, app("Broken").replace("<h1>Broken</h1>", "<h1>Broken</h2>"));
    const error = page.getByTestId("preview-error");
    await expect(error).toBeVisible({ timeout: 60_000 });
    await expect(error).toContainText("SyntaxError in App.tsx, line 6");
    await expect(error).toContainText("Expected corresponding JSX closing tag");

    // Fixing it clears the error.
    await replaceCode(page, app("Fixed"));
    await previewShows(page, "Fixed");
    await expect(error).toHaveCount(0);
  });

  test("shows a thrown error over the preview", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(page, app("Thrown", '  throw new Error("Out of coffee")\n'));
    const error = page.getByTestId("preview-error");
    await expect(error).toBeVisible({ timeout: 60_000 });
    await expect(error).toContainText("Out of coffee");
    await expect(error).toContainText(/App\.tsx, line \d+/);
  });

  test("saves changes in this browser and opens them again", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const status = page.getByTestId("save-status");
    await expect(status).toHaveText("Changes are saved in this browser");
    await replaceCode(page, app("Kept across visits"));
    await expect(status).toHaveText("Saved in this browser");
    await previewShows(page, "Kept across visits");

    await page.reload();
    await previewShows(page, "Kept across visits");
    await expect(editor(page)).toContainText("Kept across visits");
    await expect(status).toHaveText("Saved in this browser");
    expect(await editorText(page)).toBe(app("Kept across visits"));
  });

  test("opens files in tabs from the tree", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await openFile(page, "kolam.json");
    await expect(editor(page)).toContainText('"primitives": "base-ui"');
    await expect(page.getByRole("tablist", { name: "Open files" }).getByRole("tab")).toHaveText([
      "App.tsx",
      "globals.css",
      "kolam.json",
    ]);
    await page.getByRole("tab", { name: "globals.css" }).click();
    await expect(editor(page)).toContainText('@import "tailwindcss";');
  });

  test("lets the keyboard leave the editor and resize the panes", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await editor(page).click();
    await page.keyboard.press("Tab");
    // Tab indents inside the editor.
    await expect(editor(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(editor(page)).not.toBeFocused();

    // ⌘K doesn't open search while typing in the editor.
    await editor(page).click();
    await page.keyboard.press("ControlOrMeta+K");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    const handle = page.getByRole("separator", { name: "Resize editor and preview" });
    const pane = page.getByRole("region", { name: "Preview" });
    const before = (await pane.boundingBox())?.width ?? 0;
    await handle.focus();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => (await pane.boundingBox())?.width ?? 0).toBeGreaterThan(before);
  });

  test("allows only the bundler's frame and StackBlitz on the page", async ({ page }) => {
    const response = await page.goto("/playground");
    const policy = pagePolicy((await response?.text()) ?? "");
    expect(policy).toContain(`frame-src ${bundlerOrigin}`);
    expect(policy).toContain("form-action 'self' https://stackblitz.com");
    expect(policy).toContain("connect-src 'self'");
    // Other pages show only the site's own frames and post only to the site.
    const docs = await page.goto("/docs");
    const others = pagePolicy((await docs?.text()) ?? "");
    expect(others).toContain("frame-src 'self';");
    expect(others).toContain("form-action 'self';");
  });

  test("reads the staging items from a copy the browser can fetch", async ({ request }) => {
    const button = await request.get("/playground/registry/button.json");
    expect(button.status()).toBe(200);
    expect((await button.json()).name).toBe("button");
    const theme = await request.get("/playground/themes/turmeric.css");
    expect(await theme.text()).toContain("/* kolam:theme turmeric */");
  });
});

test.describe("US-SITE-29 Playground on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows the preview with a Code toggle, and no sideways scroll", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await expect(page.getByRole("radiogroup", { name: "Preview width" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Files" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );

    const code = page.getByRole("button", { name: "Code" });
    await code.click();
    await expect(code).toHaveAttribute("aria-pressed", "true");
    await expect(editor(page)).toContainText("Join the waitlist");
    await page.getByRole("combobox", { name: "File" }).selectOption("kolam.json");
    await expect(editor(page)).toContainText('"theme"');
    await page.getByRole("combobox", { name: "File" }).selectOption("App.tsx");
    await replaceCode(page, app("Edited on a phone"));
    await code.click();
    await previewShows(page, "Edited on a phone");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });
});
