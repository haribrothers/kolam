import { expect, type Page, test } from "@playwright/test";

const MB = 1024 * 1024;

/** Fires a drag event carrying files (name and size) at the element, as a real drag does. */
async function drag(
  page: Page,
  selector: string,
  type: "dragenter" | "dragover" | "dragleave" | "drop",
  files: { name: string; type: string; size: number }[] = [],
) {
  const data = await page.evaluateHandle((list) => {
    const transfer = new DataTransfer();
    for (const file of list) {
      transfer.items.add(new File([new Uint8Array(file.size)], file.name, { type: file.type }));
    }
    return transfer;
  }, files);
  await page.locator(selector).first().dispatchEvent(type, { dataTransfer: data });
}

const dropzone = "button:has-text('Drop files or browse'), button:has-text('Drop to upload')";

test.describe("FileUpload", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/file-upload");
  });

  test("opens the system file picker with Enter or Space", async ({ page }) => {
    const zone = page.getByRole("button", { name: "Drop files or browse" });
    await zone.focus();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.keyboard.press("Enter"),
    ]);
    expect(chooser.isMultiple()).toBe(true);
    await chooser.setFiles([]);
    const [again] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.keyboard.press("Space"),
    ]);
    await again.setFiles({
      name: "brief.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.alloc(10),
    });
    await expect(page.getByRole("listitem").filter({ hasText: "brief.pdf" })).toBeVisible();
  });

  test("is at least 120 px tall", async ({ page }) => {
    const box = await page.getByRole("button", { name: "Drop files or browse" }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(120);
  });

  test("says Drop to upload while files are over it", async ({ page }) => {
    await drag(page, dropzone, "dragenter", [
      { name: "brief.pdf", type: "application/pdf", size: 10 },
    ]);
    await expect(page.getByRole("button", { name: "Drop to upload" })).toBeVisible();
    await drag(page, dropzone, "dragleave");
    await expect(page.getByRole("button", { name: "Drop files or browse" })).toBeVisible();
  });

  test("uploads dropped files with progress and rejects one over the limit", async ({ page }) => {
    await drag(page, dropzone, "dragenter");
    await drag(page, dropzone, "drop", [
      { name: "video.mov", type: "video/quicktime", size: 84 * MB },
      { name: "brief.pdf", type: "application/pdf", size: 1.2 * MB },
    ]);
    const video = page.getByRole("listitem").filter({ hasText: "video.mov" });
    await expect(video).toContainText("Over the 10 MB limit");
    await expect(video.getByRole("progressbar")).toHaveCount(0);
    await expect(page.getByRole("progressbar", { name: "Uploading brief.pdf" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove brief.pdf" })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "brief.pdf" })).toContainText(
      "Uploaded",
      { timeout: 5000 },
    );
    await page.getByRole("button", { name: "Remove video.mov" }).click();
    await expect(video).toHaveCount(0);
  });
});
