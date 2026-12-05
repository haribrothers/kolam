import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Direction as BaseUiDirection } from "../src/direction/base-ui";
import { Direction as RadixDirection } from "../src/direction/radix";
import { type Primitives, PrimitivesProvider } from "../src/primitives";
import { states } from "../src/states";
import "@fontsource/geist/400.css";
import "@fontsource/geist/500.css";
import "@fontsource/geist/600.css";
import "@fontsource/geist/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "./states.css";

// /states/<name> shows one component's states in light and dark side by side.
// ?look=light|dark|high-contrast&primitives=base-ui|radix shows one look, for visual tests.
// &dir=rtl renders it right to left, inside the direction providers, as an RTL app would.

const looks = {
  light: { mode: "light", theme: undefined },
  dark: { mode: "dark", theme: undefined },
  "high-contrast": { mode: "light", theme: "high-contrast" },
} as const;
type Look = keyof typeof looks;
type Dir = "ltr" | "rtl";

function Pane({
  look,
  primitives,
  name,
  dir = "ltr",
}: {
  look: Look;
  primitives: Primitives;
  name: string;
  dir?: Dir;
}) {
  const States = states[name];
  if (!States) return null;
  const { mode, theme } = looks[look];
  // Right to left, both providers wrap the states, so items that have only a Base UI file read
  // the direction under either primitive and the two captures stay identical. Left to right
  // renders exactly as before.
  const content =
    dir === "rtl" ? (
      <BaseUiDirection dir="rtl">
        <RadixDirection dir="rtl">
          <States />
        </RadixDirection>
      </BaseUiDirection>
    ) : (
      <States />
    );
  return (
    <section
      data-mode={mode}
      data-theme={theme}
      data-density="default"
      dir={dir === "rtl" ? "rtl" : undefined}
      aria-label={`${name} · ${look}${dir === "rtl" ? " · rtl" : ""}`}
      className="bg-background p-8 text-foreground"
      data-testid="states"
    >
      <PrimitivesProvider value={primitives}>{content}</PrimitivesProvider>
    </section>
  );
}

function App() {
  const name = decodeURIComponent(location.pathname.replace(/^\/states\/?/, "").replace(/\/$/, ""));
  const params = new URLSearchParams(location.search);
  const primitives = (params.get("primitives") === "radix" ? "radix" : "base-ui") as Primitives;
  const look = params.get("look") as Look | null;
  const dir: Dir = params.get("dir") === "rtl" ? "rtl" : "ltr";

  if (!name || !states[name]) {
    return (
      <main className="p-8">
        <h1 className="h2">Component states</h1>
        <ul className="mt-4 flex flex-col gap-2">
          {Object.keys(states).map((item) => (
            <li key={item}>
              <a className="text-accent-text underline" href={`/states/${item}`}>
                {item}
              </a>
            </li>
          ))}
        </ul>
      </main>
    );
  }
  return (
    <main>
      <h1 className="sr-only">{`${name} states`}</h1>
      {look && look in looks ? (
        <Pane look={look} primitives={primitives} name={name} dir={dir} />
      ) : (
        <div className="grid grid-cols-2">
          <Pane look="light" primitives={primitives} name={name} dir={dir} />
          <Pane look="dark" primitives={primitives} name={name} dir={dir} />
        </div>
      )}
    </main>
  );
}

// Popups that portal to <body> read the direction from <html>, as they would in an RTL app.
if (new URLSearchParams(location.search).get("dir") === "rtl") {
  document.documentElement.setAttribute("dir", "rtl");
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
