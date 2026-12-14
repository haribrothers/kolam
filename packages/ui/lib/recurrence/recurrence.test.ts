// @vitest-environment node
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
  type DateLike,
  describeRRule,
  formatShortDate,
  nextOccurrences,
  occurrences,
  parseRRule,
  RRuleError,
  sameRule,
  writeRRule,
} from "./recurrence";

const at = (text: string) => Temporal.PlainDateTime.from(text);
const day = (text: string) => Temporal.PlainDate.from(text);
const ny = (text: string) => Temporal.PlainDateTime.from(text).toZonedDateTime("America/New_York");

/** The occurrences of a rule as ISO strings (dates, or date-times without seconds). */
function list(rrule: string, start: DateLike, limit = 500): string[] {
  return nextOccurrences(parseRRule(rrule), start, limit).map((value) => {
    if (value instanceof Temporal.PlainDate) return value.toString();
    const plain = value instanceof Temporal.ZonedDateTime ? value.toPlainDateTime() : value;
    return plain.toString({ smallestUnit: "minute" });
  });
}

const dates = (rrule: string, start: DateLike, limit?: number) =>
  list(rrule, start, limit).map((value) => value.slice(0, 10));

describe("US-CMP-34 parseRRule and writeRRule", () => {
  it("reads every part of a rule", () => {
    expect(
      parseRRule(
        "RRULE:FREQ=MONTHLY;INTERVAL=2;BYMONTH=1,7;BYMONTHDAY=-1;BYDAY=1MO,-1FR,SU;BYSETPOS=-1;WKST=SU;COUNT=4",
      ),
    ).toEqual({
      freq: "MONTHLY",
      interval: 2,
      byMonth: [1, 7],
      byMonthDay: [-1],
      byDay: [{ day: "MO", n: 1 }, { day: "FR", n: -1 }, { day: "SU" }],
      bySetPos: [-1],
      wkst: "SU",
      count: 4,
    });
  });

  it("reads UNTIL as a date, a floating time or a UTC time", () => {
    expect(parseRRule("FREQ=DAILY;UNTIL=20261231").until).toEqual(day("2026-12-31"));
    expect(parseRRule("FREQ=DAILY;UNTIL=20261231T093000").until).toEqual(at("2026-12-31T09:30:00"));
    const utc = parseRRule("FREQ=DAILY;UNTIL=20261231T093000Z").until as Temporal.ZonedDateTime;
    expect(utc.timeZoneId).toBe("UTC");
    expect(utc.toPlainDateTime().toString()).toBe("2026-12-31T09:30:00");
  });

  it("writes the parts in a fixed order and leaves out INTERVAL=1", () => {
    expect(
      writeRRule({
        freq: "WEEKLY",
        interval: 1,
        count: 10,
        byDay: ["MO", "TU", "WE", "TH", "FR"].map((d) => ({ day: d as "MO" })),
      }),
    ).toBe("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
    expect(
      writeRRule({ freq: "DAILY", until: day("2026-12-31").toZonedDateTime("Asia/Kolkata") }),
    ).toBe("FREQ=DAILY;UNTIL=20261230T183000Z");
  });

  it("gives back the same text for a rule it wrote", () => {
    for (const text of [
      "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10",
      "FREQ=MONTHLY;BYDAY=-1MO",
      "FREQ=MONTHLY;BYMONTHDAY=30",
      "FREQ=YEARLY;INTERVAL=4;BYMONTH=11;BYMONTHDAY=2,3,4,5,6,7,8;BYDAY=TU",
      "FREQ=DAILY;UNTIL=20261231",
      "FREQ=MINUTELY;INTERVAL=20;BYHOUR=9,10,11,12,13,14,15,16",
      "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU;WKST=SU;UNTIL=19971224T000000Z",
    ]) {
      expect(writeRRule(parseRRule(text))).toBe(text);
    }
  });

  it("accepts lower case names and values", () => {
    expect(writeRRule(parseRRule("freq=weekly;byday=mo,fr"))).toBe("FREQ=WEEKLY;BYDAY=MO,FR");
  });

  it.each([
    ["", /empty/],
    ["BYDAY=MO", /FREQ is missing/],
    ["FREQ=FORTNIGHTLY", /isn't a frequency/],
    ["FREQ=DAILY;COUNT=3;UNTIL=20261231", /both COUNT and UNTIL/],
    ["FREQ=DAILY;COUNT=0", /out of range/],
    ["FREQ=DAILY;INTERVAL=two", /whole number/],
    ["FREQ=MONTHLY;BYMONTHDAY=32", /out of range/],
    ["FREQ=MONTHLY;BYMONTHDAY=0", /out of range/],
    ["FREQ=YEARLY;BYMONTH=-1", /out of range/],
    ["FREQ=DAILY;BYHOUR=24", /out of range/],
    ["FREQ=WEEKLY;BYDAY=XX", /isn't a day/],
    ["FREQ=WEEKLY;BYDAY=54MO", /out of range/],
    ["FREQ=DAILY;UNTIL=2026-12-31", /isn't a date/],
    ["FREQ=DAILY;UNTIL=20260231", /isn't a real date/],
    ["FREQ=DAILY;FREQ=WEEKLY", /more than once/],
    ["FREQ=DAILY;COLOR=RED", /isn't a part/],
    ["FREQ=DAILY;BYSETPOS=1", /BYSETPOS needs another BY part/],
    ["FREQ=DAILY;COUNT", /NAME=VALUE/],
  ])("refuses %j", (text, message) => {
    expect(() => parseRRule(text)).toThrow(RRuleError);
    expect(() => parseRRule(text)).toThrow(message);
  });

  it("tells rules that mean the same apart from those that don't", () => {
    expect(sameRule(parseRRule("FREQ=DAILY;INTERVAL=1"), parseRRule("FREQ=DAILY"))).toBe(true);
    expect(sameRule(parseRRule("FREQ=DAILY;WKST=MO"), parseRRule("FREQ=DAILY"))).toBe(true);
    expect(sameRule(parseRRule("FREQ=DAILY;COUNT=2"), parseRRule("FREQ=DAILY"))).toBe(false);
  });
});

// The examples of RFC 5545 section 3.8.5.3, starting at 9:00 in New York.
describe("US-CMP-34 occurrences follow the RFC 5545 examples", () => {
  const start = ny("1997-09-02T09:00");

  it("daily for 10 occurrences", () => {
    expect(dates("FREQ=DAILY;COUNT=10", start)).toEqual(
      Array.from({ length: 10 }, (_, i) => `1997-09-${String(2 + i).padStart(2, "0")}`),
    );
  });

  it("daily until 24 December 1997, a UTC UNTIL against New York times", () => {
    const result = list("FREQ=DAILY;UNTIL=19971224T000000Z", start);
    expect(result).toHaveLength(113);
    expect(result.at(-1)).toBe("1997-12-23T09:00");
  });

  it("every other day, and every 10 days for 5 occurrences", () => {
    expect(dates("FREQ=DAILY;INTERVAL=2", start, 4)).toEqual([
      "1997-09-02",
      "1997-09-04",
      "1997-09-06",
      "1997-09-08",
    ]);
    expect(dates("FREQ=DAILY;INTERVAL=10;COUNT=5", start)).toEqual([
      "1997-09-02",
      "1997-09-12",
      "1997-09-22",
      "1997-10-02",
      "1997-10-12",
    ]);
  });

  it("every day in January for 3 years, written two ways", () => {
    const from = ny("1998-01-01T09:00");
    const yearly = dates(
      "FREQ=YEARLY;UNTIL=20000131T140000Z;BYMONTH=1;BYDAY=SU,MO,TU,WE,TH,FR,SA",
      from,
    );
    const daily = dates("FREQ=DAILY;UNTIL=20000131T140000Z;BYMONTH=1", from);
    expect(yearly).toHaveLength(93);
    expect(daily).toEqual(yearly);
    expect(yearly.at(-1)).toBe("2000-01-31");
  });

  it("weekly for 10 occurrences, and until 24 December", () => {
    expect(dates("FREQ=WEEKLY;COUNT=10", start)).toEqual([
      "1997-09-02",
      "1997-09-09",
      "1997-09-16",
      "1997-09-23",
      "1997-09-30",
      "1997-10-07",
      "1997-10-14",
      "1997-10-21",
      "1997-10-28",
      "1997-11-04",
    ]);
    expect(dates("FREQ=WEEKLY;UNTIL=19971224T000000Z", start)).toHaveLength(17);
  });

  it("every other week on Monday, Wednesday and Friday until 24 December", () => {
    const result = dates(
      "FREQ=WEEKLY;INTERVAL=2;UNTIL=19971224T000000Z;WKST=SU;BYDAY=MO,WE,FR",
      ny("1997-09-01T09:00"),
    );
    expect(result.map((d) => d.slice(5))).toEqual([
      "09-01",
      "09-03",
      "09-05",
      "09-15",
      "09-17",
      "09-19",
      "09-29",
      "10-01",
      "10-03",
      "10-13",
      "10-15",
      "10-17",
      "10-27",
      "10-29",
      "10-31",
      "11-10",
      "11-12",
      "11-14",
      "11-24",
      "11-26",
      "11-28",
      "12-08",
      "12-10",
      "12-12",
      "12-22",
    ]);
  });

  it("weekly on Tuesday and Thursday for five weeks", () => {
    expect(dates("FREQ=WEEKLY;COUNT=10;WKST=SU;BYDAY=TU,TH", start).map((d) => d.slice(5))).toEqual(
      ["09-02", "09-04", "09-09", "09-11", "09-16", "09-18", "09-23", "09-25", "09-30", "10-02"],
    );
  });

  it("monthly on the first Friday for 10 occurrences", () => {
    expect(dates("FREQ=MONTHLY;COUNT=10;BYDAY=1FR", ny("1997-09-05T09:00"))).toEqual([
      "1997-09-05",
      "1997-10-03",
      "1997-11-07",
      "1997-12-05",
      "1998-01-02",
      "1998-02-06",
      "1998-03-06",
      "1998-04-03",
      "1998-05-01",
      "1998-06-05",
    ]);
  });

  it("every other month on the first and last Sunday", () => {
    expect(
      dates("FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=1SU,-1SU", ny("1997-09-07T09:00")),
    ).toEqual([
      "1997-09-07",
      "1997-09-28",
      "1997-11-02",
      "1997-11-30",
      "1998-01-04",
      "1998-01-25",
      "1998-03-01",
      "1998-03-29",
      "1998-05-03",
      "1998-05-31",
    ]);
  });

  it("monthly on the second-to-last Monday for 6 months", () => {
    expect(dates("FREQ=MONTHLY;COUNT=6;BYDAY=-2MO", ny("1997-09-22T09:00"))).toEqual([
      "1997-09-22",
      "1997-10-20",
      "1997-11-17",
      "1997-12-22",
      "1998-01-19",
      "1998-02-16",
    ]);
  });

  it("monthly on the third-to-last day", () => {
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=-3", ny("1997-09-28T09:00"), 6)).toEqual([
      "1997-09-28",
      "1997-10-29",
      "1997-11-28",
      "1997-12-29",
      "1998-01-29",
      "1998-02-26",
    ]);
  });

  it("monthly on the 2nd and 15th, and on the first and last day", () => {
    expect(dates("FREQ=MONTHLY;COUNT=10;BYMONTHDAY=2,15", start).map((d) => d.slice(5))).toEqual([
      "09-02",
      "09-15",
      "10-02",
      "10-15",
      "11-02",
      "11-15",
      "12-02",
      "12-15",
      "01-02",
      "01-15",
    ]);
    expect(
      dates("FREQ=MONTHLY;COUNT=10;BYMONTHDAY=1,-1", ny("1997-09-30T09:00")).map((d) => d.slice(5)),
    ).toEqual([
      "09-30",
      "10-01",
      "10-31",
      "11-01",
      "11-30",
      "12-01",
      "12-31",
      "01-01",
      "01-31",
      "02-01",
    ]);
  });

  it("every 18 months on the 10th to the 15th", () => {
    expect(
      dates(
        "FREQ=MONTHLY;INTERVAL=18;COUNT=10;BYMONTHDAY=10,11,12,13,14,15",
        ny("1997-09-10T09:00"),
      ),
    ).toEqual([
      "1997-09-10",
      "1997-09-11",
      "1997-09-12",
      "1997-09-13",
      "1997-09-14",
      "1997-09-15",
      "1999-03-10",
      "1999-03-11",
      "1999-03-12",
      "1999-03-13",
    ]);
  });

  it("every Tuesday, every other month", () => {
    expect(dates("FREQ=MONTHLY;INTERVAL=2;BYDAY=TU", start, 10)).toEqual([
      "1997-09-02",
      "1997-09-09",
      "1997-09-16",
      "1997-09-23",
      "1997-09-30",
      "1997-11-04",
      "1997-11-11",
      "1997-11-18",
      "1997-11-25",
      "1998-01-06",
    ]);
  });

  it("yearly in June and July, and every other year in January to March", () => {
    expect(dates("FREQ=YEARLY;COUNT=10;BYMONTH=6,7", ny("1997-06-10T09:00"))).toEqual(
      [1997, 1998, 1999, 2000, 2001].flatMap((y) => [`${y}-06-10`, `${y}-07-10`]),
    );
    expect(dates("FREQ=YEARLY;INTERVAL=2;COUNT=10;BYMONTH=1,2,3", ny("1997-03-10T09:00"))).toEqual([
      "1997-03-10",
      ...[1999, 2001, 2003].flatMap((y) => [`${y}-01-10`, `${y}-02-10`, `${y}-03-10`]),
    ]);
  });

  it("every third year on the 1st, 100th and 200th day", () => {
    expect(
      dates("FREQ=YEARLY;INTERVAL=3;COUNT=10;BYYEARDAY=1,100,200", ny("1997-01-01T09:00")),
    ).toEqual([
      "1997-01-01",
      "1997-04-10",
      "1997-07-19",
      "2000-01-01",
      "2000-04-09",
      "2000-07-18",
      "2003-01-01",
      "2003-04-10",
      "2003-07-19",
      "2006-01-01",
    ]);
  });

  it("every 20th Monday of the year, and the Monday of week 20", () => {
    expect(dates("FREQ=YEARLY;BYDAY=20MO", ny("1997-05-19T09:00"), 3)).toEqual([
      "1997-05-19",
      "1998-05-18",
      "1999-05-17",
    ]);
    expect(dates("FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO", ny("1997-05-12T09:00"), 3)).toEqual([
      "1997-05-12",
      "1998-05-11",
      "1999-05-17",
    ]);
  });

  it("puts week 1 in the year that holds four of its days, even when it starts in December", () => {
    expect(dates("FREQ=YEARLY;BYWEEKNO=1;BYDAY=MO", day("2024-01-01"), 3)).toEqual([
      "2024-01-01",
      "2024-12-30",
      "2025-12-29",
    ]);
    expect(dates("FREQ=YEARLY;BYWEEKNO=-1;BYDAY=SU", day("2026-01-01"), 2)).toEqual([
      // 2026 has 53 weeks; the last ends on Sunday 3 January 2027.
      "2027-01-03",
      "2028-01-02",
    ]);
  });

  it("every Thursday in March, and every Thursday in June to August", () => {
    expect(dates("FREQ=YEARLY;BYMONTH=3;BYDAY=TH", ny("1997-03-13T09:00"), 7)).toEqual([
      "1997-03-13",
      "1997-03-20",
      "1997-03-27",
      "1998-03-05",
      "1998-03-12",
      "1998-03-19",
      "1998-03-26",
    ]);
    expect(dates("FREQ=YEARLY;BYDAY=TH;BYMONTH=6,7,8", ny("1997-06-05T09:00"), 14).at(-1)).toBe(
      "1998-06-04",
    );
  });

  it("every Friday the 13th, and the first Saturday after the first Sunday", () => {
    expect(dates("FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13", start, 5)).toEqual([
      "1998-02-13",
      "1998-03-13",
      "1998-11-13",
      "1999-08-13",
      "2000-10-13",
    ]);
    expect(
      dates("FREQ=MONTHLY;BYDAY=SA;BYMONTHDAY=7,8,9,10,11,12,13", ny("1997-09-13T09:00"), 6),
    ).toEqual(["1997-09-13", "1997-10-11", "1997-11-08", "1997-12-13", "1998-01-10", "1998-02-07"]);
  });

  it("every 4 years, the first Tuesday after a Monday in November", () => {
    expect(
      dates(
        "FREQ=YEARLY;INTERVAL=4;BYMONTH=11;BYDAY=TU;BYMONTHDAY=2,3,4,5,6,7,8",
        ny("1996-11-05T09:00"),
        3,
      ),
    ).toEqual(["1996-11-05", "2000-11-07", "2004-11-02"]);
  });

  it("BYSETPOS: the third Tuesday, Wednesday or Thursday, and the second-to-last weekday", () => {
    expect(dates("FREQ=MONTHLY;COUNT=3;BYDAY=TU,WE,TH;BYSETPOS=3", ny("1997-09-04T09:00"))).toEqual(
      ["1997-09-04", "1997-10-07", "1997-11-06"],
    );
    expect(
      dates("FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-2", ny("1997-09-29T09:00"), 7),
    ).toEqual([
      "1997-09-29",
      "1997-10-30",
      "1997-11-27",
      "1997-12-30",
      "1998-01-29",
      "1998-02-26",
      "1998-03-30",
    ]);
  });

  it("every 3 hours until 5 pm, every 15 minutes, and every hour and a half", () => {
    const morning = at("1997-09-02T09:00");
    expect(list("FREQ=HOURLY;INTERVAL=3;UNTIL=19970902T170000", morning)).toEqual([
      "1997-09-02T09:00",
      "1997-09-02T12:00",
      "1997-09-02T15:00",
    ]);
    expect(list("FREQ=MINUTELY;INTERVAL=15;COUNT=6", morning).map((v) => v.slice(11))).toEqual([
      "09:00",
      "09:15",
      "09:30",
      "09:45",
      "10:00",
      "10:15",
    ]);
    expect(list("FREQ=MINUTELY;INTERVAL=90;COUNT=4", morning).map((v) => v.slice(11))).toEqual([
      "09:00",
      "10:30",
      "12:00",
      "13:30",
    ]);
  });

  it("every 20 minutes from 9:00 to 16:40, written two ways", () => {
    const morning = at("1997-09-02T09:00");
    const daily = list("FREQ=DAILY;BYHOUR=9,10,11,12,13,14,15,16;BYMINUTE=0,20,40", morning, 48);
    const minutely = list("FREQ=MINUTELY;INTERVAL=20;BYHOUR=9,10,11,12,13,14,15,16", morning, 48);
    expect(daily).toEqual(minutely);
    expect(daily.slice(0, 3).map((v) => v.slice(11))).toEqual(["09:00", "09:20", "09:40"]);
    expect(daily[23]).toBe("1997-09-02T16:40");
    expect(daily[24]).toBe("1997-09-03T09:00");
  });

  it("changes with the week start: WKST=MO and WKST=SU give different dates", () => {
    const from = ny("1997-08-05T09:00");
    expect(dates("FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO", from)).toEqual([
      "1997-08-05",
      "1997-08-10",
      "1997-08-19",
      "1997-08-24",
    ]);
    expect(dates("FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU", from)).toEqual([
      "1997-08-05",
      "1997-08-17",
      "1997-08-19",
      "1997-08-31",
    ]);
  });

  it("skips a day the month doesn't have instead of moving it", () => {
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=15,30;COUNT=5", at("2007-01-15T09:00"))).toEqual([
      "2007-01-15",
      "2007-01-30",
      "2007-02-15",
      "2007-03-15",
      "2007-03-30",
    ]);
  });

  it("keeps the wall-clock time across a clock change", () => {
    const result = list("FREQ=WEEKLY;COUNT=3", ny("2026-10-25T09:00"));
    expect(result).toEqual(["2026-10-25T09:00", "2026-11-01T09:00", "2026-11-08T09:00"]);
    const zoned = nextOccurrences(parseRRule("FREQ=WEEKLY;COUNT=3"), ny("2026-10-25T09:00"), 3);
    expect(zoned.map((z) => z.offset)).toEqual(["-04:00", "-05:00", "-05:00"]);
  });
});

describe("US-CMP-34 occurrences: edge cases", () => {
  it("BYMONTHDAY=30 skips February, as RFC 5545 does", () => {
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=30", day("2026-11-30"), 5)).toEqual([
      "2026-11-30",
      "2026-12-30",
      "2027-01-30",
      "2027-03-30",
      "2027-04-30",
    ]);
  });

  it("BYMONTHDAY=31 lands only in months with 31 days", () => {
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=31", day("2026-01-31"), 4)).toEqual([
      "2026-01-31",
      "2026-03-31",
      "2026-05-31",
      "2026-07-31",
    ]);
  });

  it("BYSETPOS=-1 with the weekdays is the last weekday of the month", () => {
    expect(dates("FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", day("2026-01-01"), 6)).toEqual([
      "2026-01-30",
      "2026-02-27",
      "2026-03-31",
      "2026-04-30",
      "2026-05-29",
      "2026-06-30",
    ]);
  });

  it("BYDAY=-1MO is the last Monday of each month", () => {
    expect(dates("FREQ=MONTHLY;BYDAY=-1MO", day("2026-11-30"), 4)).toEqual([
      "2026-11-30",
      "2026-12-28",
      "2027-01-25",
      "2027-02-22",
    ]);
  });

  it("COUNT counts occurrences, not periods", () => {
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=30;COUNT=4", day("2027-01-30"))).toEqual([
      "2027-01-30",
      "2027-03-30",
      "2027-04-30",
      "2027-05-30",
    ]);
  });

  it("UNTIL is inclusive and stops where COUNT would go on", () => {
    expect(dates("FREQ=DAILY;UNTIL=20261203", day("2026-11-30"))).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
    expect(dates("FREQ=DAILY;COUNT=4", day("2026-11-30"))).toEqual(
      dates("FREQ=DAILY;UNTIL=20261203", day("2026-11-30")),
    );
    expect(dates("FREQ=DAILY;UNTIL=20261203T080000", at("2026-11-30T09:00"))).toHaveLength(3);
  });

  it("an UNTIL before the start gives nothing", () => {
    expect(dates("FREQ=DAILY;UNTIL=20261129", day("2026-11-30"))).toEqual([]);
  });

  it("29 February comes every four years", () => {
    expect(dates("FREQ=YEARLY", day("2024-02-29"), 3)).toEqual([
      "2024-02-29",
      "2028-02-29",
      "2032-02-29",
    ]);
  });

  it("a rule that never matches ends instead of looping", () => {
    expect(dates("FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30", day("2026-01-01"))).toEqual([]);
    expect(dates("FREQ=MONTHLY;BYMONTH=4;BYMONTHDAY=31", day("2026-01-01"))).toEqual([]);
    // It searches to the end of the window before it gives up, which takes seconds on a CI machine.
  }, 20_000);

  it("a start that doesn't match the rule isn't an occurrence", () => {
    expect(dates("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", day("2026-11-29"), 2)).toEqual([
      "2026-11-30",
      "2026-12-01",
    ]);
  });

  it("returns dates for a date start and refuses a sub-daily rule without a time", () => {
    const [first] = nextOccurrences(parseRRule("FREQ=DAILY"), day("2026-11-30"), 1);
    expect(first).toBeInstanceOf(Temporal.PlainDate);
    expect(() => nextOccurrences(parseRRule("FREQ=HOURLY"), day("2026-11-30"), 1)).toThrow(
      /needs a start with a time/,
    );
  });

  it("limits occurrences to a range with after and before", () => {
    const rule = parseRRule("FREQ=DAILY;COUNT=10");
    const inRange = [
      ...occurrences(rule, day("2026-11-30"), {
        after: day("2026-12-03"),
        before: day("2026-12-06"),
      }),
    ];
    expect(inRange.map(String)).toEqual(["2026-12-03", "2026-12-04", "2026-12-05"]);
    // COUNT still counts the occurrences before the range.
    expect(
      [...occurrences(rule, day("2026-11-30"), { after: day("2026-12-08") })].map(String),
    ).toEqual(["2026-12-08", "2026-12-09"]);
    expect(nextOccurrences(rule, day("2026-11-30"), 0)).toEqual([]);
  });
});

