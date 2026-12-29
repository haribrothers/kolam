import { type BrowserContext, test as base, type Page } from "@playwright/test";

/*
 * The site's browser tests take `test` from here, not from Playwright. A page is on screen a moment
 * before React has taken it over, and the "load" event says nothing about that: on a slow computer
 * a click just after it does nothing, and an accessibility scan finds labels missing. Here, opening
 * or reloading a page also waits until the page answers.
 */

export * from "@playwright/test";

/**
 * Waits until React has taken over every control of the page, then for two frames more, in which
 * components measure themselves and add their labels. A gallery's previews are left out: they sleep
 * until they are scrolled near. Anything that isn't a page of the site, such as a JSON file, is
 * ready as it is.
 */
export async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    if (!("__next_f" in window)) return true;
    const controls = document.body.querySelectorAll(
      "a[href], button, input, select, textarea, [role]",
    );
    return [...controls].every(
      (control) =>
        Object.keys(control).some((key) => key.startsWith("__reactProps$")) ||
        control.closest("[data-slot=lazy-preview]"),
    );
  });
  await page.evaluate(async () => {
    // Not requestAnimationFrame: some tests hold the page's clock still, and that stops it.
    const frame = () =>
      new Promise<void>((resolve) => {
        const observer = new ResizeObserver(() => {
          observer.disconnect();
          resolve();
        });
        observer.observe(document.documentElement);
      });
    await frame();
    // A new task, as an observer made while another reports has to wait, which Safari calls an error.
    await new Promise((resolve) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = resolve;
      port2.postMessage(null);
    });
    await frame();
  });
}

const patient = new WeakSet<Page>();

function waitOnOpen(page: Page): void {
  if (patient.has(page)) return;
  patient.add(page);
  const { goto, reload } = page;
  // A test that names the moment itself gets just that moment: one that looks at the page before it
  // answers, or that blocks its scripts so it never will.
  page.goto = async (url, options) => {
    const response = await goto.call(page, url, options);
    if (!options?.waitUntil) await ready(page);
    return response;
  };
  page.reload = async (options) => {
    const response = await reload.call(page, options);
    if (!options?.waitUntil) await ready(page);
    return response;
  };
}

function waitInContext(context: BrowserContext): void {
  context.pages().forEach(waitOnOpen);
  context.on("page", waitOnOpen);
}

export const test = base.extend<{ waitForPages: undefined }>({
  waitForPages: [
    async ({ browser, context, javaScriptEnabled }, use) => {
      // Without scripts a page never gets further than it is at "load".
      if (javaScriptEnabled !== false) waitInContext(context);
      browser.on("context", waitInContext);
      await use(undefined);
      browser.off("context", waitInContext);
    },
    { auto: true },
  ],
});
