import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { type TreeItem, TreeView, type TreeViewProps } from ".";

const files: TreeItem[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "components",
        label: "components",
        children: [
          { id: "button.tsx", label: "button.tsx" },
          { id: "card.tsx", label: "card.tsx" },
        ],
      },
      { id: "lib", label: "lib", children: [{ id: "utils.ts", label: "utils.ts" }] },
      { id: "index.ts", label: "index.ts" },
    ],
  },
  { id: "docs", label: "docs", children: [{ id: "intro.mdx", label: "intro.mdx" }] },
  { id: "registry", label: "registry", children: [] },
  { id: "package.json", label: "package.json" },
];

const item = (name: string) => screen.getByRole("treeitem", { name });

function Files(props: Partial<TreeViewProps>) {
  return <TreeView aria-label="Files" items={files} {...props} />;
}

describe("US-CMP-23 TreeView", () => {
  it("is a tree whose items carry aria-level, and folders aria-expanded", () => {
    render(<Files defaultExpanded={["src"]} />);
    expect(screen.getByRole("tree", { name: "Files" })).toBeInTheDocument();
    expect(item("src")).toHaveAttribute("aria-level", "1");
    expect(item("src")).toHaveAttribute("aria-expanded", "true");
    expect(item("components")).toHaveAttribute("aria-level", "2");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    expect(item("index.ts")).toHaveAttribute("aria-level", "2");
    expect(item("index.ts")).not.toHaveAttribute("aria-expanded");
    expect(item("package.json")).toHaveAttribute("aria-posinset", "4");
    expect(item("package.json")).toHaveAttribute("aria-setsize", "4");
  });

  it("opens a closed folder with Right, then moves to its first child with Right again", async () => {
    render(<Files defaultExpanded={["src"]} />);
    await userEvent.click(item("components"));
    // A click on a folder also opens it; close it again to start from a closed folder.
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowRight}");
    expect(item("components")).toHaveAttribute("aria-expanded", "true");
    expect(item("components")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(item("button.tsx")).toHaveFocus();
  });

  it("moves to the parent with Left on a child, and closes an open folder with Left", async () => {
    render(<Files defaultExpanded={["src", "components"]} />);
    await userEvent.tab();
    expect(item("src")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(item("button.tsx")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("components")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: "button.tsx" })).toBeNull();
  });

  it("moves with Up, Down, Home and End and keeps one Tab stop", async () => {
    render(<Files />);
    await userEvent.tab();
    expect(item("src")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(item("docs")).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(item("package.json")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(item("registry")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(item("src")).toHaveFocus();
    expect(screen.getAllByRole("treeitem").filter((el) => el.tabIndex === 0)).toHaveLength(1);
  });

  it("opens every sibling folder with *", async () => {
    render(<Files defaultExpanded={["src"]} />);
    await userEvent.click(item("index.ts"));
    await userEvent.keyboard("*");
    expect(item("components")).toHaveAttribute("aria-expanded", "true");
    expect(item("lib")).toHaveAttribute("aria-expanded", "true");
    // Folders on other levels stay as they were.
    expect(item("docs")).toHaveAttribute("aria-expanded", "false");
  });

  it("shows a Loading… row under a lazy folder until its children arrive", async () => {
    let resolve: (children: TreeItem[]) => void = () => {};
    const loadChildren = vi.fn(
      () =>
        new Promise<TreeItem[]>((done) => {
          resolve = done;
        }),
    );
    render(<Files loadChildren={loadChildren} />);
    await userEvent.click(item("registry"));
    expect(loadChildren).toHaveBeenCalledWith("registry");
    expect(item("registry")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    await act(async () => resolve([{ id: "index.json", label: "index.json" }]));
    expect(screen.queryByText("Loading…")).toBeNull();
    expect(item("index.json")).toHaveAttribute("aria-level", "2");
    expect(item("registry")).not.toHaveAttribute("aria-busy");
    expect(loadChildren).toHaveBeenCalledOnce();
  });

  it("selects with Enter and click, and reports the selection", async () => {
    const onSelectedChange = vi.fn();
    render(<Files defaultExpanded={["docs"]} onSelectedChange={onSelectedChange} />);
    await userEvent.click(item("intro.mdx"));
    expect(item("intro.mdx")).toHaveAttribute("aria-selected", "true");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["intro.mdx"]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(item("registry")).toHaveAttribute("aria-selected", "true");
    expect(item("intro.mdx")).toHaveAttribute("aria-selected", "false");
  });

  it("jumps to the next item whose name starts with the typed letters", async () => {
    render(<Files defaultExpanded={["src", "components"]} />);
    await userEvent.tab();
    await userEvent.keyboard("c");
    expect(item("components")).toHaveFocus();
    await userEvent.keyboard("c");
    expect(item("card.tsx")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await userEvent.keyboard("pa");
    expect(item("package.json")).toHaveFocus();
  });

  it("follows controlled expanded and selected props", async () => {
    function Controlled() {
      const [expanded, setExpanded] = useState<string[]>([]);
      return (
        <>
          <Files expanded={expanded} onExpandedChange={setExpanded} selected={["docs"]} />
          <p>Open: {expanded.join(",")}</p>
        </>
      );
    }
    render(<Controlled />);
    expect(item("docs")).toHaveAttribute("aria-selected", "true");
    await userEvent.click(item("src"));
    expect(screen.getByText("Open: src")).toBeInTheDocument();
  });

  it("indents 16 px per level", () => {
    render(<Files defaultExpanded={["src", "components"]} />);
    expect(item("src").style.paddingInlineStart).toContain("(2 + 4 * 0)");
    expect(item("button.tsx").style.paddingInlineStart).toContain("(2 + 4 * 2)");
    expect(item("src").className).toMatch(/\bh-7\b/);
  });

  describe.each(["base-ui", "radix"] as const)("with checkboxes (%s)", (primitives) => {
    const themes: TreeItem[] = [
      {
        id: "themes",
        label: "themes",
        children: [
          { id: "saffron", label: "saffron" },
          { id: "indigo", label: "indigo" },
        ],
      },
    ];

    function Ticked({ initial = [] as string[] }) {
      const [selected, setSelected] = useState(initial);
      return (
        <PrimitivesProvider value={primitives}>
          <TreeView
            aria-label="Export"
            items={themes}
            defaultExpanded={["themes"]}
            checkboxes
            selected={selected}
            onSelectedChange={setSelected}
          />
        </PrimitivesProvider>
      );
    }

    it("shows a parent as partly ticked when some children are ticked", () => {
      render(<Ticked initial={["indigo"]} />);
      expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
      expect(item("themes")).toHaveAttribute("aria-checked", "mixed");
      expect(item("indigo")).toHaveAttribute("aria-checked", "true");
      expect(item("saffron")).toHaveAttribute("aria-checked", "false");
    });

    it("ticks every child with the folder, and the folder once every child is ticked", async () => {
      render(<Ticked />);
      await userEvent.click(item("themes"));
      expect(item("saffron")).toHaveAttribute("aria-checked", "true");
      expect(item("indigo")).toHaveAttribute("aria-checked", "true");
      await userEvent.keyboard("{ArrowDown} ");
      expect(item("saffron")).toHaveAttribute("aria-checked", "false");
      expect(item("themes")).toHaveAttribute("aria-checked", "mixed");
      await userEvent.keyboard(" ");
      expect(item("themes")).toHaveAttribute("aria-checked", "true");
    });

    it("keeps the box out of the Tab order and toggles when it is clicked", async () => {
      render(<Ticked />);
      const box = item("saffron").querySelector("[data-slot=checkbox]") as HTMLElement;
      expect(box.tabIndex).toBe(-1);
      await userEvent.click(box);
      expect(item("saffron")).toHaveAttribute("aria-checked", "true");
    });

    it("has no axe violations", async () => {
      const { container } = render(<Ticked initial={["indigo"]} />);
      expect((await axe(container)).violations).toEqual([]);
    });
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Files
        defaultExpanded={["src", "registry"]}
        defaultSelected={["index.ts"]}
        loadChildren={() => new Promise(() => {})}
      />,
    );
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows content at a row's end, read with the name, and draws content in place of the label", async () => {
    render(
      <Files
        items={[
          { id: "a", label: "notes.md", end: <span>+12</span> },
          { id: "b", label: "plans.ts", content: <s>plans.ts</s>, end: <span>Deleted</span> },
          { id: "c", label: "readme.md" },
        ]}
      />,
    );
    const [notes, plans, readme] = screen.getAllByRole("treeitem");
    expect(notes?.lastElementChild).toHaveAttribute("data-slot", "tree-view-end");
    expect(notes?.lastElementChild).toHaveTextContent("+12");
    expect(plans?.querySelector("s")).toHaveTextContent("plans.ts");
    expect(plans).toHaveTextContent("plans.tsDeleted");
    // A row without it has nothing extra.
    expect(readme?.querySelector("[data-slot=tree-view-end]")).toBeNull();
    // Typing still finds a row by its label, whatever it draws.
    await userEvent.tab();
    await userEvent.keyboard("pl");
    expect(plans).toHaveFocus();
  });
});
