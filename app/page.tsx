"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  calculateShifts,
  getStatePensionAge,
  getRetirementDate,
  getAnnualLeaveEntitlement,
  yearsOfServiceAt,
  formatPensionAge,
  formatDateUK,
  type ShiftResult,
} from "@/lib/calculate-shifts";

function getMessage(shifts: number): string {
  if (shifts <= 10) return "You can almost taste the freedom!";
  if (shifts <= 50) return "The finish line is in sight!";
  if (shifts <= 100) return "Double digits — you're getting there!";
  if (shifts <= 500) return "Halfway through a thousand — keep going!";
  if (shifts <= 1000) return "Under a thousand — every shift counts!";
  return "It's a marathon, not a sprint. You've got this!";
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-GB");
}

export default function Home() {
  const [dob, setDob] = useState("");
  const [retirementType, setRetirementType] = useState<"government" | "custom">(
    "government"
  );
  const [customAge, setCustomAge] = useState("60");
  const [patternType, setPatternType] = useState<"fixed" | "rota">("fixed");
  const [shiftsPerWeek, setShiftsPerWeek] = useState("5");
  const [daysOn, setDaysOn] = useState("4");
  const [daysOff, setDaysOff] = useState("4");
  const [cycleStartDate, setCycleStartDate] = useState("");
  const [hoursPerShift, setHoursPerShift] = useState("7.5");
  const [nhsStartMonth, setNhsStartMonth] = useState("");
  const [nhsStartYear, setNhsStartYear] = useState("");
  const [result, setResult] = useState<ShiftResult | null>(null);
  const [retirementDateDisplay, setRetirementDateDisplay] = useState("");
  const [retirementDateObj, setRetirementDateObj] = useState<Date | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [error, setError] = useState("");

  const pensionInfo = useMemo(() => {
    if (!dob) return null;
    const dobDate = new Date(dob + "T00:00:00");
    const age = getStatePensionAge(dobDate);
    const retDate = getRetirementDate(dobDate, age.years, age.months);
    return { age, retDate };
  }, [dob]);

  const nhsStartDate = useMemo(() => {
    if (!nhsStartYear) return null;
    const year = parseInt(nhsStartYear, 10);
    if (isNaN(year) || year < 1948 || year > new Date().getFullYear()) return null;
    const month = nhsStartMonth ? parseInt(nhsStartMonth, 10) - 1 : 0;
    return new Date(year, month, 1);
  }, [nhsStartYear, nhsStartMonth]);

  const leaveInfo = useMemo(() => {
    if (!nhsStartDate) return null;
    const yos = yearsOfServiceAt(nhsStartDate, new Date());
    const entitlement = getAnnualLeaveEntitlement(yos);
    return { yos, entitlement };
  }, [nhsStartDate]);

  useEffect(() => {
    if (!retirementDateObj) return;
    const tick = () => {
      const now = new Date();
      const diff = Math.max(0, Math.floor((retirementDateObj.getTime() - now.getTime()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [retirementDateObj]);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setRetirementDateDisplay("");

    if (!dob) {
      setError("Enter your date of birth");
      return;
    }

    const dobDate = new Date(dob + "T00:00:00");

    let retirementDate: Date;
    if (retirementType === "government") {
      const age = getStatePensionAge(dobDate);
      retirementDate = getRetirementDate(dobDate, age.years, age.months);
    } else {
      retirementDate = getRetirementDate(dobDate, parseInt(customAge) || 60);
    }

    const parsedShiftsPerWeek = parseInt(shiftsPerWeek) || 5;
    const parsedDaysOn = parseInt(daysOn) || 4;
    const parsedDaysOff = parseInt(daysOff) || 4;

    const pattern =
      patternType === "fixed"
        ? { type: "fixed" as const, shiftsPerWeek: parsedShiftsPerWeek }
        : {
            type: "rota" as const,
            daysOn: parsedDaysOn,
            daysOff: parsedDaysOff,
            cycleStartDate: cycleStartDate
              ? new Date(cycleStartDate + "T00:00:00")
              : new Date(),
          };

    const nhsStart = nhsStartDate ?? undefined;
    const hours = parseFloat(hoursPerShift) || 7.5;

    const res = calculateShifts(retirementDate, pattern, nhsStart, hours);
    if (!res) {
      setError("Your retirement date is in the past");
      return;
    }
    setRetirementDateDisplay(formatDateUK(retirementDate));
    setRetirementDateObj(retirementDate);
    setResult(res);
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 py-8 md:py-12">
      {/* Breadcrumb */}
      <nav className="mb-6 md:mb-10" aria-label="Breadcrumb">
        <ol className="flex list-none m-0 p-0 text-[16px]">
          <li className="inline-flex items-center">
            <Link href="/">Home</Link>
            <svg
              className="mx-2 fill-nhs-secondary-text"
              xmlns="http://www.w3.org/2000/svg"
              width="13"
              height="17"
              viewBox="0 0 13 17"
              aria-hidden="true"
            >
              <path d="M6.622 0L0.5 16.5h3.128l6.122-16.5z" />
            </svg>
          </li>
          <li className="text-nhs-secondary-text">Shift countdown</li>
        </ol>
      </nav>

      {/* Page heading */}
      <h1 className="text-[32px] md:text-[48px] leading-tight font-bold mb-6 md:mb-8">
        How many shifts do you have left?
      </h1>
      <p className="text-nhs-secondary-text text-[19px] md:text-[22px] mb-8 md:mb-10 max-w-[38em]">
        Enter your details to find out exactly how many NHS shifts you have
        remaining until retirement, including annual leave and bank holidays...
      </p>

      {/* Form */}
      <form onSubmit={handleCalculate} className="max-w-[30em]">
        {/* Date of birth */}
        <div className="mb-6">
          <label htmlFor="dob" className="nhsuk-label">
            Date of birth
          </label>
          <span className="nhsuk-hint">For example, 15 03 1980</span>
          <input
            id="dob"
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="nhsuk-input max-w-[200px]"
          />
        </div>

        {/* Retirement age */}
        <fieldset className="border-0 p-0 m-0 mb-6">
          <legend className="nhsuk-fieldset__legend nhsuk-fieldset__legend--l">
            When do you want to retire?
          </legend>

          <div className="mb-2">
            <div className="nhsuk-radios__item">
              <input
                className="nhsuk-radios__input"
                id="ret-government"
                name="retirement-type"
                type="radio"
                value="government"
                checked={retirementType === "government"}
                onChange={() => setRetirementType("government")}
              />
              <label
                className="nhsuk-radios__label"
                htmlFor="ret-government"
              >
                Use government state pension age
              </label>
            </div>

            <div className="nhsuk-radios__item">
              <input
                className="nhsuk-radios__input"
                id="ret-custom"
                name="retirement-type"
                type="radio"
                value="custom"
                checked={retirementType === "custom"}
                onChange={() => setRetirementType("custom")}
              />
              <label className="nhsuk-radios__label" htmlFor="ret-custom">
                Choose a custom retirement age
              </label>
            </div>
          </div>
        </fieldset>

        {/* Government pension age info */}
        {retirementType === "government" && pensionInfo && (
          <div className="border-l-4 border-nhs-blue pl-4 py-2 mb-6 bg-white">
            <p className="text-[16px] m-0 mb-1">
              Based on your date of birth, your state pension age is{" "}
              <strong>{formatPensionAge(pensionInfo.age)}</strong>.
            </p>
            <p className="text-[16px] text-nhs-secondary-text m-0">
              Your retirement date would be{" "}
              <strong>{formatDateUK(pensionInfo.retDate)}</strong>.
            </p>
          </div>
        )}

        {/* Custom age */}
        {retirementType === "custom" && (
          <div className="mb-6">
            <label htmlFor="custom-age" className="nhsuk-label">
              What age do you want to retire?
            </label>
            <input
              id="custom-age"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min={50}
              max={75}
              value={customAge}
              onChange={(e) => setCustomAge(e.target.value)}
              className="nhsuk-input max-w-[80px]"
            />
          </div>
        )}

        <hr className="border-t border-nhs-border my-8" />

        {/* Shift pattern */}
        <fieldset className="border-0 p-0 m-0 mb-6">
          <legend className="nhsuk-fieldset__legend nhsuk-fieldset__legend--l">
            What is your shift pattern?
          </legend>

          <div className="mb-2">
            <div className="nhsuk-radios__item">
              <input
                className="nhsuk-radios__input"
                id="pattern-fixed"
                name="pattern"
                type="radio"
                value="fixed"
                checked={patternType === "fixed"}
                onChange={() => setPatternType("fixed")}
              />
              <label className="nhsuk-radios__label" htmlFor="pattern-fixed">
                Fixed number of days per week
              </label>
            </div>

            <div className="nhsuk-radios__item">
              <input
                className="nhsuk-radios__input"
                id="pattern-rota"
                name="pattern"
                type="radio"
                value="rota"
                checked={patternType === "rota"}
                onChange={() => setPatternType("rota")}
              />
              <label className="nhsuk-radios__label" htmlFor="pattern-rota">
                Rotating rota pattern
              </label>
            </div>
          </div>
        </fieldset>

        {/* Fixed pattern options */}
        {patternType === "fixed" && (
          <div className="mb-6">
            <label htmlFor="shifts-per-week" className="nhsuk-label">
              How many shifts do you work per week?
            </label>
            <input
              id="shifts-per-week"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              min={1}
              max={7}
              value={shiftsPerWeek}
              onChange={(e) => setShiftsPerWeek(e.target.value)}
              className="nhsuk-input max-w-[80px]"
            />
          </div>
        )}

        {/* Rota pattern options */}
        {patternType === "rota" && (
          <>
            <div className="flex gap-6 mb-6">
              <div>
                <label htmlFor="days-on" className="nhsuk-label">
                  Days on
                </label>
                <input
                  id="days-on"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min={1}
                  max={14}
                  value={daysOn}
                  onChange={(e) => setDaysOn(e.target.value)}
                  className="nhsuk-input max-w-[80px]"
                />
              </div>
              <div>
                <label htmlFor="days-off" className="nhsuk-label">
                  Days off
                </label>
                <input
                  id="days-off"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min={1}
                  max={14}
                  value={daysOff}
                  onChange={(e) => setDaysOff(e.target.value)}
                  className="nhsuk-input max-w-[80px]"
                />
              </div>
            </div>
            <div className="mb-6">
              <label htmlFor="cycle-start" className="nhsuk-label">
                When did your current rota cycle start? <span className="text-nhs-secondary-text font-normal">(optional)</span>
              </label>
              <span className="nhsuk-hint">
                This is the first day of your most recent &quot;days on&quot;
                block
              </span>
              <input
                id="cycle-start"
                type="date"
                value={cycleStartDate}
                onChange={(e) => setCycleStartDate(e.target.value)}
                className="nhsuk-input max-w-[200px]"
              />
            </div>
          </>
        )}

        {/* Hours per shift */}
        <div className="mb-6">
          <label htmlFor="hours-per-shift" className="nhsuk-label">
            Hours per shift
          </label>
          <span className="nhsuk-hint">Most NHS shifts are 7.5 hours</span>
          <input
            id="hours-per-shift"
            type="number"
            inputMode="decimal"
            step="0.5"
            min={1}
            max={24}
            value={hoursPerShift}
            onChange={(e) => setHoursPerShift(e.target.value)}
            className="nhsuk-input max-w-[100px]"
          />
        </div>

        <hr className="border-t border-nhs-border my-8" />

        {/* NHS start date */}
        <fieldset className="border-0 p-0 m-0 mb-6">
          <legend className="nhsuk-fieldset__legend nhsuk-fieldset__legend--l">
            Annual leave <span className="text-nhs-secondary-text font-normal text-[19px]">(optional)</span>
          </legend>

          <div className="mb-6">
            <span className="nhsuk-label">
              When did you start working in the NHS?
            </span>
            <span className="nhsuk-hint">
              If you don&apos;t know the exact date, just the year is fine
            </span>
            <div className="flex gap-4 items-end">
              <div>
                <label htmlFor="nhs-start-month" className="block text-[16px] mb-1 font-normal">
                  Month
                </label>
                <select
                  id="nhs-start-month"
                  value={nhsStartMonth}
                  onChange={(e) => setNhsStartMonth(e.target.value)}
                  className="nhsuk-input max-w-[160px]"
                  style={{ height: 48 }}
                >
                  <option value="">Not sure</option>
                  <option value="1">January</option>
                  <option value="2">February</option>
                  <option value="3">March</option>
                  <option value="4">April</option>
                  <option value="5">May</option>
                  <option value="6">June</option>
                  <option value="7">July</option>
                  <option value="8">August</option>
                  <option value="9">September</option>
                  <option value="10">October</option>
                  <option value="11">November</option>
                  <option value="12">December</option>
                </select>
              </div>
              <div>
                <label htmlFor="nhs-start-year" className="block text-[16px] mb-1 font-normal">
                  Year
                </label>
                <select
                  id="nhs-start-year"
                  value={nhsStartYear}
                  onChange={(e) => setNhsStartYear(e.target.value)}
                  className="nhsuk-input max-w-[120px]"
                  style={{ height: 48 }}
                >
                  <option value="">Select</option>
                  {Array.from({ length: new Date().getFullYear() - 1948 + 1 }, (_, i) => new Date().getFullYear() - i).map((year) => (
                    <option key={year} value={String(year)}>{year}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Current entitlement info */}
          {leaveInfo && (
            <div className="border-l-4 border-nhs-blue pl-4 py-2 mb-6 bg-white">
              <p className="text-[16px] m-0 mb-1">
                You have{" "}
                <strong>
                  {leaveInfo.yos} year{leaveInfo.yos !== 1 ? "s" : ""}
                </strong>{" "}
                of NHS service.
              </p>
              <p className="text-[16px] m-0 mb-1">
                The full-time annual leave entitlement at your length of
                service is{" "}
                <strong>
                  {leaveInfo.entitlement.annualLeaveDays} days
                </strong>{" "}
                plus{" "}
                <strong>
                  {leaveInfo.entitlement.bankHolidays} bank holidays
                </strong>
                . Yours is worked out in hours, in proportion to the hours
                you work each week.
              </p>
              {leaveInfo.yos < 5 && (
                <p className="text-[16px] text-nhs-secondary-text m-0">
                  This will increase to 29 days after 5 years of service, and 33
                  days after 10 years.
                </p>
              )}
              {leaveInfo.yos >= 5 && leaveInfo.yos < 10 && (
                <p className="text-[16px] text-nhs-secondary-text m-0">
                  This will increase to 33 days after 10 years of service.
                </p>
              )}
            </div>
          )}
        </fieldset>

        {/* Error */}
        {error && (
          <div className="border-l-4 border-nhs-red pl-4 mb-6 py-2">
            <span className="font-bold text-nhs-red block mb-1">Error</span>
            <span className="text-nhs-red">{error}</span>
          </div>
        )}

        <button type="submit" className="nhsuk-button w-full sm:w-auto min-h-[48px]">
          Calculate my shifts
        </button>
      </form>

      {/* Results */}
      {result && (
        <div className="mt-10 md:mt-14">
          <hr className="border-t border-nhs-border mb-8" />

          <h2 className="text-[32px] md:text-[36px] font-bold mb-6">
            Your results
          </h2>

          {retirementDateDisplay && (
            <p className="text-nhs-secondary-text text-[19px] mb-6">
              Based on a retirement date of{" "}
              <strong className="text-nhs-text">{retirementDateDisplay}</strong>
            </p>
          )}

          {/* Working shifts remaining */}
          <div className="bg-nhs-blue rounded-none p-8 mb-4">
            <p className="text-white text-[16px] mb-2 font-normal">
              Working shifts remaining
            </p>
            <p className="text-white text-[48px] md:text-[64px] font-bold leading-tight m-0">
              {formatNumber(result.netShifts)}
            </p>
          </div>

          {/* Total leave deducted */}
          <div className="bg-white border border-nhs-border p-6 mb-8">
            <p className="text-[32px] font-bold text-nhs-green mb-1">
              {formatNumber(result.totalAnnualLeaveDays + result.totalBankHolidays)}
            </p>
            <p className="text-nhs-secondary-text text-[16px] m-0">
              Shifts of leave remaining
            </p>
            <p className="text-nhs-secondary-text text-[14px] m-0 mt-2">
              {formatNumber(result.totalAnnualLeaveDays)} annual leave + {formatNumber(result.totalBankHolidays)} bank holidays, counted in shifts of your length
            </p>
          </div>

          {/* Countdown cards — largest to smallest */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <div className="bg-white border border-nhs-border p-6">
              <p className="text-[32px] font-bold text-nhs-text mb-1">
                {Math.floor(result.totalDays / 365)}y {Math.floor((result.totalDays % 365) / 30)}m
              </p>
              <p className="text-nhs-secondary-text text-[16px] m-0">
                Years and months until retirement
              </p>
            </div>
            <div className="bg-white border border-nhs-border p-6">
              <p className="text-[32px] font-bold text-nhs-text mb-1">
                {formatNumber(result.totalWeeks)}
              </p>
              <p className="text-nhs-secondary-text text-[16px] m-0">
                Weeks until retirement
              </p>
            </div>
            <div className="bg-white border border-nhs-border p-6">
              <p className="text-[32px] font-bold text-nhs-text mb-1">
                {formatNumber(result.totalDays)}
              </p>
              <p className="text-nhs-secondary-text text-[16px] m-0">
                Days until retirement
              </p>
            </div>
            <div className="bg-white border border-nhs-border p-6">
              <p className="text-[32px] font-bold text-nhs-text mb-1">
                {formatNumber(Math.round(result.estimatedHours))}
              </p>
              <p className="text-nhs-secondary-text text-[16px] m-0">
                Estimated working hours at {parseFloat(hoursPerShift) || 7.5} hrs/shift
              </p>
            </div>
          </div>

          {/* Live seconds countdown */}
          {secondsLeft !== null && (
            <div className="bg-nhs-text rounded-none p-8 mb-8">
              <p className="text-white text-[16px] mb-2 font-normal">
                Live countdown to retirement
              </p>
              <p className="text-white text-[40px] md:text-[56px] font-bold leading-tight m-0 tabular-nums">
                {formatNumber(secondsLeft)}
              </p>
              <p className="text-gray-300 text-[16px] mt-1 m-0">
                seconds remaining
              </p>
            </div>
          )}

          {/* Motivational message */}
          <div className="border-l-4 border-nhs-blue pl-4 py-2">
            <p className="text-[19px] font-bold m-0">
              {getMessage(result.netShifts)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
