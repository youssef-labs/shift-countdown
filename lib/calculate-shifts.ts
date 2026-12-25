export type ShiftPattern =
  | { type: "fixed"; shiftsPerWeek: number }
  | { type: "rota"; daysOn: number; daysOff: number; cycleStartDate: Date };

export interface ShiftResult {
  grossShifts: number;
  /** Annual leave to take off, in shifts of this person's own length */
  totalAnnualLeaveDays: number;
  /** Bank holidays to take off, in shifts of this person's own length */
  totalBankHolidays: number;
  netShifts: number;
  totalDays: number;
  totalWeeks: number;
  estimatedHours: number;
}

export interface PensionAge {
  years: number;
  months: number;
}

export interface LeaveEntitlement {
  annualLeaveDays: number;
  bankHolidays: number;
}

const BANK_HOLIDAYS_PER_YEAR = 8;

// Agenda for Change counts leave in hours. A full-time week is 37.5 hours,
// so one full-time day of leave is 7.5 hours.
const FULL_TIME_HOURS_PER_WEEK = 37.5;
const FULL_TIME_HOURS_PER_DAY = 7.5;

/** The working pattern that leave is pro-rated to. */
export interface LeaveBasis {
  contractedHoursPerWeek: number;
  hoursPerShift: number;
}

const FULL_TIME: LeaveBasis = {
  contractedHoursPerWeek: FULL_TIME_HOURS_PER_WEEK,
  hoursPerShift: FULL_TIME_HOURS_PER_DAY,
};

/**
 * Turn an entitlement in full-time days into shifts of this person's length:
 * days -> hours at 7.5 a day -> scaled by contracted hours over 37.5 ->
 * divided by the length of one shift. Not rounded here.
 */
function fullTimeDaysToShifts(fullTimeDays: number, basis: LeaveBasis): number {
  const leaveHours =
    fullTimeDays *
    FULL_TIME_HOURS_PER_DAY *
    (basis.contractedHoursPerWeek / FULL_TIME_HOURS_PER_WEEK);
  return leaveHours / basis.hoursPerShift;
}

function daysBetween(a: Date, b: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.floor((utcB - utcA) / msPerDay);
}

/**
 * NHS Agenda for Change annual leave entitlement (England).
 * 0–4 years: 27 days + 8 bank holidays
 * 5–9 years: 29 days + 8 bank holidays
 * 10+ years: 33 days + 8 bank holidays
 */
export function getAnnualLeaveEntitlement(yearsOfService: number): LeaveEntitlement {
  let annualLeaveDays: number;
  if (yearsOfService >= 10) {
    annualLeaveDays = 33;
  } else if (yearsOfService >= 5) {
    annualLeaveDays = 29;
  } else {
    annualLeaveDays = 27;
  }
  return { annualLeaveDays, bankHolidays: BANK_HOLIDAYS_PER_YEAR };
}

export function yearsOfServiceAt(nhsStartDate: Date, atDate: Date): number {
  let years = atDate.getFullYear() - nhsStartDate.getFullYear();
  const monthDiff = atDate.getMonth() - nhsStartDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && atDate.getDate() < nhsStartDate.getDate())) {
    years--;
  }
  return Math.max(0, years);
}

/**
 * Calculate total leave days (annual leave + bank holidays) between today and
 * retirement, accounting for entitlement increasing as years of service grow.
 * Iterates year by year (April to March leave years).
 * `now` defaults to the real current date; tests pass a fixed date.
 * The totals are built up in full-time days, then converted through hours
 * into shifts of this person's length (`basis`) and rounded once at the end.
 */
