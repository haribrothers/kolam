import { readdirSync, readFileSync } from "node:fs";
import { primitiveNames } from "@internal/testing";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { readPostInfo } from "../templates/blog/shared/post";
import { posts } from "../templates/blog/vite/components/posts";
import { routes } from "../templates/blog/vite/routes";
import { openTemplate } from "./template-app";

beforeAll(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

const folder = "templates/blog/content/posts/";
const list = () => within(screen.getByRole("region", { name: "More writing" }));
const titles = () => list().getAllByRole("link");

describe.each(primitiveNames)("US-BLK-50 The blog's writing (%s)", (primitives) => {
  it("has the author, the pages with Writing marked, and Subscribe in its header", () => {
    openTemplate(routes, "/", primitives);
    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("link", { name: "Meera Iyer" })).toHaveAttribute("href", "/");
    const nav = within(header.getByRole("navigation", { name: "Main" }));
    expect(nav.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Writing",
      "Work",
      "Talks",
      "About",
    ]);
    expect(nav.getByRole("link", { name: "Writing" })).toHaveAttribute("aria-current", "page");
    expect(header.getByRole("button", { name: "Subscribe" })).toBeVisible();
  });

  it.each(["Work", "Talks", "About"])("opens %s, which is still to come", async (name) => {
    const { router } = openTemplate(routes, "/", primitives);
    await userEvent.click(screen.getByRole("link", { name }));
    expect(await screen.findByRole("heading", { level: 1, name })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/${name.toLowerCase()}`);
    expect(screen.getByText("Coming soon.")).toBeVisible();
    expect(screen.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Meera Iyer" })).toBeVisible();
  });

  it("leads with the newest post: its cover, line, title and intro", () => {
    openTemplate(routes, "/", primitives);
    const post = screen.getByRole("article");
    expect(post).toHaveTextContent(/Design systems\s*·\s*Nov 24, 2026\s*·\s*9 min read/);
    expect(
      within(post).getByRole("link", { name: "What a kolam taught me about design tokens" }),
    ).toHaveAttribute("href", "/posts/what-a-kolam-taught-me-about-design-tokens");
    expect(post).toHaveTextContent("My grandmother drew a new kolam every morning");
    const cover = post.querySelector("[data-slot=cover-art]");
    expect(cover).toHaveAttribute("aria-hidden", "true");
    expect(cover?.querySelectorAll("path").length).toBeGreaterThan(1);
  });

  it("shows only the posts on a topic once its chip is picked, and says how many", async () => {
    openTemplate(routes, "/", primitives);
    expect(titles()).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: "Tokens" }));
    expect(
      titles().map(
        (row) =>
          within(row).getByText(/tokens/i, { selector: "[data-slot=item-title]" }).textContent,
      ),
    ).toEqual(["Density tokens: 32, 38, 44", "Naming tokens so people can find them"]);
    expect(screen.getByText("2 posts on Tokens")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "All" }));
    expect(titles()).toHaveLength(5);
  });

  it("has a chip only for topics with posts in the list", () => {
    openTemplate(routes, "/", primitives);
    const chips = within(screen.getByRole("group", { name: "Topic" })).getAllByRole("button");
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "All",
      "Tokens",
      "Colour",
      "Data viz",
      "Motion",
    ]);
  });

  it("makes each row one link with its date, title, summary, topic and minutes", () => {
    openTemplate(routes, "/", primitives);
    const row = titles()[0] as HTMLElement;
    expect(row).toHaveAttribute("href", "/posts/dark-mode-is-a-different-palette");
    expect(row).toHaveTextContent("Nov 10, 2026");
    expect(row).toHaveTextContent("Dark mode is a different palette, not an inverted one");
    expect(row).toHaveTextContent("Why every dark surface step in Kolam was chosen by contrast");
    expect(row).toHaveTextContent("Colour · 7 min");
  });

  it("opens a post with its title, date, reading time and its MDX", async () => {
    openTemplate(routes, "/", primitives);
    await userEvent.click(screen.getByRole("link", { name: /Density tokens/ }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Density tokens: 32, 38, 44" }),
    ).toBeVisible();
    const post = screen.getByRole("article");
    expect(post).toHaveTextContent(/Oct 28, 2026\s*·\s*5 min read/);
    expect(within(post).getByRole("heading", { level: 2, name: "Why these three" })).toBeVisible();
    expect(post.querySelector("pre code")).toHaveTextContent("--control-h: 38px;");
    expect(within(post).getByRole("link", { name: /^Next:\s*Charts that read/ })).toBeVisible();
  });

  it("says so when an address has no post", () => {
    openTemplate(routes, "/posts/nothing", primitives);
    expect(screen.getByRole("heading", { level: 1, name: "That post isn’t here" })).toBeVisible();
    expect(screen.getByRole("link", { name: "See all writing" })).toHaveAttribute("href", "/");
  });

  it.each(["/", "/posts/density-tokens-32-38-44", "/work"])(
    "has no accessibility violations at %s",
    async (address) => {
      const { container } = openTemplate(routes, address, primitives);
      expect((await axe(container)).violations).toEqual([]);
    },
  );
});

describe("US-BLK-50 Where the posts come from", () => {
  it("reads every MDX file in content/posts, with its front matter, newest first", () => {
    const files = readdirSync(folder);
    expect(files.length).toBeGreaterThanOrEqual(4);
    expect(posts.map((post) => `${post.slug}.mdx`).sort()).toEqual(files.sort());
    for (const file of files) {
      const source = readFileSync(folder + file, "utf8");
      for (const field of ["title", "date", "tags", "summary", "readingTime"]) {
        expect(source, file).toMatch(new RegExp(`^${field}: `, "m"));
      }
    }
    const dates = posts.map((post) => post.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("stops the build with the file and the field when front matter is missing", () => {
    const post = { title: "A", date: "2026-01-02", tags: ["B"], summary: "C", readingTime: 2 };
    expect(readPostInfo("a", post)).toMatchObject({ slug: "a", cover: "lotus" });
    for (const field of ["title", "date", "tags", "summary", "readingTime"]) {
      expect(() => readPostInfo("a", { ...post, [field]: undefined })).toThrow(
        /content\/posts\/a\.mdx needs/,
      );
    }
  });
});
