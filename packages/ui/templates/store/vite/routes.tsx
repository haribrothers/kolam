import type { RouteObject } from "react-router";
import StoreCheckout from "./pages/store/checkout";
import StoreHome from "./pages/store/home";
import StoreOrder from "./pages/store/order";
import StoreProduct from "./pages/store/product";

export const routes: RouteObject[] = [
  { path: "/", Component: StoreHome },
  { path: "/products/:slug", Component: StoreProduct },
  { path: "/checkout", Component: StoreCheckout },
  { path: "/orders/:id", Component: StoreOrder },
];
