import { z } from "zod";
import { ACCOUNT_SITUATIONS } from "../../domain/account/account-statement.js";
import { transactionSchema } from "./transaction-schemas.js";

const situationSchema = z.enum(ACCOUNT_SITUATIONS).meta({
  description: "PENDING: ainda não venceu. OVERDUE: pendente e vencida. SETTLED: liquidada",
});

export const accountQuerySchema = z.strictObject({
  situation: situationSchema,
  referenceDate: z.iso
    .date()
    .optional()
    .meta({ description: "Separa pendentes de vencidas. Padrão: hoje, em Brasília" }),
});

const accountGroupSchema = z.object({
  totalCents: z.int(),
  items: z.array(transactionSchema),
});

export const accountStatementSchema = z.object({
  situation: situationSchema,
  referenceDate: z.iso.date(),
  payable: accountGroupSchema.meta({ description: "Contas a pagar (despesas)" }),
  receivable: accountGroupSchema.meta({ description: "Contas a receber (receitas)" }),
});
