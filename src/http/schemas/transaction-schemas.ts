import { z } from "zod";
import {
  INVALID_AMOUNT_MESSAGE,
  MAX_AMOUNT_CENTS,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  normalizeCategory,
} from "../../domain/transaction/transaction.js";

/** Valida o formato. Tamanho de texto e normalização ficam no domínio. */
export const transactionBodySchema = z.strictObject({
  description: z.string().meta({ description: "De 1 a 200 caracteres" }),
  category: z.string().meta({ description: "De 1 a 50 caracteres, salva em minúsculas" }),
  type: z.enum(TRANSACTION_TYPES),
  amountCents: z
    .int(INVALID_AMOUNT_MESSAGE)
    .min(1, INVALID_AMOUNT_MESSAGE)
    .max(MAX_AMOUNT_CENTS, INVALID_AMOUNT_MESSAGE)
    .meta({ description: "Valor em centavos: 1050 equivale a R$ 10,50" }),
  dueDate: z.iso.date().meta({ description: "Data de vencimento" }),
});

export const transactionChangesSchema = transactionBodySchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Informe ao menos um campo para editar.");

export const transactionParamsSchema = z.object({ id: z.uuid() });

export const transactionSchema = z.object({
  id: z.uuid(),
  description: z.string(),
  category: z.string(),
  type: z.enum(TRANSACTION_TYPES),
  amountCents: z.int(),
  dueDate: z.iso.date(),
  status: z.enum(TRANSACTION_STATUSES),
  settlementDate: z.iso.date().nullable(),
});

export const transactionFilterSchema = z.strictObject({
  type: z.enum(TRANSACTION_TYPES).optional(),
  status: z.enum(TRANSACTION_STATUSES).optional(),
  category: z.string().transform(normalizeCategory).optional(),
  dueFrom: z.iso.date().optional(),
  dueTo: z.iso.date().optional(),
});

export const settlementSchema = z
  .strictObject({
    settlementDate: z.iso
      .date()
      .optional()
      .meta({ description: "Não pode ser futura. Padrão: hoje, em Brasília" }),
  })
  .nullish();
