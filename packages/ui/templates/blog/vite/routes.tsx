import type { RouteObject } from "react-router";
import BlogAbout from "./pages/blog/about";
import BlogHome from "./pages/blog/home";
import BlogPost from "./pages/blog/post";
import BlogTalks from "./pages/blog/talks";
import BlogWork from "./pages/blog/work";

export const routes: RouteObject[] = [
  { path: "/", Component: BlogHome },
  { path: "/posts/:slug", Component: BlogPost },
  { path: "/work", Component: BlogWork },
  { path: "/talks", Component: BlogTalks },
  { path: "/about", Component: BlogAbout },
];
