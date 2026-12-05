import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  formatUtcOffset,
  implementations,
  listTimeZones,
  matchesTimeZone,
  TimeZoneSelect,
} from ".";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
});

// The clock and the device's zone are fixed: 5 Dec 2026, in Kolkata (reported by its old name).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T06:30:00Z"));
  vi.spyOn(Temporal.Now, "timeZoneId").mockReturnValue("Asia/Calcutta");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const labels = (list: HTMLElement) =>
  within(list)
    .getAllByRole("option")
    .map((option) => option.textContent ?? "");

describe("time zone data", () => {
  it("formats offsets as UTC+5:30, UTC-4 and UTC+0", () => {
    expect(formatUtcOffset(330)).toBe("UTC+5:30");
    expect(formatUtcOffset(-240)).toBe("UTC-4");
    expect(formatUtcOffset(345)).toBe("UTC+5:45");
    expect(formatUtcOffset(-570)).toBe("UTC-9:30");
    expect(formatUtcOffset(0)).toBe("UTC+0");
  });

  it("names zones by city and country, under today's names", () => {
    const entries = listTimeZones();
    const kolkata = entries.find((entry) => entry.id === "Asia/Kolkata");
    expect(kolkata).toMatchObject({ label: "Kolkata, India", offset: "UTC+5:30" });
    expect(entries.some((entry) => entry.zone === "Asia/Calcutta")).toBe(false);
    expect(entries.find((entry) => entry.id === "Europe/Kyiv")?.label).toBe("Kyiv, Ukraine");
    expect(entries.find((entry) => entry.id === "America/Argentina/Buenos_Aires")?.label).toBe(
      "Buenos Aires, Argentina",
    );
    expect(entries.find((entry) => entry.id === "UTC")?.offset).toBe("UTC+0");
  });

  it("lists cities without a zone of their own, such as Kolhapur, under their zone", () => {
    const kolhapur = listTimeZones().find((entry) => entry.label.startsWith("Kolhapur"));
    expect(kolhapur).toMatchObject({
      zone: "Asia/Kolkata",
      label: "Kolhapur, India",
      offset: "UTC+5:30",
    });
  });

  it("works out each offset with Temporal for the given date, daylight saving included", () => {
    const july = Temporal.Instant.from("2026-07-15T12:00:00Z");
    const december = Temporal.Instant.from("2026-12-05T12:00:00Z");
    const offset = (now: Temporal.Instant, id: string) =>
      listTimeZones(now).find((entry) => entry.id === id)?.offset;
    expect(offset(july, "America/New_York")).toBe("UTC-4");
    expect(offset(december, "America/New_York")).toBe("UTC-5");
    expect(offset(july, "Europe/London")).toBe("UTC+1");
    expect(offset(december, "Europe/London")).toBe("UTC+0");
    expect(offset(july, "Australia/Sydney")).toBe("UTC+10");
    expect(offset(december, "Australia/Sydney")).toBe("UTC+11");
    expect(offset(july, "Asia/Kolkata")).toBe("UTC+5:30");
  });

  it("matches the start of a city or country word, or part of the offset", () => {
    const [kolkata] = listTimeZones().filter((entry) => entry.id === "Asia/Kolkata");
    if (!kolkata) throw new Error("Kolkata is missing");
    expect(matchesTimeZone(kolkata, "kol")).toBe(true);
    expect(matchesTimeZone(kolkata, "KOLKATA india")).toBe(true);
    expect(matchesTimeZone(kolkata, "ind")).toBe(true);
    expect(matchesTimeZone(kolkata, "+5:30")).toBe(true);
    expect(matchesTimeZone(kolkata, "utc+5")).toBe(true);
    expect(matchesTimeZone(kolkata, "asia")).toBe(true);
    expect(matchesTimeZone(kolkata, "olk")).toBe(false);
    expect(matchesTimeZone(kolkata, "japan")).toBe(false);
  });
});

it("renders the Base UI select when Radix is picked", () => {
  render(
    <PrimitivesProvider value="radix">
      <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" />
    </PrimitivesProvider>,
  );
  expect(screen.getByRole("combobox", { name: "Time zone" })).toHaveTextContent("Asia/Kolkata");
});

