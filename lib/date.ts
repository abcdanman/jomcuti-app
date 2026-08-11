const MALAYSIA_TIME_ZONE = 'Asia/Kuala_Lumpur';
const DAY_MS = 86_400_000;

export function getMalaysiaDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: MALAYSIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function addDays(dateString: string, days: number): string {
  const date = parseDateOnly(dateString);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(start: string, end: string): number {
  return Math.round((parseDateOnly(end).getTime() - parseDateOnly(start).getTime()) / DAY_MS);
}

export function getDayOfWeek(dateString: string): number {
  return parseDateOnly(dateString).getUTCDay();
}

export function matchesDateFilter(
  eventDate: string,
  filter: 'today' | 'tomorrow' | 'this-weekend' | 'this-week' | 'all',
  today = getMalaysiaDateString(),
): boolean {
  if (filter === 'all') return true;

  const diff = daysBetween(today, eventDate);
  if (filter === 'today') return diff === 0;
  if (filter === 'tomorrow') return diff === 1;

  const day = getDayOfWeek(today);
  if (filter === 'this-week') {
    const daysUntilSunday = day === 0 ? 0 : 7 - day;
    return diff >= 0 && diff <= daysUntilSunday;
  }

  const saturdayOffset = day === 0 ? -1 : (6 - day + 7) % 7;
  return diff === saturdayOffset || diff === saturdayOffset + 1;
}

export function isDealValidOn(
  deal: { validFrom?: string; validUntil?: string; validDays?: string[] },
  dateString = getMalaysiaDateString(),
): boolean {
  if (deal.validFrom && dateString < deal.validFrom.slice(0, 10)) return false;
  if (deal.validUntil && dateString > deal.validUntil.slice(0, 10)) return false;
  if (!deal.validDays?.length) return true;

  const dayLabel = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][getDayOfWeek(dateString)];
  return deal.validDays.some((day) => day.slice(0, 3).toLowerCase() === dayLabel.toLowerCase());
}

function parseDateOnly(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return new Date(Number.NaN);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}
