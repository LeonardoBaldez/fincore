import { ValidationError } from "./domain-error.js";

/** Teto da coluna INTEGER do PostgreSQL: R$ 21.474.836,47. */
export const MAX_AMOUNT_CENTS = 2_147_483_647;
export const INVALID_AMOUNT_MESSAGE = `O valor deve ser um número inteiro de centavos, de 1 a ${MAX_AMOUNT_CENTS}.`;
const MAX_DESCRIPTION_LENGTH = 200;
const MAX_CATEGORY_LENGTH = 50;

export const ENTRY_TYPES = ["INCOME", "EXPENSE"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

/** Campos comuns a transações e recorrências. */
export interface EntryFields {
  description: string;
  category: string;
  type: EntryType;
  amountCents: number;
}

export function normalizeEntryFields(fields: EntryFields): EntryFields {
  return {
    description: parseText("descrição", fields.description.trim(), MAX_DESCRIPTION_LENGTH),
    category: parseText("categoria", normalizeCategory(fields.category), MAX_CATEGORY_LENGTH),
    type: fields.type,
    amountCents: parseAmount(fields.amountCents),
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
