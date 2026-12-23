import { confirm, isCancel, select } from "@clack/prompts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context";
import type { FilePlan } from "../install";
import { settlePages } from "../run-install";
import { askFramework } from "./new-app";

vi.mock("@clack/prompts", () => ({
  confirm: vi.fn(),
  select: vi.fn(),
  multiselect: vi.fn(),
  isCancel: vi.fn((value: unknown) => value === "stop"),
}));

beforeEach(() => vi.clearAllMocks());

const page = (path: string) => ({ path, status: "skipped" }) as FilePlan;
const context = (interactive: boolean, yes = false) =>
  ({ interactive, options: { yes } }) as unknown as Context;

describe("US-CLI-52 What kolam init -t and kolam add <template> ask", () => {
  it("asks which framework, with Next.js selected and Vite below it", async () => {
    vi.mocked(select).mockResolvedValue("vite");
    expect(await askFramework()).toBe("vite");
    const [question] = vi.mocked(select).mock.calls[0] ?? [];
    expect(question).toMatchObject({ message: "Which framework?", initialValue: "next" });
    expect(question?.options.map((option) => option.label)).toEqual([
      "Next.js (App Router)",
      "Vite + React Router",
    ]);
  });

  it("asks about each page that is there and keeps it unless the answer is yes", async () => {
    const plans = [page("app/page.tsx"), page("app/checkout/page.tsx")];
    vi.mocked(confirm).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await settlePages(context(true), plans, undefined);
    expect(vi.mocked(confirm).mock.calls.map(([question]) => question)).toEqual([
      { message: "Overwrite app/page.tsx? A backup is kept.", initialValue: false },
      { message: "Overwrite app/checkout/page.tsx? A backup is kept.", initialValue: false },
    ]);
    expect(plans.map((plan) => plan.status)).toEqual(["written", "skipped"]);
  });

  it("asks nothing with --yes, --prefer or without a terminal", async () => {
    for (const [ctx, prefer, status] of [
      [context(true, true), undefined, "skipped"],
      [context(false), undefined, "skipped"],
      [context(true), "yours", "skipped"],
      [context(true), "registry", "written"],
    ] as const) {
      const plans = [page("app/page.tsx")];
      await settlePages(ctx, plans, prefer);
      expect(plans[0]?.status).toBe(status);
    }
    expect(confirm).not.toHaveBeenCalled();
  });

  it("stops the whole run on Ctrl-C", async () => {
    vi.mocked(confirm).mockResolvedValue("stop" as never);
    expect(isCancel("stop")).toBe(true);
    await expect(settlePages(context(true), [page("app/page.tsx")], undefined)).rejects.toThrow(
      "Cancelled. Nothing was written.",
    );
  });
});
