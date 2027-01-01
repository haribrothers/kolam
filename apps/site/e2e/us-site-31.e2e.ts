import { editor, openPlayground, previewShows, replaceCode } from "./support/playground";
import { type BrowserContext, expect, type Page, type Request, test } from "./support/test";

const app = (heading: string, extra = "") => `export default function App() {
  return <h1 className="p-6">${heading}</h1>
}
${extra}`;

/** Text that compresses badly: a few thousand characters of it go past the 8 KB link limit. */
function noise(length: number): string {
  let state = 11;
  let text = "";
  while (text.length < length) {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    text += String.fromCharCode(97 + ((state >>> 16) % 26));
  }
  return text;
}

/** Catches the form the StackBlitz SDK posts, instead of letting it reach StackBlitz. */
function catchStackBlitz(context: BrowserContext): Promise<Request> {
  const posted = new Promise<Request>((resolve) => {
    void context.route("https://stackblitz.com/**", async (route) => {
      resolve(route.request());
      await route.fulfill({ contentType: "text/html", body: "<title>StackBlitz</title>" });
    });
  });
  return posted;
}

function formFields(request: Request): URLSearchParams {
  return new URLSearchParams(request.postData() ?? "");
}

/** A toast by its title. */
function toast(page: Page, title: string) {
  return page.getByRole("region", { name: "Notifications" }).getByText(title, { exact: true });
}

async function copiedLink(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}

