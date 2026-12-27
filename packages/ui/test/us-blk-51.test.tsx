import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../src/primitives";
import { SubscribeCard } from "../templates/blog/shared/subscribe";
import { routes } from "../templates/blog/vite/routes";
import { openTemplate } from "./template-app";

describe.each(primitiveNames)("US-BLK-51 Beside the blog's writing (%s)", (primitives) => {
  const side = () => within(screen.getByRole("complementary", { name: "About Meera Iyer" }));
  const card = (onSubscribe: (email: string) => void | Promise<void>) =>
    render(
      <PrimitivesProvider value={primitives}>
        <SubscribeCard onSubscribe={onSubscribe} />
      </PrimitivesProvider>,
    );

  it("shows who writes here and a way to more", () => {
    openTemplate(routes, "/", primitives);
    expect(side().getByRole("heading", { name: "Meera Iyer" })).toBeVisible();
    expect(
      side().getByText(
        "Design systems at Kolam. I write about tokens, theming and the occasional kolam. Chennai.",
      ),
    ).toBeVisible();
    const more = side().getByRole("link", { name: "More about me" });
    expect(more).toHaveAttribute("href", "/about");
    expect(more.querySelector("svg")).not.toBeNull();
  });

  it("offers new posts by email, with what to expect", () => {
    openTemplate(routes, "/", primitives);
    expect(side().getByRole("heading", { name: "Get new posts by email" })).toBeVisible();
    expect(side().getByText("About twice a month. No spam.")).toBeVisible();
    expect(side().getByRole("textbox", { name: "Email" })).toHaveAttribute("type", "email");
    expect(side().getByRole("button", { name: "Subscribe" })).toBeVisible();
    expect(side().getByText("Join 3,240 readers")).toBeVisible();
  });

  it("hands over a valid address and thanks the reader", async () => {
    const onSubscribe = vi.fn();
    card(onSubscribe);
    await userEvent.type(screen.getByRole("textbox", { name: "Email" }), " reader@example.com ");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(onSubscribe).toHaveBeenCalledExactlyOnceWith("reader@example.com");
    const thanks = await screen.findByRole("status");
    expect(thanks).toHaveTextContent("Thanks. Check your inbox to confirm.");
    expect(thanks).toHaveFocus();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("asks for a real address, and sends nothing until it has one", async () => {
    const onSubscribe = vi.fn();
    const { container } = card(onSubscribe);
    const email = screen.getByRole("textbox", { name: "Email" });
    await userEvent.type(email, "reader@example");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByText("Enter an email address like name@company.com.")).toBeVisible();
    expect(email).toBeInvalid();
    expect(email).toHaveFocus();
    expect(onSubscribe).not.toHaveBeenCalled();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.type(email, ".com");
    expect(screen.queryByText("Enter an email address like name@company.com.")).toBeNull();
  });

  it("waits while it sends, once, and keeps the address when that fails", async () => {
    let fail = () => {};
    const onSubscribe = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          fail = () => reject(new Error("offline"));
        }),
    );
    card(onSubscribe);
    const email = screen.getByRole("textbox", { name: "Email" });
    await userEvent.type(email, "reader@example.com{Enter}{Enter}");
    expect(onSubscribe).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /Subscribe/ })).toHaveAttribute("aria-busy", "true");
    fail();
    expect(await screen.findByText("That didn’t go through. Try again.")).toBeVisible();
    expect(email).toHaveValue("reader@example.com");
  });

  it("moves the focus to the email field from the header's Subscribe", async () => {
    openTemplate(routes, "/", primitives);
    await userEvent.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Subscribe" }),
    );
    expect(side().getByRole("textbox", { name: "Email" })).toHaveFocus();
  });

  it("lists three works, each with a colour dot and its year", () => {
    openTemplate(routes, "/", primitives);
    const work = side().getByRole("region", { name: "Selected work" });
    const items = [...work.querySelectorAll<HTMLElement>("[data-slot=item]")];
    expect(items.map((item) => item.textContent)).toEqual([
      "Kolam Dark theme2026",
      "Line-art loaders2026",
      "Chart palette v22026",
    ]);
    for (const item of items) {
      expect(item.querySelector<HTMLElement>("[aria-hidden=true]")?.style.background).toMatch(
        /^var\(--/,
      );
    }
  });
});
