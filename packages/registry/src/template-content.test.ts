import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { kolamJson, type RegistryItem } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { integrity } from "./integrity";
import { addVitePlugins, templateVitePlugins } from "./template";
import { planItemFiles } from "./write-files";

const file = (target: string, filePath: string, content = "export {};\n") => ({
  path: filePath,
  target,
  content,
  sha256: integrity(content),
});
const post = "---\ntitle: Hello\n---\n\nHello.\n";
const blog: RegistryItem = {
  name: "blog",
  kind: "template",
  version: "0.1.0",
  title: "Blog",
  status: "preview",
  files: [file("content", "posts/hello.mdx", post)],
  variants: {
    next: { files: [file("app", "page.tsx")] },
    vite: { files: [file("components", "mdx-posts.ts"), file("pages", "blog/home.tsx")] },
  },
  meta: { vitePlugins: ["mdx-posts"] },
};
const config = kolamJson.parse({ tailwind: { css: "src/index.css" } });
const paths = { "@/*": ["./src/*"] };

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "kolam-content-"));
  await writeFile(path.join(root, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths } }));
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe("US-BLK-50 where a template's posts go", () => {
  it.each([
    ["Next.js", ["next"]],
    ["Vite", ["vite", "react-router"]],
  ])("puts them in content/ at the top of a %s project, as they were written", async (_, names) => {
    await writeFile(
      path.join(root, "package.json"),
      JSON.stringify({ dependencies: Object.fromEntries(names.map((name) => [name, "1"])) }),
    );
    await mkdir(path.join(root, "src/app"), { recursive: true });
    const planned = await planItemFiles(blog, root, config);
    const written = planned.find((entry) => entry.path === "content/posts/hello.mdx");
    expect(Buffer.from(written?.content ?? "").toString()).toBe(post);
    // One that is already there is someone's own writing.
    expect(written?.route).toBe(true);
  });
});

describe("US-BLK-50 the Vite plugin that reads the posts", () => {
  const plugins = templateVitePlugins(blog, config, paths);
  const starter = `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
});
`;

  it("is named after its module, at the path it installs to", () => {
    expect(plugins).toEqual([
      { name: "mdxPosts", from: "./src/components/templates/blog/mdx-posts.ts" },
    ]);
    expect(templateVitePlugins({ ...blog, meta: {} }, config, paths)).toEqual([]);
  });

  it("goes first in the config's plugins, once", () => {
    const added = addVitePlugins(starter, plugins) as string;
    expect(added).toBe(`import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import mdxPosts from "./src/components/templates/blog/mdx-posts.ts";

export default defineConfig({
  plugins: [mdxPosts(), react()],
});
`);
    expect(addVitePlugins(added, plugins)).toBe(added);
  });

  it("fits a config without other imports, and leaves one without a list to its owner", () => {
    expect(addVitePlugins("export default { plugins: [] };\n", plugins)).toBe(
      'import mdxPosts from "./src/components/templates/blog/mdx-posts.ts";\nexport default { plugins: [mdxPosts(), ] };\n',
    );
    expect(addVitePlugins("export default {};\n", plugins)).toBeUndefined();
  });
});
