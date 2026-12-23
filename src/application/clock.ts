import type { CalendarDate } from "../domain/shared/calendar-date.js";

const brasiliaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Data de hoje em Brasília, qualquer que seja o fuso do servidor. */
export function todayInBrasilia(now = new Date()): CalendarDate {
  return brasiliaDate.format(now);
}
