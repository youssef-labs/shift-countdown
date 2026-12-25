/**
 * Hand-worked test cases for the shift calculator.
 *
 * Each row in `cases` is one scenario worked out on paper from the Agenda for
 * Change rules, independently of the code. The runner below feeds the inputs
 * to the real calculation code and compares every figure listed under
 * `expected`. All dates are made up; nothing here describes a real person.
 *
 * The rules the hand-worked answers assume:
 *  - Days: the start date is counted, the end date is not.
 *  - Shifts per week: days x shifts per week / 7, rounded to the nearest whole
 *    shift. For a rota, count the "on" days.
 *  - Leave is in hours. Annual leave hours = full-time days (27, 29 from
 *    5 years' service, 33 from 10) x 7.5 x (weekly contracted hours / 37.5)
 *    x share of the leave year. Bank holiday hours = 8 x 7.5 x the same factor
 *    x the same share. Weekly contracted hours = shifts per week x hours per
 *    shift (for a rota, average shifts per week x hours per shift).
 *    Shifts of leave = leave hours / hours per shift.
 *  - The leave year runs 1 April to 31 March. A range is split at 1 April, the
 *    service rate is taken at the start of each piece, and rounding happens
 *    once at the end, with a half rounding up.
 *  - Shifts after leave = shifts before leave - annual leave - bank holidays.
 *    Hours = shifts after leave x hours per shift.
 *
 * Run with:  npm test      (Node 22.18+ runs TypeScript directly, no extra installs)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateShifts,
  getRetirementDate,
  getStatePensionAge,
  type ShiftPattern,
} from "../lib/calculate-shifts.ts";

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

type Expected = {
  /** Date the count runs up to, "YYYY-MM-DD" */
  retirementDate?: string;
  /** Calendar days from `today` up to the retirement date */
  totalDays?: number;
  /** Whole weeks in that span */
  totalWeeks?: number;
  /** Shifts on the pattern before any leave is taken off */
  grossShifts?: number;
  /** Annual leave, counted in shifts of this person's own length */
  annualLeaveDays?: number;
  /** Bank holidays, counted in shifts of this person's own length */
  bankHolidays?: number;
  /** grossShifts minus annual leave minus bank holidays */
  netShifts?: number;
  /** netShifts x hoursPerShift */
  hours?: number;
};

type Case = {
  name: string;
  /** The day the count starts from, "YYYY-MM-DD" */
  today: string;
  /** Where the count ends: give EITHER retireOn, OR dob + retireAge */
  retireOn?: string;
  dob?: string;
  /** A whole number of years, or "state" for state pension age */
  retireAge?: number | "state";
  /** Fixed days per week, or a rotating rota */
  pattern:
    | { shiftsPerWeek: number }
    | { daysOn: number; daysOff: number; cycleStart: string };
  /** First day of NHS service. Leave it out to use the minimum entitlement. */
  nhsStart?: string;
  /** Defaults to 7.5 */
  hoursPerShift?: number;
  /** Only the figures listed here are checked */
  expected: Expected;
};

const cases: Case[] = [
  {
    name: "Case 0: two weeks at five shifts a week",
    today: "2026-06-01",
    retireOn: "2026-06-15",
    pattern: { shiftsPerWeek: 5 },
    expected: {
      totalDays: 14,
      totalWeeks: 2,
      grossShifts: 10,
      annualLeaveDays: 1,
      bankHolidays: 0,
      netShifts: 9,
      hours: 67.5,
    },
  },
  {
    name: "Case 1: crosses 1 April and moves from the 27-day to the 29-day rate there",
    today: "2026-01-01",
    retireOn: "2026-07-01",
    pattern: { shiftsPerWeek: 5 },
    nhsStart: "2021-03-28",
    expected: {
      totalDays: 181,
      totalWeeks: 25,
      grossShifts: 129,
      annualLeaveDays: 14,
      bankHolidays: 4,
      netShifts: 111,
      hours: 832.5,
    },
  },
  {
    name: "Case 2: one whole leave year at five shifts a week",
    today: "2026-04-01",
    retireOn: "2027-04-01",
    pattern: { shiftsPerWeek: 5 },
    expected: {
      totalDays: 365,
      totalWeeks: 52,
      grossShifts: 261,
      annualLeaveDays: 27,
      bankHolidays: 8,
      netShifts: 226,
      hours: 1695,
    },
  },
  {
    name: "Case 3: rota of 4 on 4 off, 7.5-hour shifts",
    today: "2026-06-01",
    retireOn: "2026-06-29",
    pattern: { daysOn: 4, daysOff: 4, cycleStart: "2026-06-01" },
    hoursPerShift: 7.5,
    expected: {
      totalDays: 28,
      totalWeeks: 4,
      grossShifts: 16,
      annualLeaveDays: 1,
      bankHolidays: 0,
      netShifts: 15,
      hours: 112.5,
    },
  },
  {
    name: "Case 4: leap year, leave year of 366 days",
    today: "2028-02-01",
    retireOn: "2028-03-01",
    pattern: { shiftsPerWeek: 5 },
    expected: {
      totalDays: 29,
      totalWeeks: 4,
      grossShifts: 21,
      annualLeaveDays: 2,
      bankHolidays: 1,
      netShifts: 18,
      hours: 135,
    },
  },
  {
    name: "Case 5: over 5 years of service, 29-day rate for a whole year",
    today: "2026-04-01",
    retireOn: "2027-04-01",
    pattern: { shiftsPerWeek: 5 },
    nhsStart: "2020-05-01",
    expected: {
      totalDays: 365,
      totalWeeks: 52,
      grossShifts: 261,
      annualLeaveDays: 29,
      bankHolidays: 8,
      netShifts: 224,
      hours: 1680,
    },
  },
  {
    name: "Case 6: part time on 11.5-hour shifts, leave in hours",
    today: "2026-06-01",
    retireOn: "2026-06-29",
    pattern: { shiftsPerWeek: 3 },
    hoursPerShift: 11.5,
    expected: {
      totalDays: 28,
      totalWeeks: 4,
      grossShifts: 12,
      annualLeaveDays: 1,
      bankHolidays: 0,
      netShifts: 11,
      hours: 126.5,
    },
  },
  {
    name: "Case 7: retirement date worked out from date of birth",
    today: "2026-06-01",
    dob: "2003-05-21",
    retireAge: 60,
    pattern: { shiftsPerWeek: 5 },
    expected: { retirementDate: "2063-05-21" },
  },
];

