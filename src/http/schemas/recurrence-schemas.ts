import { z } from "zod";
import { entryBodyShape, entryTypeSchema } from "./entry-schemas.js";
import { transactionSchema } from "./transaction-schemas.js";

export const recurrenceBodySchema = z.strictObject({
  ...entryBodyShape,
  dayOfMonth: z
    .int()
    .min(1)
    .max(31)
    .meta({ description: "Dia do vencimento. Em meses mais curtos, usa o último dia do mês" }),
  startDate: z.iso
    .date()
    .meta({ description: "Vencimentos anteriores a esta data não são gerados" }),
});

export const recurrenceChangesSchema = recurrenceBodySchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Informe ao menos um campo para editar.");

export const recurrenceParamsSchema = z.object({ id: z.uuid() });

export const recurrenceSchema = z.object({
  id: z.uuid(),
  description: z.string(),
  category: z.string(),
  type: entryTypeSchema,
  amountCents: z.int(),
  dayOfMonth: z.int(),
  startDate: z.iso.date(),
});

const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM.")
  .meta({ example: "2027-01" });

export const generationBodySchema = z
  .strictObject({ from: yearMonthSchema, to: yearMonthSchema })
  .meta({ description: "Primeiro e último mês, inclusivos. No máximo 12 meses" });

export const generationResultSchema = z.object({
  created: z.array(transactionSchema),
  alreadyGeneratedMonths: z.array(yearMonthSchema),
});
