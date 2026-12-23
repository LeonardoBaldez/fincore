import type { CalendarDate } from "./calendar-date.js";
import { ValidationError } from "./domain-error.js";

/** Mês no formato AAAA-MM. */
export type YearMonth = string;

export function parseYearMonth(value: string): YearMonth {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new ValidationError(`Mês inválido: "${value}". Use o formato AAAA-MM.`);
  }
  return value;
}

/** Todos os meses do intervalo, incluindo o primeiro e o último. */
export function listMonths(from: YearMonth, to: YearMonth, maxMonths: number): YearMonth[] {
  const first = toIndex(parseYearMonth(from));
  const count = toIndex(parseYearMonth(to)) - first + 1;
  if (count < 1) {
    throw new ValidationError("O mês final não pode ser anterior ao inicial.");
  }
  if (count > maxMonths) {
    throw new ValidationError(`O período pode ter no máximo ${maxMonths} meses.`);
  }
  return Array.from({ length: count }, (_, offset) => fromIndex(first + offset));
}

/** Se o mês não tem o dia pedido, usa o último dia do mês. */
export function dateInMonth(month: YearMonth, day: number): CalendarDate {
  const [year = 0, monthNumber = 0] = month.split("-").map(Number);
  // O dia 0 do mês seguinte é o último dia deste mês, já considerando anos bissextos.
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${month}-${pad(Math.min(day, lastDay))}`;
}

function toIndex(month: YearMonth) {
  const [year = 0, monthNumber = 0] = month.split("-").map(Number);
  return year * 12 + monthNumber - 1;
}

function fromIndex(index: number): YearMonth {
  return `${String(Math.floor(index / 12)).padStart(4, "0")}-${pad((index % 12) + 1)}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}
