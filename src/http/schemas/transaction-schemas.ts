import { z } from "zod";
import { normalizeCategory } from "../../domain/shared/entry-fields.js";
import { TRANSACTION_STATUSES } from "../../domain/transaction/transaction.js";
import { entryBodyShape, entryTypeSchema } from "./entry-schemas.js";

export const transactionBodySchema = z.strictObject({
  ...entryBodyShape,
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
  type: entryTypeSchema,
  amountCents: z.int(),
  dueDate: z.iso.date(),
  status: z.enum(TRANSACTION_STATUSES),
  settlementDate: z.iso.date().nullable(),
});

export const transactionFilterSchema = z.strictObject({
  type: entryTypeSchema.optional(),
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
