import { randomUUID } from "node:crypto";
import { parseCalendarDate, type CalendarDate } from "../shared/calendar-date.js";
import { ValidationError } from "../shared/domain-error.js";
import { normalizeEntryFields, type EntryFields } from "../shared/entry-fields.js";
import { dateInMonth, listMonths, type YearMonth } from "../shared/year-month.js";
import { createTransaction, type Transaction } from "../transaction/transaction.js";

const MAX_MONTHS_PER_GENERATION = 12;

export interface RecurrenceDetails extends EntryFields {
  /** Dia do vencimento. O dia original é preservado mesmo depois de um mês curto. */
  dayOfMonth: number;
  /** Vencimentos anteriores a esta data não são gerados. */
  startDate: CalendarDate;
}

export type RecurrenceChanges = {
  [Field in keyof RecurrenceDetails]?: RecurrenceDetails[Field] | undefined;
};

export interface Recurrence extends RecurrenceDetails {
  id: string;
}

/** O par recorrência + mês de competência identifica a ocorrência e impede duplicação. */
export interface Occurrence {
  competence: YearMonth;
  transaction: Transaction;
}

export function createRecurrence(details: RecurrenceDetails): Recurrence {
  return { ...normalizeDetails(details), id: randomUUID() };
}

/** Vale só para as próximas gerações: as transações já geradas não mudam. */
export function editRecurrence(recurrence: Recurrence, changes: RecurrenceChanges): Recurrence {
  const details = normalizeDetails({
    description: changes.description ?? recurrence.description,
    category: changes.category ?? recurrence.category,
    type: changes.type ?? recurrence.type,
    amountCents: changes.amountCents ?? recurrence.amountCents,
    dayOfMonth: changes.dayOfMonth ?? recurrence.dayOfMonth,
    startDate: changes.startDate ?? recurrence.startDate,
  });
  return { ...recurrence, ...details };
}

/** Uma ocorrência por mês do período. Quem grava descarta os meses já gerados. */
export function planOccurrences(
  recurrence: Recurrence,
  from: YearMonth,
  to: YearMonth,
): Occurrence[] {
  const { description, category, type, amountCents, dayOfMonth, startDate } = recurrence;
  return listMonths(from, to, MAX_MONTHS_PER_GENERATION)
    .map((competence) => ({ competence, dueDate: dateInMonth(competence, dayOfMonth) }))
    .filter(({ dueDate }) => dueDate >= startDate)
    .map(({ competence, dueDate }) => ({
      competence,
      transaction: createTransaction({ description, category, type, amountCents, dueDate }),
    }));
}

function normalizeDetails(details: RecurrenceDetails): RecurrenceDetails {
  const { dayOfMonth, startDate } = details;
  if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
    throw new ValidationError("O dia do vencimento deve ser um número inteiro de 1 a 31.");
  }
  return {
    ...normalizeEntryFields(details),
    dayOfMonth,
    startDate: parseCalendarDate(startDate),
  };
}
