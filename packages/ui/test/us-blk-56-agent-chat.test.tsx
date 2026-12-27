import { primitiveNames } from "@internal/testing";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PrimitivesProvider } from "../src/primitives";
import { reply } from "../templates/agent-chat/shared/assistant";
import { routes } from "../templates/agent-chat/vite/routes";

vi.mock("../templates/agent-chat/shared/assistant", () => ({ reply: vi.fn() }));

beforeAll(() => {
  Element.prototype.getAnimations ??= () => [];
});
afterEach(() => {
  vi.mocked(reply).mockReset();
});

describe.each(primitiveNames)("US-BLK-56 The agent chat template (%s)", (name) => {
  const open = () =>
    render(
      <PrimitivesProvider value={name}>
        <RouterProvider router={createMemoryRouter(routes)} />
      </PrimitivesProvider>,
    );
  const send = async (words: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "New chat" }));
    await user.type(screen.getByRole("textbox"), `${words}{Enter}`);
    return user;
  };

  it("starts a chat named after the question, and streams the answer into it", async () => {
    vi.mocked(reply).mockImplementation(async function* () {
      yield "Twelve ";
      yield "orders.";
    });
    open();
    expect(screen.getByRole("heading", { level: 1, name: "Assistant" })).toBeInTheDocument();
    await send("How many orders today?");
    expect(await screen.findByText("Twelve orders.")).toBeVisible();
    expect(screen.getAllByText("How many orders today?").length).toBeGreaterThan(1);
    expect(vi.mocked(reply).mock.calls[0]?.[0]).toBe("How many orders today?");
  });

  it("stops the answer when asked to", async () => {
    let signal: AbortSignal | undefined;
    vi.mocked(reply).mockImplementation(async function* (_question, given) {
      signal = given;
      yield "First words";
      await new Promise<void>((resolve) => given.addEventListener("abort", () => resolve()));
    });
    open();
    const user = await send("Tell me everything");
    await screen.findByText("First words");
    await user.click(screen.getByRole("button", { name: "Stop the reply" }));
    expect(signal?.aborted).toBe(true);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Stop the reply" })).toBeNull(),
    );
    expect(screen.getByText("First words")).toBeVisible();
  });

  it("offers another try when the answer fails, and asks the same again", async () => {
    vi.mocked(reply)
      // biome-ignore lint/correctness/useYield: it fails before its first words.
      .mockImplementationOnce(async function* () {
        throw new Error("offline");
      })
      .mockImplementationOnce(async function* () {
        yield "Here now.";
      });
    open();
    const user = await send("Are you there?");
    await user.click(await screen.findByRole("button", { name: /Try again/ }));
    expect(await screen.findByText("Here now.")).toBeVisible();
    expect(vi.mocked(reply).mock.calls.map((call) => call[0])).toEqual([
      "Are you there?",
      "Are you there?",
    ]);
  });
});
