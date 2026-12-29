/** Where the club is: its days, weeks, months and years start at midnight here, wherever the server runs. */
export const CLUB_TIME_ZONE = "America/Kentucky/Louisville";

const clubDate = new Intl.DateTimeFormat("en-US", {
  timeZone: CLUB_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

/** The club's calendar day at `now`, as midnight UTC of that day: the same convention as `Activity.startDateLocal`. */
export function clubToday(now: Date = new Date()): Date {
  const parts = clubDate.formatToParts(now);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
}

export function clubYearNow(now: Date = new Date()): number {
  return clubToday(now).getUTCFullYear();
}