describe("US-CMP-34 describeRRule", () => {
  const start = day("2026-11-30");
  it.each([
    ["FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10", "Every weekday, 10 times."],
    ["FREQ=MONTHLY;BYDAY=-1MO", "Last Monday of every month, no end date."],
    ["FREQ=MONTHLY;BYDAY=1MO", "First Monday of every month, no end date."],
    ["FREQ=MONTHLY;INTERVAL=2;BYDAY=-2FR", "Second-to-last Friday of every 2 months, no end date."],
    [
      "FREQ=MONTHLY;BYMONTHDAY=30",
      "Day 30 of every month, skipping months without a 30th, no end date.",
    ],
    [
      "FREQ=MONTHLY;BYMONTHDAY=31;COUNT=3",
      "Day 31 of every month, skipping months without a 31st, 3 times.",
    ],
    ["FREQ=MONTHLY;BYMONTHDAY=1,15", "Days 1 and 15 of every month, no end date."],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "Last day of every month, no end date."],
    ["FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", "Last weekday of every month, no end date."],
    ["FREQ=MONTHLY", "Day 30 of every month, skipping months without a 30th, no end date."],
    ["FREQ=WEEKLY", "Every Monday, no end date."],
    ["FREQ=WEEKLY;INTERVAL=2;BYDAY=TH", "Every 2 weeks on Thursday, no end date."],
    ["FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TU,WE,TH,FR", "Every 2 weeks on weekdays, no end date."],
    ["FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=1", "Every Monday, Wednesday and Friday, once."],
    ["FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH,FR,SA", "Every day, no end date."],
    ["FREQ=DAILY", "Every day, no end date."],
    ["FREQ=DAILY;INTERVAL=3;UNTIL=20261231", "Every 3 days, until 31 Dec 2026."],
    ["FREQ=YEARLY", "Every year on 30 Nov, no end date."],
    ["FREQ=YEARLY;BYMONTH=5;BYDAY=-1MO", "Last Monday of May, every year, no end date."],
    ["FREQ=HOURLY;INTERVAL=2", "Every 2 hours, no end date."],
    ["FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO", "Every year on a custom pattern, no end date."],
  ])("%s reads %j", (rrule, sentence) => {
    expect(describeRRule(parseRRule(rrule), { start })).toBe(sentence);
  });

  it("formats the next dates the short way", () => {
    expect(formatShortDate(start)).toBe("Mon 30 Nov");
  });
});
