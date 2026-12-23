import type { CalendarDate } from "../domain/shared/calendar-date.js";

/** O Prisma representa colunas DATE como meia-noite em UTC. */
export function toDate(value: CalendarDate) {
  return new Date(`${value}T00:00:00Z`);
}

export function toCalendarDate(value: Date): CalendarDate {
  return value.toISOString().slice(0, 10);
}
