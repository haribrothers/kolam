import { expect, test } from "./support/test";

// After a deploy a stored page names scripts that are gone, so a browser asks before it uses one.
test.describe("stored pages", () => {
  for (const path of ["/", "/blocks", "/blocks/authentication/otp-01", "/docs/components/button"])
    test(`${path} is asked for again before a stored copy is used`, async ({ request }) => {
      const page = await request.get(path);
      expect(page.status()).toBe(200);
      expect(page.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
    });

  test("the pages' data for moving between them is asked for again too", async ({ request }) => {
    const data = await request.get("/blocks", { headers: { RSC: "1" } });
    expect(data.headers()["content-type"]).toContain("text/x-component");
    expect(data.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
  });
});
