import { z } from "zod";
import {
  ENTRY_TYPES,
  INVALID_AMOUNT_MESSAGE,
  MAX_AMOUNT_CENTS,
} from "../../domain/shared/entry-fields.js";

export const entryTypeSchema = z
  .enum(ENTRY_TYPES)
  .meta({ description: "INCOME: receita. EXPENSE: despesa" });

/** Valida o formato. Tamanho de texto e normalização ficam no domínio. */
export const entryBodyShape = {
  description: z.string().meta({ description: "De 1 a 200 caracteres" }),
  category: z.string().meta({ description: "De 1 a 50 caracteres, salva em minúsculas" }),
  type: entryTypeSchema,
  amountCents: z
    .int(INVALID_AMOUNT_MESSAGE)
    .min(1, INVALID_AMOUNT_MESSAGE)
    .max(MAX_AMOUNT_CENTS, INVALID_AMOUNT_MESSAGE)
    .meta({ description: "Valor em centavos: 1050 equivale a R$ 10,50" }),
};
