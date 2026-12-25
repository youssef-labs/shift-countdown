/**
 * Hand-worked test cases for the shift calculator.
 *
 * Each row in `cases` is one scenario worked out on paper. The runner below
 * feeds the inputs to the real calculation code and compares every figure
 * listed under `expected`. Nothing here is specific to one person: use
 * made-up dates that exercise the same rules.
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
  annualLeaveDays?: number;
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
  // EXAMPLE ROW: proves the wiring works. Replace with the real cases.
  // Two weeks, Monday 1 June to Monday 15 June 2026, five shifts a week.
  //   14 days = 2 full weeks -> 2 x 5 = 10 shifts
  //   leave year 1 Apr 2026 to 1 Apr 2027 is 365 days
  //   annual leave 27 x 14/365 = 1.04 -> 1,  bank holidays 8 x 14/365 = 0.31 -> 0
  //   net 10 - 1 - 0 = 9 shifts,  9 x 7.5 = 67.5 hours
  {
    name: "EXAMPLE: two weeks at five shifts a week",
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

for (const c of cases) {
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
