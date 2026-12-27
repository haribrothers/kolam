import type { TestItem } from "./support";

const page = (name: string) => `export default function ${name}() {
  return <h1>${name} of the shop</h1>;
}
`;

const button: TestItem = {
  name: "button",
  files: { "registry/ui/button.tsx": "export const Button = () => <button />;\n" },
};

export const nextPages = {
  "page.tsx": page("Home"),
  "checkout/page.tsx": page("Checkout"),
};
export const vitePages = { "shop/home.tsx": page("Home"), "shop/checkout.tsx": page("Checkout") };

export const shop: TestItem = {
  name: "shop",
  kind: "template",
  title: "Shop",
  uses: ["button"],
  packages: ["libphonenumber-js"],
  meta: { category: "commerce", stack: ["Next.js"], routes: ["/", "/checkout"] },
  files: {
    "registry/templates/shop/catalog.ts": 'export const products = ["Mug"];\n',
  },
  target: "components",
  next: { app: nextPages },
  vite: {
    pages: vitePages,
    routes: `import type { RouteObject } from "react-router";
import ShopCheckout from "./pages/shop/checkout";
import ShopHome from "./pages/shop/home";

export const routes: RouteObject[] = [
  { path: "/", Component: ShopHome },
  { path: "/checkout", Component: ShopCheckout },
];
`,
  },
};

export const diary: TestItem = {
  ...shop,
  name: "diary",
  title: "Diary",
  meta: { category: "content", stack: ["Next.js"], routes: ["/", "/entries"] },
};

/** A template whose Vite pages read files that a plugin turns into components. */
export const zine: TestItem = {
  name: "zine",
  kind: "template",
  title: "Zine",
  packages: ["@mdx-js/rollup"],
  meta: {
    category: "content",
    stack: ["Vite"],
    routes: ["/issues"],
    vitePlugins: ["zine-pages"],
  },
  files: { "registry/templates/zine/issues.ts": "export const issues = [1];\n" },
  target: "components",
  next: { app: { "issues/page.tsx": page("Issues") } },
  vite: {
    pages: { "zine/issues.tsx": page("Issues") },
    routes: `import type { RouteObject } from "react-router";
import ZineIssues from "./pages/zine/issues";

export const routes: RouteObject[] = [{ path: "/issues", Component: ZineIssues }];
`,
    components: { "zine-pages.ts": 'export default () => ({ name: "zine-pages" });\n' },
  },
};

export const templateItems = [button, shop, diary, zine];