// TimeZoneSelect is Base UI only, so the suite runs once.
describe.each(eachPrimitive(implementations))("US-CMP-33 TimeZoneSelect (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  async function openAndType(text: string) {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("combobox", { name: "Time zone" }));
    const input = await screen.findByRole("combobox", { name: "Search time zones" });
    if (text) await user.type(input, text);
    return { user, input, list: await screen.findByRole("listbox") };
  }

  it('shows "Asia/Kolkata" and "UTC+5:30" when closed', () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" />);
    const trigger = screen.getByRole("combobox", { name: "Time zone" });
    expect(trigger).toHaveTextContent("Asia/Kolkata");
    expect(trigger).toHaveTextContent("UTC+5:30");
  });

  it('typing "kol" lists Kolkata and Kolhapur, India at UTC+5:30', async () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" />);
    const { list } = await openAndType("kol");
    await waitFor(() => expect(labels(list)).toHaveLength(2));
    const [kolkata, kolhapur] = labels(list);
    expect(kolkata).toMatch(/^Kolkata, IndiaUTC\+5:30/);
    expect(kolhapur).toBe("Kolhapur, IndiaUTC+5:30");
    expect(within(list).getAllByRole("option")[0]).toHaveAccessibleName(
      /^Kolkata, India\s*UTC\+5:30/,
    );
  });

  it('lists the device zone first, with "Detected from this device"', async () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" />);
    const { list } = await openAndType("");
    const [first, second, ...rest] = within(list).getAllByRole("option");
    expect(first).toHaveTextContent("Kolkata, India");
    expect(first).toHaveTextContent("UTC+5:30");
    expect(first).toHaveTextContent("Detected from this device");
    expect(second).not.toHaveTextContent("Detected from this device");
    // The rest run from the furthest behind UTC to the furthest ahead.
    const minutes = [second, ...rest].map((option) => {
      const [, sign, hours, mins] =
        /UTC([+-])(\d+)(?::(\d+))?/.exec(option?.textContent ?? "") ?? [];
      return (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(mins ?? 0));
    });
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
    expect(second).toHaveTextContent("UTC-11");
  });

  it("works out offsets for the current date", async () => {
    vi.setSystemTime(new Date("2026-07-15T12:00:00Z"));
    const { unmount } = renderIn(<TimeZoneSelect aria-label="Time zone" />);
    let { list } = await openAndType("new york");
    expect(labels(list)).toEqual(["New York, United StatesUTC-4"]);
    unmount();
    vi.setSystemTime(new Date("2026-12-05T12:00:00Z"));
    renderIn(<TimeZoneSelect aria-label="Time zone" />);
    ({ list } = await openAndType("new york"));
    expect(labels(list)).toEqual(["New York, United StatesUTC-5"]);
  });

  it("finds zones by country and by offset", async () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" />);
    const { user, input, list } = await openAndType("japan");
    expect(labels(list)).toEqual(["Osaka, JapanUTC+9", "Tokyo, JapanUTC+9"]);
    await user.clear(input);
    await user.type(input, "+5:45");
    expect(labels(list)).toEqual(["Kathmandu, NepalUTC+5:45"]);
    await user.clear(input);
    await user.type(input, "Narnia");
    expect(await screen.findByText("No time zones match your search")).toBeVisible();
  });

  it("picks the zone; another city in a zone picks that zone", async () => {
    const onValueChange = vi.fn();
    renderIn(<TimeZoneSelect aria-label="Time zone" onValueChange={onValueChange} />);
    let { user } = await openAndType("tokyo");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("Asia/Tokyo");
    const trigger = screen.getByRole("combobox", { name: "Time zone" });
    await waitFor(() => expect(trigger).toHaveTextContent("Asia/Tokyo"));
    expect(trigger).toHaveTextContent("UTC+9");
    ({ user } = await openAndType("kolhapur"));
    await user.click(screen.getByRole("option", { name: /Kolhapur/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("Asia/Kolkata");
    await waitFor(() => expect(trigger).toHaveTextContent("Asia/Kolkata"));
  });

  it("marks the chosen zone in the list", async () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" value="Europe/London" />);
    const { list } = await openAndType("london");
    expect(within(list).getByRole("option", { name: /London/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("shows the current time in each zone with showCurrentTime", async () => {
    renderIn(<TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Tokyo" showCurrentTime />);
    // 06:30 UTC is 15:30 in Tokyo.
    expect(screen.getByRole("combobox", { name: "Time zone" })).toHaveTextContent(/3:30/);
    const { list } = await openAndType("tokyo");
    expect(labels(list)[0]).toMatch(/3:30/);
  });

  it("submits the zone with a form", () => {
    const { container } = renderIn(
      <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" name="zone" />,
    );
    expect(container.querySelector("input[name=zone]")).toHaveValue("Asia/Kolkata");
  });

  it("has no axe violations, closed and open", async () => {
    const { container } = renderIn(
      <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" />,
    );
    expect((await axe(container)).violations).toEqual([]);
    await openAndType("kol");
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
