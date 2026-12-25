# Shift Countdown

A small web tool that estimates how many shifts someone working in the NHS has left before they retire.

**Live site:** https://shift-countdown.vercel.app

It is unofficial. It is not affiliated with, endorsed by or run by the NHS.

## What it does

You enter a date of birth, when you want to retire (state pension age or an age you choose), your shift pattern and, optionally, when you started in the NHS. It shows:

- shifts remaining after annual leave and bank holidays are taken off
- how many shifts of leave that is
- days, weeks and working hours until retirement, with a live countdown

The shift pattern can be a fixed number of shifts a week or a rotating rota (for example 4 days on, 4 days off).

## How the numbers are worked out

- **Days:** the start date is counted, the end date is not.
- **Shifts:** for a fixed pattern, days x shifts per week / 7, rounded to the nearest whole shift. For a rota, the "on" days are counted one by one.
- **Annual leave:** counted in hours, following Agenda for Change. The full-time entitlement is 27 days, 29 after 5 years' service and 33 after 10. Those days are turned into hours at 7.5 a day, scaled by contracted weekly hours over 37.5, then divided by the length of one shift. Contracted hours are capped at 37.5.
- **Bank holidays:** 8 a year, pro rata in the same way.
- **Leave year:** 1 April to 31 March. A range is split at each 1 April, the service rate is taken at the start of each piece, and rounding happens once at the end, with a half rounding up.
- **Shifts after leave:** shifts minus annual leave minus bank holidays. Hours are shifts after leave x hours per shift.

## How it was tested

The tests are a table of eight cases worked out by hand on paper from the Agenda for Change rules, independently of the code. Each row gives the inputs and the answers expected; the runner feeds the inputs to the real calculation code and reports every figure that differs.

On the first run three of the eight failed. Two showed that leave was being taken off as whole days whatever the working pattern, and one showed that a part week was being over-counted. The code was changed to match the rules; the hand-worked answers were not changed to match the code. A ninth worked check covers the 37.5-hour cap.

```bash
npm test
```

The tests use Node's built-in test runner, so there is nothing extra to install. Node 22.18 or later is needed because it runs the TypeScript directly.

## Bank holidays are averaged

The tool does not know which dates are bank holidays. It allows 8 a year and spreads them evenly across the calendar, so over a short range the figure will not match the real calendar, and it does not check whether a bank holiday falls on a day you would have worked. Eight is the usual number in England and Wales; Scotland and Northern Ireland have more.

## No personal data

Everything is worked out in your browser. Nothing you type is sent to a server, saved in cookies or local storage, or tracked: the code makes no network requests and has no analytics. The dates in the tests are made up. The site is served by a hosting provider, which sees ordinary web request logs as with any website.

## What it does not cover

- Pay of any kind.
- Real bank holiday dates (see above).
- Sickness, unpaid leave, career breaks, overtime or bank shifts.
- A shift pattern or contracted hours that change over time; it assumes today's pattern continues until retirement.
- Carrying leave over, or buying and selling leave.
- The exact day a higher leave rate starts: it moves up from the 1 April after a service milestone, not on the anniversary itself.
- NHS Pension Scheme pension ages. It uses state pension age, in a simplified form of the current timetable which may change, or an age you choose.

It is an estimate for interest, not advice.

## Running it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. Built with Next.js and TypeScript.