export function calculateTotalLeave(
  nhsStartDate: Date,
  retirementDate: Date,
  now: Date = new Date(),
  basis: LeaveBasis = FULL_TIME
): { totalAnnualLeaveDays: number; totalBankHolidays: number } {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(retirementDate);
  endDate.setHours(0, 0, 0, 0);

  const totalDays = daysBetween(today, endDate);
  if (totalDays <= 0) return { totalAnnualLeaveDays: 0, totalBankHolidays: 0 };

  // Work out the NHS leave years (April–March) that fall between now and retirement
  let totalAnnualLeaveDays = 0;
  let totalBankHolidays = 0;

  // Start from the current leave year start (1 April of current year, or next if past)
  let cursor = new Date(today);

  // Find the start of the current leave year
  const currentLeaveYearStart = new Date(today.getFullYear(), 3, 1); // 1 April
  if (today < currentLeaveYearStart) {
    // We're in the leave year that started last April
    currentLeaveYearStart.setFullYear(currentLeaveYearStart.getFullYear() - 1);
  }

  // Calculate pro-rata for the partial first leave year
  const nextLeaveYearStart = new Date(currentLeaveYearStart);
  nextLeaveYearStart.setFullYear(nextLeaveYearStart.getFullYear() + 1);

  while (cursor < endDate) {
    const leaveYearEnd = nextLeaveYearStart < endDate ? nextLeaveYearStart : endDate;
    const daysInThisPeriod = daysBetween(cursor, leaveYearEnd);
    const leaveYearLength = daysBetween(
      new Date(nextLeaveYearStart.getFullYear() - 1, 3, 1),
      nextLeaveYearStart
    );

    // Years of service at the midpoint of this period
    const yos = yearsOfServiceAt(nhsStartDate, cursor);
    const entitlement = getAnnualLeaveEntitlement(yos);

    // Pro-rata based on proportion of the leave year
    const proportion = daysInThisPeriod / leaveYearLength;
    totalAnnualLeaveDays += entitlement.annualLeaveDays * proportion;
    totalBankHolidays += entitlement.bankHolidays * proportion;

    cursor = new Date(nextLeaveYearStart);
    nextLeaveYearStart.setFullYear(nextLeaveYearStart.getFullYear() + 1);
  }

  return {
    totalAnnualLeaveDays: Math.round(fullTimeDaysToShifts(totalAnnualLeaveDays, basis)),
    totalBankHolidays: Math.round(fullTimeDaysToShifts(totalBankHolidays, basis)),
  };
}

/**
 * UK State Pension age based on date of birth.
 */
export function getStatePensionAge(dob: Date): PensionAge {
  const y = dob.getFullYear();
  const m = dob.getMonth();
  const d = dob.getDate();

  if (y < 1960 || (y === 1960 && (m < 3 || (m === 3 && d < 6)))) {
    return { years: 66, months: 0 };
  }

  const transitionStart = new Date(1960, 3, 6);
  const transitionEnd = new Date(1961, 2, 6);

  if (dob >= transitionStart && dob < transitionEnd) {
    let extraMonths: number;
    if (y === 1960) {
      extraMonths = m - 3 + 1;
      if (d < 6 && m > 3) {
        extraMonths -= 1;
      }
    } else {
      extraMonths = m + 10;
      if (d < 6 && m > 0) {
        extraMonths -= 1;
      }
    }
    extraMonths = Math.max(1, Math.min(11, extraMonths));
    return { years: 66, months: extraMonths };
  }

  const age68Start = new Date(1977, 3, 6);
  if (dob < age68Start) {
    return { years: 67, months: 0 };
  }

  return { years: 68, months: 0 };
}

export function formatPensionAge(age: PensionAge): string {
  if (age.months === 0) return `${age.years}`;
  return `${age.years} years and ${age.months} month${age.months > 1 ? "s" : ""}`;
}

export function getRetirementDate(
  dob: Date,
  ageYears: number,
  ageMonths: number = 0
): Date {
  const ret = new Date(dob);
  ret.setFullYear(ret.getFullYear() + ageYears);
  ret.setMonth(ret.getMonth() + ageMonths);
  return ret;
}

