import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Settings01, type Settings01Props } from "../blocks/settings-01/settings-01";
import { AppearanceScript } from "../blocks/settings-01/use-appearance";
import { PrimitivesProvider } from "../src/primitives";
import { ThemeProvider } from "../src/theme-provider";

const html = document.documentElement;

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  for (const name of ["data-mode", "data-density", "data-reduced-motion"]) {
    html.removeAttribute(name);
  }
});

describe.each(primitiveNames)("US-BLK-35 Density, motion and the settings sidebar (%s)", (name) => {
  const page = (props: Settings01Props = {}) => (
    <PrimitivesProvider value={name}>
      <ThemeProvider>
        <Settings01 {...props} />
      </ThemeProvider>
    </PrimitivesProvider>
  );

  it("offers three densities with what each is for, Default picked", () => {
    render(page());
    const group = screen.getByRole("radiogroup", {
      name: "Density",
      description: "Compact fits more rows in tables and lists.",
    });
    const named = (label: string, description: string) =>
      within(group).getByRole("radio", { name: label, description });
    expect(named("Compact", "32 px rows. Best for big tables.")).not.toBeChecked();
    expect(named("Default", "40 px rows.")).toBeChecked();
    expect(named("Comfortable", "48 px rows. Easier on touch screens.")).not.toBeChecked();
  });

  it("applies and stores a density, which is there on the next visit", async () => {
    const { unmount } = render(page());
    await userEvent.click(screen.getByRole("radio", { name: "Compact" }));
    expect(html).toHaveAttribute("data-density", "compact");
    expect(localStorage.getItem("kolam-settings-01-density")).toBe("compact");
    unmount();
    html.removeAttribute("data-density");
    render(page());
    expect(screen.getByRole("radio", { name: "Compact" })).toBeChecked();
    expect(html).toHaveAttribute("data-density", "compact");
  });

  it("reads Off and then On, and tells the page, until it is turned off again", async () => {
    render(page());
    const motion = screen.getByRole("switch", {
      name: "Reduce motion",
      description: "Turns off animated charts and page transitions.",
    });
    const label = () =>
      motion.closest("label")?.querySelector("span[aria-hidden=true]:last-child")?.textContent;
    expect(motion).not.toBeChecked();
    expect(label()).toBe("Off");
    await userEvent.click(motion);
    expect(motion).toBeChecked();
    expect(label()).toBe("On");
    expect(html).toHaveAttribute("data-reduced-motion", "always");
    expect(localStorage.getItem("kolam-settings-01-reduced-motion")).toBe("always");
    // Off leaves it to the system, which may still ask for less motion.
    await userEvent.click(motion);
    expect(label()).toBe("Off");
    expect(html).not.toHaveAttribute("data-reduced-motion");
    expect(localStorage.getItem("kolam-settings-01-reduced-motion")).toBeNull();
  });

  it("has Back to Lumen and Appearance alone in its sidebar", () => {
    render(page());
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Back to Lumen", "Appearance"]);
    expect(within(nav).getByRole("link", { name: "Appearance" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("takes groups of pages, and shows another page in place of Appearance", () => {
    render(
      page({
        nav: [
          {
            group: "Account",
            items: ["Profile", "Notifications", "Appearance", "Security"].map((label) => ({
              label,
              href: `/settings/${label.toLowerCase()}`,
            })),
          },
        ],
        currentPath: "/settings/profile",
        children: <h1>Profile</h1>,
      }),
    );
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(within(nav).getByRole("link", { name: "Back to Lumen" })).toBeInTheDocument();
    const group = within(nav).getByRole("group", { name: "Account" });
    const links = within(group).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Profile",
      "Notifications",
      "Appearance",
      "Security",
    ]);
    expect(links[0]).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Profile");
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("US-BLK-35 Its first paint", () => {
  const run = (props = {}) => {
    const { container } = render(<AppearanceScript {...props} />);
    new Function(container.querySelector("script")?.textContent ?? "")();
  };

  it("has the stored density and motion before the first paint", () => {
    localStorage.setItem("acme-density", "comfortable");
    localStorage.setItem("acme-reduced-motion", "always");
    run();
    expect(html).not.toHaveAttribute("data-density");
    run({ storageKey: "acme" });
    expect(html).toHaveAttribute("data-density", "comfortable");
    expect(html).toHaveAttribute("data-reduced-motion", "always");
  });

  it("can't be broken out of by its key", () => {
    const { container } = render(<AppearanceScript storageKey={"</script>"} />);
    expect(container.querySelector("script")?.textContent).not.toContain("</script>");
  });
});
