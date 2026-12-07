import { expect, type Frame, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { bundlerOrigin, useLocalSandpack } from "./sandpack";

/** The preview's frame, where the sandbox renders. */
export function preview(page: Page): FrameLocator {
  return page.frameLocator('[data-testid="playground-preview"]');
}

/** The running bundler frame, to run scripts in it. */
export async function previewFrame(page: Page): Promise<Frame> {
  await expect
    .poll(() => page.frames().some((frame) => frame.url().startsWith(bundlerOrigin)))
    .toBe(true);
  return page.frames().find((frame) => frame.url().startsWith(bundlerOrigin)) as Frame;
}

/** Opens the playground with the bundler served locally, and waits for the starter to render. */
export async function openPlayground(page: Page, path = "/playground"): Promise<void> {
  await useLocalSandpack(page);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Playground");
}

export async function previewShows(page: Page, text: string): Promise<void> {
  await expect(preview(page).getByText(text, { exact: true })).toBeVisible({ timeout: 60_000 });
}

/** The editor's text area. */
export function editor(page: Page): Locator {
  return page.locator("[data-playground-editor] .cm-content");
}

/** Replaces the open file's text, as one paste. */
export async function replaceCode(page: Page, code: string): Promise<void> {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(code);
}

/** The text of the open file, as CodeMirror holds it. */
export async function editorText(page: Page): Promise<string> {
  return editor(page).evaluate((element) =>
    [...element.querySelectorAll(".cm-line")].map((line) => line.textContent ?? "").join("\n"),
  );
}

/** Opens a file from the tree by its name. */
export async function openFile(page: Page, name: string): Promise<void> {
  await page.getByRole("navigation", { name: "Files" }).getByRole("treeitem", { name }).click();
  await expect(page.getByRole("tab", { name, selected: true })).toBeVisible();
}

/** The file tree's file names. */
export function treeItem(page: Page, name: string): Locator {
  return page
    .getByRole("navigation", { name: "Files" })
    .getByRole("treeitem", { name, exact: true });
}