test.describe("US-SITE-31 Share a sandbox as a link or open it in StackBlitz", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("copies a link holding the files, which opens them without touching the saved sandbox until an edit", async ({
    context,
    page,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(page, app("Shared by Vikram"));
    await previewShows(page, "Shared by Vikram");

    const writes: string[] = [];
    page.on("request", (request) => {
      // A static site's links ask for a page's headers before loading it, which sends nothing.
      if (!["GET", "HEAD"].includes(request.method()))
        writes.push(`${request.method()} ${request.url()}`);
    });
    const share = page.getByRole("button", { name: "Share link" });
    await share.click();
    await expect(toast(page, "Link copied")).toBeVisible();
    await expect(page.getByText("Nothing is stored on our servers.")).toBeVisible();
    const link = await copiedLink(page);
    expect(link).toMatch(/\/playground#sandbox=[A-Za-z0-9_-]+$/);
    // The link is made in the browser: nothing was sent anywhere.
    expect(writes).toEqual([]);

    // The person carries on with their own sandbox, saved in this browser.
    await replaceCode(page, app("My own work"));
    await expect(page.getByTestId("save-status")).toHaveText("Saved in this browser");

    const shared = await context.newPage();
    await shared.goto(link);
    await previewShows(shared, "Shared by Vikram");
    await expect(editor(shared)).toContainText("Shared by Vikram");
    await expect(shared.getByTestId("save-status")).toHaveText(
      "Shared sandbox · your saved copy is kept until you edit",
    );

    // Opening the link didn't replace the saved sandbox.
    const own = await context.newPage();
    await openPlayground(own);
    await previewShows(own, "My own work");
    await own.close();

    // The first edit makes the shared sandbox the saved one and takes the link off the address bar.
    await replaceCode(shared, app("Shared, then edited"));
    await expect(shared.getByTestId("save-status")).toHaveText("Saved in this browser");
    await expect.poll(() => new URL(shared.url()).hash).toBe("");
    const again = await context.newPage();
    await openPlayground(again);
    await previewShows(again, "Shared, then edited");
  });

  test("shares primitives, theme and added components with the files", async ({
    context,
    page,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await page.getByRole("combobox", { name: "Primitives" }).selectOption("radix");
    await page.getByRole("combobox", { name: "Theme" }).selectOption("peacock");
    await page.getByRole("button", { name: "+ Add component" }).click();
    await page.getByRole("combobox", { name: "Add component" }).fill("Badge");
    await page.getByRole("option", { name: "Badge", exact: true }).click();
    await expect(toast(page, "Added Badge")).toBeVisible();
    await page.getByRole("button", { name: "Share link" }).click();
    await expect(toast(page, "Link copied")).toBeVisible();
    const link = await copiedLink(page);

    const other = await context.browser()?.newContext();
    if (!other) throw new Error("No browser");
    const shared = await other.newPage();
    await openPlayground(shared, new URL(link).pathname + new URL(link).hash);
    await previewShows(shared, "Join the waitlist");
    await expect(shared.getByRole("combobox", { name: "Primitives" })).toHaveValue("radix");
    await expect(shared.getByRole("combobox", { name: "Theme" })).toHaveValue("peacock");
    await expect(
      shared
        .getByRole("navigation", { name: "Files" })
        .getByRole("treeitem", { name: "badge.tsx" }),
    ).toBeVisible();
    await other.close();
  });

  test("says a sandbox is too big for a link and offers StackBlitz", async ({ context, page }) => {
    const posted = catchStackBlitz(context);
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(page, app("Too big", `// ${noise(24_000)}\n`));
    await previewShows(page, "Too big");
    await page.getByRole("button", { name: "Share link" }).click();
    const warning = toast(page, "Too big to share as a link");
    await expect(warning).toBeVisible();
    await expect(page.getByText("over 8 KB compressed")).toBeVisible();
    await page
      .getByRole("region", { name: "Notifications" })
      .getByRole("button", { name: "Open in StackBlitz" })
      .click();
    const fields = formFields(await posted);
    expect(fields.get("project[files][App.tsx]")).toContain("Too big");
  });

  test("opens the starter with a message when a link is damaged or cut short", async ({
    context,
    page,
    baseURL,
  }) => {
    await openPlayground(page, "/playground#sandbox=not-a-sandbox");
    await expect(toast(page, "This link couldn't be read")).toBeVisible();
    await previewShows(page, "Join the waitlist");
    await expect.poll(() => new URL(page.url()).hash).toBe("");
    await expect(page.getByTestId("save-status")).toHaveText("Changes are saved in this browser");

    // A real link cut in half.
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await replaceCode(page, app("Half a link", `// ${noise(2000)}\n`));
    // Typing is saved after a pause, when the preview runs it; the cut link opens after that.
    await previewShows(page, "Half a link");
    await page.getByRole("button", { name: "Share link" }).click();
    await expect(toast(page, "Link copied")).toBeVisible();
    const link = await copiedLink(page);
    const cut = await context.newPage();
    await openPlayground(cut, `/playground${new URL(link).hash.slice(0, 120)}`);
    await expect(toast(cut, "This link couldn't be read")).toBeVisible();
    // The saved sandbox opens, as it would without a link.
    await previewShows(cut, "Half a link");
  });

  test("opens the same files in StackBlitz with a package.json", async ({ context, page }) => {
    const posted = catchStackBlitz(context);
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    await replaceCode(page, app("Off to StackBlitz"));
    const popup = context.waitForEvent("page");
    await page.getByRole("button", { name: "Open in StackBlitz" }).click();
    const request = await posted;
    expect(request.method()).toBe("POST");
    expect(request.url()).toMatch(/^https:\/\/stackblitz\.com\/run/);
    await popup;

    const fields = formFields(request);
    expect(fields.get("project[template]")).toBe("node");
    expect(fields.get("project[title]")).toBe("untitled-sandbox");
    expect(fields.get("project[files][App.tsx]")).toContain("Off to StackBlitz");
    for (const file of [
      "components/ui/button.tsx",
      "components/ui/dialog.tsx",
      "components/ui/field.tsx",
      "components/ui/input.tsx",
      "globals.css",
      "kolam.json",
      "index.html",
      "main.tsx",
      "vite.config.ts",
    ]) {
      expect(fields.get(`project[files][${file}]`), file).toBeTruthy();
    }
    const pkg = JSON.parse(fields.get("project[files][package.json]") ?? "{}");
    expect(pkg.scripts.dev).toBe("vite");
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining(["react", "react-dom", "@base-ui/react", "tailwind-variants"]),
    );
    expect(Object.keys(pkg.devDependencies)).toEqual(
      expect.arrayContaining(["vite", "tailwindcss", "@tailwindcss/vite", "typescript"]),
    );
  });
});