export function formatDateUK(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Calculate default leave (no NHS start date known).
 * Uses minimum entitlement: 27 days annual leave + 8 bank holidays, pro-rated.
 */
function calculateDefaultLeave(
  retirementDate: Date,
  now: Date = new Date(),
  basis: LeaveBasis = FULL_TIME
): { totalAnnualLeaveDays: number; totalBankHolidays: number } {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(retirementDate);
  endDate.setHours(0, 0, 0, 0);

  const totalDays = daysBetween(today, endDate);
  if (totalDays <= 0) return { totalAnnualLeaveDays: 0, totalBankHolidays: 0 };

  let totalAnnualLeaveDays = 0;
  let totalBankHolidays = 0;

  const currentLeaveYearStart = new Date(today.getFullYear(), 3, 1);
  if (today < currentLeaveYearStart) {
    currentLeaveYearStart.setFullYear(currentLeaveYearStart.getFullYear() - 1);
  }

  let cursor = new Date(today);
  const nextLeaveYearStart = new Date(currentLeaveYearStart);
  nextLeaveYearStart.setFullYear(nextLeaveYearStart.getFullYear() + 1);

  const defaultEntitlement = getAnnualLeaveEntitlement(0); // 27 days + 8 BH

  while (cursor < endDate) {
    const leaveYearEnd = nextLeaveYearStart < endDate ? nextLeaveYearStart : endDate;
    const daysInThisPeriod = daysBetween(cursor, leaveYearEnd);
    const leaveYearLength = daysBetween(
      new Date(nextLeaveYearStart.getFullYear() - 1, 3, 1),
      nextLeaveYearStart
    );

    const proportion = daysInThisPeriod / leaveYearLength;
    totalAnnualLeaveDays += defaultEntitlement.annualLeaveDays * proportion;
    totalBankHolidays += defaultEntitlement.bankHolidays * proportion;

    cursor = new Date(nextLeaveYearStart);
    nextLeaveYearStart.setFullYear(nextLeaveYearStart.getFullYear() + 1);
  }

  return {
    totalAnnualLeaveDays: Math.round(fullTimeDaysToShifts(totalAnnualLeaveDays, basis)),
    totalBankHolidays: Math.round(fullTimeDaysToShifts(totalBankHolidays, basis)),
  };
}

export function calculateShifts(
  retirementDate: Date,
  pattern: ShiftPattern,
  nhsStartDate?: Date,
  hoursPerShift: number = 7.5,
  now: Date = new Date()
): ShiftResult | null {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const endDate = new Date(retirementDate);
  endDate.setHours(0, 0, 0, 0);

  const totalDays = daysBetween(today, endDate);
  if (totalDays <= 0) return null;

  const totalWeeks = Math.floor(totalDays / 7);
  let grossShifts: number;

  if (pattern.type === "fixed") {
    // Spread the weekly shifts evenly over the days and round to the nearest
    // whole shift, since we don't know which weekdays are worked.
    grossShifts = Math.round((totalDays * pattern.shiftsPerWeek) / 7);
  } else {
    const cycleLength = pattern.daysOn + pattern.daysOff;
    const cycleStart = new Date(pattern.cycleStartDate);
    cycleStart.setHours(0, 0, 0, 0);

    const offsetFromCycleStart = daysBetween(cycleStart, today);
    let shifts = 0;

    for (let d = 0; d < totalDays; d++) {
      const dayInCycle =
        ((offsetFromCycleStart + d) % cycleLength + cycleLength) % cycleLength;
      if (dayInCycle < pattern.daysOn) {
        shifts++;
      }
    }
    grossShifts = shifts;
  }

  // Calculate leave deductions, pro rata to contracted weekly hours.
  // A rota's weekly shifts are its average: the share of days worked, times 7.
  const shiftsPerWeek =
    pattern.type === "fixed"
      ? pattern.shiftsPerWeek
      : (pattern.daysOn / (pattern.daysOn + pattern.daysOff)) * 7;
  // Capped at full time: hours worked beyond 37.5 a week earn no extra leave.
  const basis: LeaveBasis = {
    contractedHoursPerWeek: Math.min(
      shiftsPerWeek * hoursPerShift,
      FULL_TIME_HOURS_PER_WEEK
    ),
    hoursPerShift,
  };

  let totalAnnualLeaveDays = 0;
  let totalBankHolidays = 0;

  if (nhsStartDate) {
    const leave = calculateTotalLeave(nhsStartDate, retirementDate, today, basis);
    totalAnnualLeaveDays = leave.totalAnnualLeaveDays;
    totalBankHolidays = leave.totalBankHolidays;
  } else {
    const leave = calculateDefaultLeave(retirementDate, today, basis);
    totalAnnualLeaveDays = leave.totalAnnualLeaveDays;
    totalBankHolidays = leave.totalBankHolidays;
  }

  const netShifts = Math.max(0, grossShifts - totalAnnualLeaveDays - totalBankHolidays);

  return {
    grossShifts,
    totalAnnualLeaveDays,
    totalBankHolidays,
    netShifts,
    totalDays,
    totalWeeks,
    estimatedHours: netShifts * hoursPerShift,
  };
}
