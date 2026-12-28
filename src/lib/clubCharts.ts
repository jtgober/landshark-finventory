/** Numbers for the animated club charts. Dates are Strava wall-clock digits read with UTC getters. */
export interface ChartActivity {
  startDateLocal: Date;
  movingTimeSeconds: number;
}

export interface ClubChartData {
  year: number;
  /** Hours per month, January first. Stops at the current month while the year is in progress. */
  months: number[];
  /** The same for the year before, or null when nothing was logged. */
  lastYearMonths: number[] | null;
  /** Activity starts per hour of the day, midnight first. */
  startHours: number[];
  /** The last full Monday to Sunday week and the one before. Null for past years. */
  week: { label: string; hours: number[]; previous: number[] } | null;
}

const DAY = 86_400_000;

/** The club's wall clock (Louisville), in the same "UTC digits" form as startDateLocal. */
export function clubNow(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Kentucky/Louisville",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return new Date(Date.UTC(get("year"), get("month") - 1, get("day"), get("hour")));
}

/** Midnight on the Monday that starts the week holding `local`. */
export function weekStart(local: Date): number {
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return midnight - ((local.getUTCDay() + 6) % 7) * DAY;
}

export function summarizeCharts(activities: ChartActivity[], year: number, now: Date): ClubChartData {
  const local = clubNow(now);
  const current = local.getUTCFullYear() === year;
  const thisYear = Array<number>(12).fill(0);
  const lastYear = Array<number>(12).fill(0);
  const startHours = Array<number>(24).fill(0);
  const hours = Array<number>(7).fill(0);
  const previous = Array<number>(7).fill(0);
  const monday = weekStart(local) - 7 * DAY;

  for (const a of activities) {
    const at = a.startDateLocal;
    const h = a.movingTimeSeconds / 3600;
    if (at.getUTCFullYear() === year) {
      thisYear[at.getUTCMonth()] += h;
      startHours[at.getUTCHours()]++;
    } else if (at.getUTCFullYear() === year - 1) {
      lastYear[at.getUTCMonth()] += h;
    }
    const day = Math.floor((at.getTime() - monday) / DAY);
    if (day >= 0 && day < 7) hours[day] += h;
    else if (day >= -7 && day < 0) previous[day + 7] += h;
  }

  const short = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return {
    year,
    months: current ? thisYear.slice(0, local.getUTCMonth() + 1) : thisYear,
    lastYearMonths: lastYear.some((v) => v > 0) ? lastYear : null,
    startHours,
    week: current ? { label: `${short(monday)} to ${short(monday + 6 * DAY)}`, hours, previous } : null,
  };
}
