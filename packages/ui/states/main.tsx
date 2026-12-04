import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { type Primitives, PrimitivesProvider } from "../src/primitives";
import { states } from "../src/states";
import "./states.css";

// /states/<name> shows one component's states in light and dark side by side.
// ?look=light|dark|high-contrast&primitives=base-ui|radix shows one look, for visual tests.

const looks = {
  light: { mode: "light", theme: undefined },
  dark: { mode: "dark", theme: undefined },
  "high-contrast": { mode: "light", theme: "high-contrast" },
} as const;
type Look = keyof typeof looks;

function Pane({ look, primitives, name }: { look: Look; primitives: Primitives; name: string }) {
  const States = states[name];
  if (!States) return null;
  const { mode, theme } = looks[look];
  return (
    <section
      data-mode={mode}
      data-theme={theme}
      data-density="default"
      aria-label={`${name} · ${look}`}
      className="bg-background p-8 text-foreground"
      data-testid="states"
    >
      <PrimitivesProvider value={primitives}>
        <States />
      </PrimitivesProvider>
    </section>
  );
}

function App() {
  const name = decodeURIComponent(location.pathname.replace(/^\/states\/?/, "").replace(/\/$/, ""));
  const params = new URLSearchParams(location.search);
  const primitives = (params.get("primitives") === "radix" ? "radix" : "base-ui") as Primitives;
  const look = params.get("look") as Look | null;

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
        <Pane look={look} primitives={primitives} name={name} />
      ) : (
        <div className="grid grid-cols-2">
          <Pane look="light" primitives={primitives} name={name} />
          <Pane look="dark" primitives={primitives} name={name} />
        </div>
      )}
    </main>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
