import { z } from "zod";
import { normalizeCategory } from "../../domain/shared/entry-fields.js";

export const cashFlowQuerySchema = z.strictObject({
  from: z.iso.date().meta({ description: "Primeiro dia do período" }),
  to: z.iso.date().meta({ description: "Último dia do período" }),
  category: z.string().transform(normalizeCategory).optional(),
});

const totalsShape = {
  settledIncomeCents: z.int().meta({ description: "Receitas liquidadas, por data de liquidação" }),
  settledExpenseCents: z.int().meta({ description: "Despesas liquidadas, por data de liquidação" }),
  realizedBalanceCents: z
    .int()
    .meta({ description: "Receitas liquidadas menos despesas liquidadas" }),
  pendingIncomeCents: z.int().meta({ description: "Receitas pendentes que vencem no período" }),
  pendingExpenseCents: z.int().meta({ description: "Despesas pendentes que vencem no período" }),
  previousPendingIncomeCents: z
    .int()
    .meta({ description: "Receitas pendentes com vencimento anterior ao período" }),
  previousPendingExpenseCents: z
    .int()
    .meta({ description: "Despesas pendentes com vencimento anterior ao período" }),
  projectedBalanceCents: z.int().meta({
    description: "Saldo realizado mais todos os pendentes com vencimento até o fim do período",
  }),
};

export const cashFlowSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  dateBasis: z
    .object({ settled: z.literal("settlementDate"), pending: z.literal("dueDate") })
    .meta({ description: "Data usada em cada grupo de valores" }),
  totals: z.object(totalsShape),
  byCategory: z.array(z.object({ category: z.string(), ...totalsShape })),
});
