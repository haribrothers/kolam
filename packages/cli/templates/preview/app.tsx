import { Component, type ReactNode, useEffect, useState } from "react";

/** One preview file: the states to show, and optionally the sizes to show each state in. */
export interface PreviewDefinition {
  item?: string;
  title?: string;
  sizes?: string[];
  states: Record<string, (props: { size?: string }) => ReactNode>;
}

export interface PreviewTheme {
  id: string;
  title: string;
}

export interface PreviewItem {
  name: string;
  title: string;
}

interface AppProps {
  registry: string;
  previews: Record<string, { default?: PreviewDefinition }>;
  items: PreviewItem[];
  themes: PreviewTheme[];
  defaultTheme: string;
}

const modes = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
] as const;

class StateBoundary extends Component<{ children: ReactNode }, { error?: string }> {
  override state: { error?: string } = {};
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  override render() {
    if (this.state.error) return <p role="alert">This state didn't render: {this.state.error}</p>;
    return this.props.children;
  }
}

/** The item a preview file shows: its `item` field, or its file name. */
function itemOf(file: string, definition: PreviewDefinition): string {
  return definition.item ?? (file.split("/").pop() ?? file).replace(/\.preview\.tsx$/, "");
}

/** "Light · default", "Light · loading", "Light · Acme theme", "Light · loading · Acme theme". */
export function cardLabel(mode: string, state: string, theme?: string): string {
  const parts = [mode];
  if (!(theme && state === "default")) parts.push(state);
  if (theme) parts.push(theme);
  return parts.join(" · ");
}

const chrome = {
  page: {
    minHeight: "100vh",
    margin: 0,
    padding: "24px",
    background: "var(--background-sunken, #fafaf9)",
    color: "var(--foreground, #18181b)",
    fontFamily: "var(--font-sans, system-ui, sans-serif)",
  },
  header: { display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px" },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
    gap: "16px",
  },
  card: {
    border: "1px solid var(--border, #e7e5e4)",
    borderRadius: "var(--radius-card, 12px)",
    background: "var(--surface, #ffffff)",
    overflow: "hidden",
  },
  label: { margin: 0, padding: "8px 12px", fontSize: "13px" },
  body: { padding: "16px", background: "var(--background)", color: "var(--foreground)" },
} as const;

/** The `kolam dev` preview site: every item in light and dark, in every size and state. */
export function PreviewApp({ registry, previews, items, themes, defaultTheme }: AppProps) {
  const [theme, setTheme] = useState(defaultTheme);
  useEffect(() => {
    document.documentElement.dataset.kolamReady = "true";
  }, []);
  const picked = theme === defaultTheme ? undefined : themes.find((t) => t.id === theme)?.title;
  const entries = Object.entries(previews)
    .flatMap(([file, module]) =>
      module.default ? [{ name: itemOf(file, module.default), definition: module.default }] : [],
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div style={chrome.page}>
      <header style={chrome.header}>
        <h1 style={{ fontSize: "18px", margin: 0 }}>{registry} previews</h1>
        <label style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "14px" }}>
          Theme
          <select aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value)}>
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
      </header>
      <main>
        {entries.map(({ name, definition }) => {
          const title = definition.title ?? items.find((item) => item.name === name)?.title ?? name;
          return (
            <section key={name} aria-label={title} style={{ marginBottom: "32px" }}>
              <h2 style={{ fontSize: "15px" }}>{title}</h2>
              <div style={chrome.grid}>
                {modes.flatMap((mode) =>
                  Object.entries(definition.states).map(([state, render]) => {
                    const label = cardLabel(mode.label, state, picked);
                    return (
                      <article
                        key={`${mode.id}-${state}`}
                        style={chrome.card}
                        data-preview-card=""
                        data-item={name}
                        data-state={state}
                        data-mode={mode.id}
                      >
                        <p style={chrome.label} data-preview-label="">
                          {label}
                        </p>
                        <div
                          style={chrome.body}
                          data-preview-body=""
                          data-theme={theme}
                          data-mode={mode.id}
                        >
                          <StateBoundary>
                            {definition.sizes ? (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                                {definition.sizes.map((size) => (
                                  <div key={size} data-preview-size={size}>
                                    {render({ size })}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              render({})
                            )}
                          </StateBoundary>
                        </div>
                      </article>
                    );
                  }),
                )}
              </div>
            </section>
          );
        })}
        {entries.length === 0 ? (
          <p>No previews yet. Add one at previews/&lt;item&gt;.preview.tsx.</p>
        ) : null}
      </main>
    </div>
  );
}