// Extra checks added alongside code changes. These are NOT part of the
// hand-worked eight above; the working is shown so it can be checked on paper.
const extraCases: Case[] = [
  // One whole leave year at five 12-hour shifts a week = 60 hours, over full time.
  //   Leave is capped at the full-time entitlement, so the factor is 1, not 60/37.5.
  //   annual leave 27 x 7.5 = 202.5 hours / 12 = 16.875 -> 17 shifts
  //   bank holidays 8 x 7.5 = 60 hours / 12 = 5 shifts
  //   shifts 365 x 5 / 7 = 260.71 -> 261,  261 - 17 - 5 = 239,  239 x 12 = 2868 hours
  {
    name: "Extra: over 37.5 hours a week earns no more than full-time leave",
    today: "2026-04-01",
    retireOn: "2027-04-01",
    pattern: { shiftsPerWeek: 5 },
    hoursPerShift: 12,
    expected: {
      grossShifts: 261,
      annualLeaveDays: 17,
      bankHolidays: 5,
      netShifts: 239,
      hours: 2868,
    },
  },
];

// ---------------------------------------------------------------------------
// The runner (no need to edit below this line when adding cases)
// ---------------------------------------------------------------------------

/** "2026-06-01" -> local midnight on that day, the same way the app reads dates. */
function parseDate(text: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  assert.ok(match, `"${text}" is not a date in YYYY-MM-DD form`);
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  assert.equal(date.getDate(), Number(d), `"${text}" is not a real calendar date`);
  return date;
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function retirementDateFor(c: Case): Date {
  if (c.retireOn) {
    assert.ok(!c.dob && c.retireAge === undefined, "give retireOn OR dob + retireAge, not both");
    return parseDate(c.retireOn);
  }
  assert.ok(c.dob && c.retireAge !== undefined, "give retireOn, or dob + retireAge");
  const dob = parseDate(c.dob);
  if (c.retireAge === "state") {
    const age = getStatePensionAge(dob);
    return getRetirementDate(dob, age.years, age.months);
  }
  return getRetirementDate(dob, c.retireAge);
}

function patternFor(c: Case): ShiftPattern {
  if ("shiftsPerWeek" in c.pattern) {
    return { type: "fixed", shiftsPerWeek: c.pattern.shiftsPerWeek };
  }
  return {
    type: "rota",
    daysOn: c.pattern.daysOn,
    daysOff: c.pattern.daysOff,
    cycleStartDate: parseDate(c.pattern.cycleStart),
  };
}

test("the table has at least one case", () => {
  assert.ok(cases.length > 0, "add a row to `cases`");
});

for (const c of [...cases, ...extraCases]) {
  test(c.name, () => {
    assert.ok(Object.keys(c.expected).length > 0, "this case checks nothing: fill in `expected`");

    const retirementDate = retirementDateFor(c);
    const result = calculateShifts(
      retirementDate,
      patternFor(c),
      c.nhsStart ? parseDate(c.nhsStart) : undefined,
      c.hoursPerShift ?? 7.5,
      parseDate(c.today)
    );
    assert.ok(result, "the calculator returned nothing: the retirement date is not after `today`");

    const calculated: Required<Expected> = {
      retirementDate: formatDate(retirementDate),
      totalDays: result.totalDays,
      totalWeeks: result.totalWeeks,
      grossShifts: result.grossShifts,
      annualLeaveDays: result.totalAnnualLeaveDays,
      bankHolidays: result.totalBankHolidays,
      netShifts: result.netShifts,
      hours: result.estimatedHours,
    };

    // Compare only the figures this row lists, all at once, so one run shows
    // every figure that is off rather than stopping at the first.
    const checked = Object.fromEntries(
      Object.keys(c.expected).map((key) => [key, calculated[key as keyof Expected]])
    );
    assert.deepEqual(checked, c.expected, "calculator (actual) vs hand-worked (expected)");
  });
}
