import { ValidationError } from "./domain-error.js";

/** Data no formato AAAA-MM-DD, sem hora nem fuso. */
export type CalendarDate = string;

export function parseCalendarDate(value: string): CalendarDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !existsInCalendar(value)) {
    throw new ValidationError(`Data inválida: "${value}". Use uma data existente em AAAA-MM-DD.`);
  }
  return value;
}

/** O JavaScript transforma 30/fev em 02/mar. Se a data mudou na conversão, ela não existe. */
function existsInCalendar(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
