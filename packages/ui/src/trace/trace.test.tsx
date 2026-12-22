import { eachPrimitive } from "@internal/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Message } from "../message";
import { PrimitivesProvider } from "../primitives";
import { Trace, type TraceStep } from ".";
import { TraceAgentDemo } from "./trace.agent.demo";
import { TraceCompactDemo } from "./trace.compact.demo";
import { TraceDemo } from "./trace.demo";
import { TraceStates } from "./trace.states";

const hasClass = (el: Element, name: string) =>
  (el.getAttribute("class") ?? "").split(/\s+/).includes(name);
const rows = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-slot=trace-step]"),
];
const part = (el: HTMLElement | undefined, name: string) =>
  (el as HTMLElement).querySelector(`[data-slot=${name}]`) as HTMLElement;

const running: TraceStep[] = [
  {
    id: "search",
    title: "Searched the docs",
    description: "seat limits",
    duration: "1.2 s",
    status: "done",
  },
  { id: "read", title: "Read 3 pages", duration: "0.8 s", status: "done" },
  { id: "write", title: "Writing the answer", status: "running" },
];

const toolCall: TraceStep = {
  id: "search_docs",
  title: "search_docs",
  description: "Tool call",
  duration: "1.2 s",
  status: "done",
  input: { query: "seat limits", limit: 5 },
  output: "3 pages: Plans, Team seats, Billing FAQ",
};

