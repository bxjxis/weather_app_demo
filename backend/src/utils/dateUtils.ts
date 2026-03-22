import { addDays, differenceInCalendarDays, format, isAfter, isBefore, isSameDay, startOfDay } from 'date-fns';

export type DateClassification = 'current' | 'historical' | 'forecast_short' | 'forecast_long';

export function classifyDate(date: Date): DateClassification {
  const today = startOfDay(new Date());
  const target = startOfDay(date);
  const daysFromToday = differenceInCalendarDays(target, today);

  if (daysFromToday === 0) return 'current';
  if (daysFromToday < 0) return 'historical';
  if (daysFromToday <= 5) return 'forecast_short';
  return 'forecast_long';
}

export function expandDateRange(startDate: Date, endDate: Date): Date[] {
  const dates: Date[] = [];
  let current = startOfDay(startDate);
  const end = startOfDay(endDate);

  while (!isAfter(current, end)) {
    dates.push(new Date(current));
    current = addDays(current, 1);
  }

  return dates;
}

export function isValidDateRange(startDate: Date, endDate: Date, maxDays: number): boolean {
  if (isAfter(startDate, endDate)) return false;
  if (differenceInCalendarDays(endDate, startDate) >= maxDays) return false;
  return true;
}

export function isBeforeOWMHistoricalLimit(date: Date): boolean {
  const owmLimit = new Date('1979-01-01');
  return isBefore(date, owmLimit);
}

export function isAfterOWMForecastLimit(date: Date): boolean {
  const maxForecast = addDays(startOfDay(new Date()), 16);
  return isAfter(date, maxForecast);
}

export function toUnixSeconds(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

export function formatDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}
