import { randomUUID } from "node:crypto";
import { parseCalendarDate, type CalendarDate } from "../shared/calendar-date.js";
import { ConflictError, ValidationError } from "../shared/domain-error.js";
import { normalizeEntryFields, type EntryFields } from "../shared/entry-fields.js";

export const TRANSACTION_STATUSES = ["PENDING", "SETTLED", "CANCELED"] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/** Campos que o usuário informa no cadastro e pode editar depois. */
export interface TransactionDetails extends EntryFields {
  dueDate: CalendarDate;
}

export type TransactionChanges = {
  [Field in keyof TransactionDetails]?: TransactionDetails[Field] | undefined;
};

export interface Transaction extends TransactionDetails {
  id: string;
  status: TransactionStatus;
  settlementDate: CalendarDate | null;
}

export function createTransaction(details: TransactionDetails): Transaction {
  return {
    ...normalizeDetails(details),
    id: randomUUID(),
    status: "PENDING",
    settlementDate: null,
  };
}

/** Vale para pendentes e canceladas, e nunca altera o status. */
export function editTransaction(
  transaction: Transaction,
  changes: TransactionChanges,
): Transaction {
  if (transaction.status === "SETTLED") {
    throw new ConflictError("Uma transação liquidada não pode ser editada.");
  }
  const details = normalizeDetails({
    description: changes.description ?? transaction.description,
    category: changes.category ?? transaction.category,
    type: changes.type ?? transaction.type,
    amountCents: changes.amountCents ?? transaction.amountCents,
    dueDate: changes.dueDate ?? transaction.dueDate,
  });
  return { ...transaction, ...details };
}

export function cancelTransaction(transaction: Transaction): Transaction {
  if (transaction.status !== "PENDING") {
    throw new ConflictError("Só é possível cancelar uma transação pendente.");
  }
  return { ...transaction, status: "CANCELED" };
}

export function settleTransaction(
  transaction: Transaction,
  settlementDate: CalendarDate,
  today: CalendarDate,
): Transaction {
  if (transaction.status === "SETTLED") {
    throw new ConflictError("A transação já foi liquidada.");
  }
  if (transaction.status === "CANCELED") {
    throw new ConflictError("Uma transação cancelada não pode ser liquidada.");
  }
  if (parseCalendarDate(settlementDate) > today) {
    throw new ValidationError("A data de liquidação não pode ser futura.");
  }
  return { ...transaction, status: "SETTLED", settlementDate };
}

/** Vencida não é um status salvo: depende da data em que se pergunta. */
export function isOverdue(transaction: Transaction, referenceDate: CalendarDate) {
  return transaction.status === "PENDING" && transaction.dueDate < referenceDate;
}

function normalizeDetails(details: TransactionDetails): TransactionDetails {
  return { ...normalizeEntryFields(details), dueDate: parseCalendarDate(details.dueDate) };
}
