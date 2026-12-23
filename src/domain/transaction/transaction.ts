import { randomUUID } from "node:crypto";
import { parseCalendarDate, type CalendarDate } from "../shared/calendar-date.js";
import { ConflictError, ValidationError } from "../shared/domain-error.js";

/** Teto da coluna INTEGER do PostgreSQL: R$ 21.474.836,47. */
export const MAX_AMOUNT_CENTS = 2_147_483_647;
export const INVALID_AMOUNT_MESSAGE = `O valor deve ser um número inteiro de centavos, de 1 a ${MAX_AMOUNT_CENTS}.`;
const MAX_DESCRIPTION_LENGTH = 200;
const MAX_CATEGORY_LENGTH = 50;

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;
export const TRANSACTION_STATUSES = ["PENDING", "SETTLED", "CANCELED"] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/** Campos que o usuário informa no cadastro e pode editar depois. */
export interface TransactionDetails {
  description: string;
  category: string;
  type: TransactionType;
  amountCents: number;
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
  return {
    description: parseText("descrição", details.description.trim(), MAX_DESCRIPTION_LENGTH),
    category: parseText("categoria", normalizeCategory(details.category), MAX_CATEGORY_LENGTH),
    type: details.type,
    amountCents: parseAmount(details.amountCents),
    dueDate: parseCalendarDate(details.dueDate),
  };
}

export function normalizeCategory(category: string) {
  return category.trim().replace(/\s+/g, " ").toLowerCase();
}

function parseText(field: string, value: string, maxLength: number) {
  if (value.length === 0 || value.length > maxLength) {
    throw new ValidationError(`O campo ${field} deve ter de 1 a ${maxLength} caracteres.`);
  }
  return value;
}

function parseAmount(amountCents: number) {
  if (!Number.isInteger(amountCents) || amountCents <= 0 || amountCents > MAX_AMOUNT_CENTS) {
    throw new ValidationError(INVALID_AMOUNT_MESSAGE);
  }
  return amountCents;
}
