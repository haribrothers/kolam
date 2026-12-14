import { isMotionScheme, motionSchemeDeclarations, tokens } from "@kolamui/tokens";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { scenes } from "./scenes";
import "./harness.css";

// /?scene=<name> renders one scene. &mode=light|dark and &theme=high-contrast set the look,
// &dir=rtl the direction and &scheme=<motion scheme> the motion tokens, as an app would on <html>.
const params = new URLSearchParams(location.search);
const html = document.documentElement;
html.setAttribute("data-mode", params.get("mode") ?? "light");
const theme = params.get("theme");
if (theme) html.setAttribute("data-theme", theme);
html.setAttribute("dir", params.get("dir") ?? "ltr");
const scheme = params.get("scheme");
if (isMotionScheme(scheme)) {
  for (const [name, value] of Object.entries(motionSchemeDeclarations(tokens, scheme))) {
    html.style.setProperty(name, value);
  }
}

const root = document.getElementById("root") as HTMLElement;
const Scene = scenes[params.get("scene") ?? ""];

/** Marks the page ready once the scene has mounted. */
function Ready() {
  useEffect(() => root.setAttribute("data-ready", ""), []);
  return null;
}

createRoot(root).render(
  <>
    {Scene ? <Scene /> : <p>Unknown scene</p>}
    <Ready />
  </>,
);
