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

export const templateItems = [button, shop, diary];
