import { primitiveNames } from "@internal/testing";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import NotFound, { Error404 } from "../blocks/error-404/error-404";
import { Error500, type Error500Props } from "../blocks/error-500/error-500";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-37 Error pages (%s)", (name) => {
  const draw = (block: React.ReactNode) =>
    render(<PrimitivesProvider value={name}>{block}</PrimitivesProvider>);
  const server = (props: Error500Props = {}) => draw(<Error500 {...props} />);

  it("error-404 has a kolam loop for its zero, what happened, a way home and a search", async () => {
    const { container } = draw(<Error404 />);
    const digits = screen.getByRole("img", { name: "404" });
    expect([...digits.children].map((part) => part.tagName.toLowerCase())).toEqual([
      "span",
      "svg",
      "span",
    ]);
    expect(digits).toHaveTextContent("44");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page wandered off");
    expect(
      screen.getByText(
        "The link may be old, or the page was moved. Check the address, or start from home.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Search docs" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("error-404 calls onSearch", async () => {
    const onSearch = vi.fn();
    draw(<Error404 onSearch={onSearch} />);
    await userEvent.click(screen.getByRole("button", { name: "Search docs" }));
    expect(onSearch).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("error-404 opens a search over its pages without one, and the picked page", async () => {
    const onOpenPage = vi.fn();
    draw(<Error404 onOpenPage={onOpenPage} />);
    await userEvent.click(screen.getByRole("button", { name: "Search docs" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("billing{Enter}");
    expect(onOpenPage).toHaveBeenCalledExactlyOnceWith("/docs/billing");
  });

  it("error-500 says what to do, with its ID as text and to copy", async () => {
    const { container } = server();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Something went wrong on our side",
    );
    expect(
      screen.getByText(
        "Your data is safe. Try again in a minute. If it keeps happening, send us the error ID.",
      ),
    ).toBeVisible();
    expect(screen.getByText("err_7f2c19a4").tagName).toBe("CODE");
    expect(screen.getByRole("button", { name: "Copy" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Status: degraded" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it.each(["resolve", "reject"] as const)("error-500 waits until its retry %ss", async (end) => {
    let settle = () => {};
    const onRetry = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          settle = () => (end === "resolve" ? resolve() : reject(new Error("Still down")));
        }),
    );
    server({ onRetry });
    const button = screen.getByRole("button", { name: /Try again/ });
    await userEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("[data-slot=spinner]")).not.toBeNull();
    await userEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(button).not.toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("[data-slot=spinner]")).toBeNull();
  });

  it.each([
    ["operational", "bg-success"],
    ["degraded", "bg-warning"],
    ["down", "bg-danger"],
  ] as const)("error-500 shows the status %s in words and colour", (status, colour) => {
    server({ errorId: "err_1", status, statusHref: "https://status.example.com" });
    const link = screen.getByRole("link", { name: `Status: ${status}` });
    expect(link).toHaveAttribute("href", "https://status.example.com");
    expect(link.querySelector("[data-slot=status-dot]")).toHaveClass(colour);
  });

  it("error-500 has no status link without a page for it", () => {
    server({ errorId: "err_1", status: "down" });
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("US-BLK-37 The 404 as Next.js's not-found page", () => {
  it("is the default export, needs no props, and renders on the server", () => {
    expect(NotFound).toBe(Error404);
    expect(renderToString(<NotFound />)).toContain("This page wandered off");
  });

  it("has no other file of its own, so it can be moved", async () => {
    const { readFile } = await import("node:fs/promises");
    const code = await readFile("blocks/error-404/error-404.tsx", "utf8");
    expect(code).toMatch(/^"use client";/);
    expect(code).not.toContain('from "./');
  });

  it("lists the components their files import", async () => {
    await expectUsesMatchImports("error-404", ["error-404.tsx"], []);
    await expectUsesMatchImports("error-500", ["error-500.tsx"], []);
  });
});
