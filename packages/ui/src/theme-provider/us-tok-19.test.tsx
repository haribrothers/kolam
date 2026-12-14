import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, type Transparency, useTheme } from ".";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-transparency");
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

function Probe() {
  const { transparency } = useTheme();
  return <output aria-label="transparency">{transparency}</output>;
}

const html = () => document.documentElement;

function App({ transparency }: { transparency?: Transparency }) {
  return (
    <ThemeProvider {...(transparency ? { transparency } : {})}>
      <Probe />
    </ThemeProvider>
  );
}

describe("US-TOK-19 ThemeProvider transparency", () => {
  it("writes data-transparency=reduce on <html> and useTheme returns it", () => {
    render(<App transparency="reduce" />);
    expect(html()).toHaveAttribute("data-transparency", "reduce");
    expect(screen.getByLabelText("transparency")).toHaveTextContent("reduce");
  });

  it("follows the system by default and writes nothing", () => {
    render(<App />);
    expect(html()).not.toHaveAttribute("data-transparency");
    expect(screen.getByLabelText("transparency")).toHaveTextContent("system");
  });

  it("removes the attribute when set back to system, without a reload", () => {
    const { rerender, unmount } = render(<App transparency="reduce" />);
    expect(html()).toHaveAttribute("data-transparency", "reduce");
    rerender(<App transparency="system" />);
    expect(html()).not.toHaveAttribute("data-transparency");
    expect(screen.getByLabelText("transparency")).toHaveTextContent("system");
    rerender(<App transparency="reduce" />);
    unmount();
    expect(html()).not.toHaveAttribute("data-transparency");
  });
});
