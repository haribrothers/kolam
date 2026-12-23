import { describe, expect, it } from "vitest";
import { mergeRoutes, routeImportResolver } from "./routes-file";

const template = `import type { RouteObject } from "react-router";
import StoreCheckout from "./pages/store/checkout";
import StoreHome from "./pages/store/home";
import StoreOrder from "./pages/store/order";

export const routes: RouteObject[] = [
  { path: "/", Component: StoreHome },
  { path: "/checkout", Component: StoreCheckout },
  { path: "/orders/:id", Component: StoreOrder },
];
`;
const resolve = routeImportResolver({ "@/*": ["./src/*"] });
const merge = (current: string) => mergeRoutes(current, template, resolve);

describe("US-BLK-54 Adding a template's routes to src/routes.tsx", () => {
  it("adds only what is new and leaves the rest of the file as the owner wrote it", () => {
    const current = `import type { RouteObject } from 'react-router'
import Home from '@/pages/home' // the front door

// Keep these in the order of the menu.
export const routes: RouteObject[] = [
	{
		path:   '/',   Component: Home,
	},
	{ path: '/about', lazy: () => import('./pages/about') }, // loads late
]

export const count = routes.length
`;
    const { code, added, skipped } = merge(current);
    expect(added).toEqual(["/checkout", "/orders/:id"]);
    expect(skipped).toEqual(["/"]);
    expect(code).toBe(`import type { RouteObject } from 'react-router'
import Home from '@/pages/home' // the front door
import StoreCheckout from './pages/store/checkout'
import StoreOrder from './pages/store/order'

// Keep these in the order of the menu.
export const routes: RouteObject[] = [
	{
		path:   '/',   Component: Home,
	},
	{ path: '/about', lazy: () => import('./pages/about') }, // loads late
	{ path: '/checkout', Component: StoreCheckout },
	{ path: '/orders/:id', Component: StoreOrder },
]

export const count = routes.length
`);
  });

  it("changes nothing the second time, and doesn't call its own routes skipped", () => {
    const first = merge(
      'import type { RouteObject } from "react-router";\n\nexport const routes: RouteObject[] = [];\n',
    );
    expect(first.added).toEqual(["/", "/checkout", "/orders/:id"]);
    expect(merge(first.code ?? "")).toEqual({ code: first.code, added: [], skipped: [] });
  });

  it.each([
    ["an empty list", "export const routes = [];\n", "export const routes = [\n  { path"],
    [
      "an empty list over two lines",
      "export const routes = [\n];\n",
      "export const routes = [\n  { path",
    ],
    [
      "a list with only a comment",
      "export const routes = [\n  // soon\n];\n",
      "  // soon\n  { path",
    ],
  ])("fills %s", (_, current, start) => {
    const { code } = merge(current);
    expect(code).toContain(start);
    expect(code).toMatch(/Component: StoreOrder },\n\];\n$/);
    expect(code?.startsWith('import StoreHome from "./pages/store/home";\n')).toBe(true);
  });

  it("keeps a list on one line, and a last route without a comma", () => {
    expect(merge(`export const routes = [{ path: "/", element: <Home /> }];\n`).code).toContain(
      `[{ path: "/", element: <Home /> }, { path: "/checkout", Component: StoreCheckout }, { path: "/orders/:id", Component: StoreOrder }];`,
    );
    expect(
      merge(`export const routes = [\n  { path: "/", element: <Home /> } // front\n];\n`).code,
    ).toContain(
      `[\n  { path: "/", element: <Home /> }, // front\n  { path: "/checkout", Component: StoreCheckout },\n  { path: "/orders/:id", Component: StoreOrder }\n];`,
    );
  });

  it("knows an address inside nested and index routes, whatever its parameter is called", () => {
    const { added, skipped } = merge(`export const routes = [
  {
    path: "/",
    Component: Shell,
    children: [
      { index: true, Component: Home },
      { path: "orders", children: [{ path: ":number", Component: Order }] },
    ],
  },
];
`);
    expect(skipped).toEqual(["/", "/orders/:id"]);
    expect(added).toEqual(["/checkout"]);
  });

  it("adds a front page to a layout that has none", () => {
    const { added } = merge(
      `export const routes = [{ Component: Shell, children: [{ path: "/about", Component: About }] }];\n`,
    );
    expect(added).toContain("/");
  });

  it("gives an import another name when the file already uses it", () => {
    const { code } = merge(`import StoreHome from "./old/home";

export const routes = [{ path: "/old", Component: StoreHome }];
`);
    expect(code).toContain('import StoreHome2 from "./pages/store/home";');
    expect(code).toContain('{ path: "/", Component: StoreHome2 }');
    expect(code).toContain('{ path: "/old", Component: StoreHome }');
  });

  it("finds a list that is typed with satisfies, exported by default or handed to the router", () => {
    expect(merge("const routes = [] satisfies RouteObject[];\n").added).toHaveLength(3);
    expect(merge("export default [\n];\n").added).toHaveLength(3);
    expect(merge("export const router = createBrowserRouter([]);\n").added).toHaveLength(3);
  });

  it("keeps Windows line endings", () => {
    const { code } = merge('import a from "a";\r\n\r\nexport const routes = [\r\n];\r\n');
    expect(code?.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("leaves a file without a list alone and says what to add by hand", () => {
    const result = merge("export const routes = createRoutesFromElements(<Route path='/' />);\n");
    expect(result.code).toBeUndefined();
    expect(result.byHand).toContain('import StoreHome from "./pages/store/home";');
    expect(result.byHand).toContain('{ path: "/orders/:id", Component: StoreOrder },');
  });
});
