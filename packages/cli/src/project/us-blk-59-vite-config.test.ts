import { describe, expect, it } from "vitest";
import { mergeVitePlugins } from "./vite-config";

const posts = { name: "mdxPosts", from: "./src/components/templates/blog/mdx-posts.ts" };
const merge = (code: string) => mergeVitePlugins(code, [posts]);

describe("US-BLK-59 Adding a template's plugin to the Vite config", () => {
  it("adds an import and a call, and leaves the rest as the owner wrote it", () => {
    const { code, added } = merge(`import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react' // fast refresh
import { defineConfig } from 'vite'

// https://example.com/our-setup
export default defineConfig({
  css: { postcss: { plugins: [] } },
  plugins: [
    react({ babel: { plugins: ['one'] } }), // first
    tailwindcss(),
  ],
  server: { port: 4000 },
})
`);
    expect(added).toEqual(["mdxPosts"]);
    expect(code).toBe(`import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react' // fast refresh
import { defineConfig } from 'vite'
import mdxPosts from './src/components/templates/blog/mdx-posts.ts'

// https://example.com/our-setup
export default defineConfig({
  css: { postcss: { plugins: [] } },
  plugins: [
    react({ babel: { plugins: ['one'] } }), // first
    tailwindcss(),
    mdxPosts(),
  ],
  server: { port: 4000 },
})
`);
  });

  it.each([
    ["an object", "export default { plugins: [] };\n"],
    ["a function", "export default defineConfig(({ mode }) => ({ base: mode, plugins: [] }));\n"],
    [
      "a function with a body",
      "export default defineConfig(() => {\n  const base = '/';\n  return { base, plugins: [] };\n});\n",
    ],
    ["a name", "const config = { plugins: [] } satisfies UserConfig;\nexport default config;\n"],
  ])("finds the list in a config given as %s", (_, code) => {
    const merged = merge(code);
    expect(merged.added).toEqual(["mdxPosts"]);
    expect(merged.code).toMatch(/plugins: \[\s*mdxPosts\(\),?\s*\]/);
  });

  it("changes nothing the second time, however the import is written", () => {
    const { code } = merge("export default { plugins: [] };\n");
    expect(merge(code as string)).toEqual({ code, added: [] });
    const own =
      "import posts from './src/components/templates/blog/mdx-posts';\nexport default {};\n";
    expect(merge(own)).toEqual({ code: own, added: [] });
  });

  it("takes another name when the config already uses this one", () => {
    const { code } = merge("const mdxPosts = 1;\nexport default { plugins: [] };\n");
    expect(code).toContain('import mdxPosts2 from "./src/components/templates/blog/mdx-posts.ts";');
    expect(code).toContain("mdxPosts2()");
  });

  it.each([
    ["no plugins", "export default defineConfig({ css: { postcss: { plugins: [] } } });\n"],
    ["plugins it works out", "export default { plugins: common.concat(react()) };\n"],
    ["a merged config", "export default mergeConfig(base, { plugins: [] });\n"],
    [
      "a config per command",
      "export default defineConfig(({ command }) => {\n  if (command === 'serve') return { plugins: [] };\n  return { plugins: [] };\n});\n",
    ],
  ])("leaves a config with %s alone, and says what to add", (_, code) => {
    const merged = merge(code);
    expect(merged.code).toBeUndefined();
    expect(merged.byHand).toBe(
      'import mdxPosts from "./src/components/templates/blog/mdx-posts.ts";\n\nplugins: [mdxPosts()],',
    );
  });
});