// Trace has no primitive of its own; its collapsible rows are the installed ones.
describe.each(eachPrimitive({ "base-ui": Trace, radix: Trace }))(
  "US-CMP-50 Trace (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("shows each step with an icon, title, description, duration and a status icon with a word", () => {
      const { container } = renderIn(<Trace steps={running} />);
      const [search, read, write] = rows(container);
      expect(part(search, "trace-icon").querySelector("svg")).not.toBeNull();
      expect(part(search, "trace-title")).toHaveTextContent("Searched the docs");
      expect(part(search, "trace-description")).toHaveTextContent("seat limits");
      expect(part(search, "trace-duration")).toHaveTextContent("1.2 s");
      expect(hasClass(part(search, "trace-duration"), "tabular-nums")).toBe(true);
      expect(part(search, "trace-status")).toHaveTextContent("Done");
      expect(part(search, "trace-status").querySelector("svg")).not.toBeNull();
      expect(part(read, "trace-status")).toHaveTextContent("Done");
      expect(part(write, "trace-status")).toHaveTextContent("Running");
      expect(part(write, "trace-status").querySelector("[data-slot=spinner]")).not.toBeNull();
      // The 24 px tile on the muted surface.
      const tile = part(search, "trace-icon");
      expect(hasClass(tile, "size-6")).toBe(true);
      expect(hasClass(tile, "bg-muted")).toBe(true);
    });

    it("keeps a duration in order in a right-to-left row", () => {
      const { container } = renderIn(
        <div dir="rtl">
          <Trace steps={running} />
        </div>,
      );
      expect(part(rows(container)[1], "trace-duration").querySelector("bdi")).toHaveTextContent(
        /^0\.8 s$/,
      );
    });

    it("shows a running step's spinner after 300 ms, by a timer that reduced motion can't skip", () => {
      vi.useFakeTimers();
      try {
        const { container } = renderIn(<Trace steps={running} />);
        const spinner = () =>
          container.querySelector<HTMLElement>("[data-slot=spinner]") as HTMLElement;
        act(() => vi.advanceTimersByTime(299));
        expect(hasClass(spinner(), "invisible")).toBe(true);
        expect(spinner().className).not.toContain("motion-reduce");
        act(() => vi.advanceTimersByTime(1));
        expect(hasClass(spinner(), "invisible")).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });

    it("words and colours every status", () => {
      const statuses: TraceStep["status"][] = ["done", "running", "pending", "failed", "skipped"];
      const { container } = renderIn(
        <Trace steps={statuses.map((status) => ({ id: status, title: status, status }))} />,
      );
      const words = rows(container).map((row) => part(row, "trace-status"));
      expect(words.map((status) => status.textContent?.replace(/^,\s*/, ""))).toEqual([
        "Done",
        "Running",
        "Waiting",
        "Failed",
        "Skipped",
      ]);
      const colours = [
        "text-success-text",
        "text-accent-text",
        "[&_svg]:text-faint-foreground",
        "text-danger-text",
        "text-muted-foreground",
      ];
      words.forEach((status, index) => {
        expect(hasClass(status, colours[index] as string)).toBe(true);
      });
    });

    it("shimmers a running title, stops it with reduced motion and slows the spinner", () => {
      const { container } = renderIn(<Trace steps={running} />);
      const write = rows(container)[2] as HTMLElement;
      const classes = part(write, "trace-title").className;
      expect(classes).toContain(
        "after:animate-[kolam-shimmer_var(--duration-loop)_linear_infinite]",
      );
      expect(classes).toMatch(/motion-reduce:after:hidden/);
      expect(classes).toMatch(/motion-reduce:after:animate-none/);
      const turn = write.querySelector("[data-slot=spinner] svg")?.getAttribute("class") ?? "";
      expect(turn).toContain("animate-[kolam-spin_calc(var(--duration-slower)*2)_linear_infinite]");
      expect(turn).toContain(
        "motion-reduce:animate-[kolam-spin_calc(var(--duration-slower)*6)_linear_infinite]",
      );
      // Done steps keep still.
      expect(part(rows(container)[0] as HTMLElement, "trace-title").className).not.toContain(
        "kolam-shimmer",
      );
    });

    it("opens a tool call with Enter or Space and shows its input as JSON and its output as text", async () => {
      const user = userEvent.setup();
      renderIn(<Trace steps={[toolCall]} />);
      const row = screen.getByRole("button", { name: /search_docs/ });
      expect(row).toHaveAttribute("aria-expanded", "false");
      row.focus();
      await user.keyboard("{Enter}");
      expect(row).toHaveAttribute("aria-expanded", "true");
      const input = document.querySelector("[data-slot=trace-input]") as HTMLElement;
      expect(input).toHaveTextContent("Input");
      const code = within(input).getByText((_, el) => el?.tagName === "PRE");
      expect(code.textContent).toContain('"query": "seat limits"');
      expect(code.textContent).toContain('"limit": 5');
      const output = document.querySelector("[data-slot=trace-output]") as HTMLElement;
      expect(output).toHaveTextContent("Output");
      expect(output).toHaveTextContent("3 pages: Plans, Team seats, Billing FAQ");
      expect(output.querySelector("[data-slot=code-block]")).toBeNull();
      await user.keyboard(" ");
      expect(row).toHaveAttribute("aria-expanded", "false");
    });

    it("shows output in a code block when it is JSON", async () => {
      const user = userEvent.setup();
      renderIn(
        <Trace
          steps={[
            { ...toolCall, id: "a", title: "object", output: { pages: 3 } },
            { ...toolCall, id: "b", title: "text", output: '{ "pages": 3 }' },
          ]}
        />,
      );
      await user.click(screen.getByRole("button", { name: /object/ }));
      await user.click(screen.getByRole("button", { name: /text/ }));
      const outputs = [...document.querySelectorAll<HTMLElement>("[data-slot=trace-output]")];
      for (const output of outputs) {
        const block = output.querySelector("[data-slot=code-block]");
        expect(block).not.toBeNull();
        expect(block?.textContent).toContain('"pages": 3');
      }
    });

    it("shows a failed step with the alert icon in the danger colour, Failed and why", () => {
      const { container } = renderIn(
        <Trace
          steps={[
            {
              id: "invoice",
              title: "fetch_invoice",
              description: "Couldn't reach api.acme.dev. Timed out after 30 s.",
              status: "failed",
            },
          ]}
        />,
      );
      const row = rows(container)[0] as HTMLElement;
      const status = part(row, "trace-status");
      expect(status).toHaveTextContent("Failed");
      expect(hasClass(status, "text-danger-text")).toBe(true);
      expect(status.querySelector("svg")).not.toBeNull();
      expect(part(row, "trace-description")).toHaveTextContent(
        "Couldn't reach api.acme.dev. Timed out after 30 s.",
      );
    });

    it("says why a skipped step without a description was skipped", () => {
      const { container } = renderIn(
        <Trace steps={[{ id: "summary", title: "Write the summary", status: "skipped" }]} />,
      );
      expect(part(rows(container)[0] as HTMLElement, "trace-description")).toHaveTextContent(
        "Skipped because the step before failed.",
      );
    });

    it("shows a subagent's steps indented as a nested list when its step is open", async () => {
      const user = userEvent.setup();
      renderIn(
        <Trace
          steps={[
            {
              id: "research",
              title: "Research agent",
              description: "4 steps",
              duration: "6.1 s",
              status: "done",
              steps: [
                { id: "web", title: "Searched the web", duration: "2.0 s", status: "done" },
                { id: "sources", title: "Read 5 sources", duration: "3.4 s", status: "done" },
              ],
            },
          ]}
        />,
      );
      await user.click(screen.getByRole("button", { name: /Research agent/ }));
      const outer = screen.getByRole("list", { name: "Steps" });
      const nested = outer.querySelector("[data-slot=trace-steps]") as HTMLElement;
      expect(nested.tagName).toBe("OL");
      expect(within(nested).getAllByRole("listitem")).toHaveLength(2);
      expect(nested).toHaveTextContent("Searched the web");
      // The detail lines up with the title.
      expect(hasClass(nested.parentElement as HTMLElement, "ps-10.5")).toBe(true);
    });

    it("is an ordered list named Steps by default, with each status word read with its row", () => {
      const { unmount } = renderIn(<Trace steps={[...running, toolCall]} />);
      const list = screen.getByRole("list", { name: "Steps" });
      expect(list.tagName).toBe("OL");
      expect(within(list).getAllByRole("listitem")).toHaveLength(4);
      expect(
        screen.getByRole("button", { name: /search_docs.*Tool call.*1\.2 s.*Done/ }),
      ).toBeVisible();
      unmount();
      renderIn(<Trace aria-label="How this answer was made" steps={running} />);
      expect(screen.getByRole("list", { name: "How this answer was made" })).toBeVisible();
    });

    it("makes only steps with detail a button with a chevron", () => {
      const { container } = renderIn(<Trace steps={[...running, toolCall]} />);
      const triggers = container.querySelectorAll("button[data-trace-row]");
      expect(triggers).toHaveLength(1);
      expect(triggers[0]?.tagName).toBe("BUTTON");
      const plain = rows(container)[0] as HTMLElement;
      expect(plain.querySelector("button")).toBeNull();
      expect(plain.querySelector("svg path[d='M6 9l6 6 6-6']")).toBeNull();
    });

    it("takes 36 px rows, 44 px on touch screens, and 28 px compact rows without descriptions", () => {
      const { container, unmount } = renderIn(<Trace steps={[...running, toolCall]} />);
      const plain = (rows(container)[0] as HTMLElement).firstElementChild as HTMLElement;
      const button = screen.getByRole("button", { name: /search_docs/ });
      for (const row of [plain, button]) {
        expect(hasClass(row, "min-h-9")).toBe(true);
        expect(hasClass(row, "pointer-coarse:min-h-touch-min")).toBe(true);
      }
      unmount();
      const compact = renderIn(<Trace variant="compact" steps={running} />);
      const row = (rows(compact.container)[0] as HTMLElement).firstElementChild as HTMLElement;
      expect(hasClass(row, "min-h-7")).toBe(true);
      expect(hasClass(part(row, "trace-description"), "sr-only")).toBe(true);
    });

    it("lets the app control which steps are open", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      renderIn(<Trace steps={[toolCall]} open={[]} onOpenChange={onOpenChange} />);
      await user.click(screen.getByRole("button", { name: /search_docs/ }));
      expect(onOpenChange).toHaveBeenCalledWith(["search_docs"]);
      expect(screen.getByRole("button", { name: /search_docs/ })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    it("sits in a message's trace slot above the reply", () => {
      const { container } = renderIn(
        <Message role="assistant" content="Here it is." trace={<Trace steps={running} />} />,
      );
      const trace = container.querySelector("[data-slot=trace]") as HTMLElement;
      const content = container.querySelector("[data-slot=message-content]") as HTMLElement;
      expect(
        trace.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("has no axe violations on the demos and the states sheet", async () => {
      for (const ui of [
        <TraceDemo key="d" />,
        <TraceAgentDemo key="a" />,
        <TraceCompactDemo key="c" />,
        <TraceStates key="s" />,
      ]) {
        const { container, unmount } = renderIn(ui);
        expect((await axe(container)).violations).toEqual([]);
        unmount();
      }
    });

    it("says a status in your own words, with its icon kept", () => {
      const { container } = renderIn(
        <Trace
          steps={[
            { id: "a", title: "Edit 3 files", status: "pending", statusLabel: "Needs your OK" },
            { id: "b", title: "Send an email", status: "skipped", statusLabel: "Denied" },
            { id: "c", title: "seats.test.ts", status: "done", statusLabel: "Passed" },
            { id: "d", title: "Run the type check", status: "pending" },
          ]}
        />,
      );
      const words = rows(container).map((row) => part(row, "trace-status"));
      expect(words.map((word) => word.textContent?.replace(/^,\s*/, ""))).toEqual([
        "Needs your OK",
        "Denied",
        "Passed",
        "Waiting",
      ]);
      for (const word of words) expect(word.querySelector("svg")).not.toBeNull();
    });

    it("takes a role around the list, which stays an ordered list of steps", async () => {
      const { container } = renderIn(<Trace steps={running} role="status" aria-label="Progress" />);
      const region = screen.getByRole("status", { name: "Progress" });
      expect(region).toHaveAttribute("data-slot", "trace");
      const list = within(region).getByRole("list", { name: "Progress" });
      expect(list.tagName).toBe("OL");
      expect(within(list).getAllByRole("listitem")).toHaveLength(3);
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
