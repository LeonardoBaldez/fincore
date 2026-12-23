import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { ReportService } from "../../application/report-service.js";
import { errorSchema } from "../schemas/error-schema.js";
import { cashFlowQuerySchema, cashFlowSchema } from "../schemas/report-schemas.js";

const tags = ["Relatórios"];
const dateBasis = { settled: "settlementDate", pending: "dueDate" } as const;

export function reportRoutes(service: ReportService): FastifyPluginAsyncZod {
  return async (app) => {
    app.get(
      "/reports/cash-flow",
      {
        schema: {
          tags,
          summary: "Fluxo de caixa do período, com totais gerais e por categoria",
          description:
            "Valores liquidados usam a data de liquidação. Valores pendentes usam a data de vencimento.",
          querystring: cashFlowQuerySchema,
          response: { 200: cashFlowSchema, 400: errorSchema },
        },
      },
      async ({ query }) => ({
        ...(await service.getCashFlow(query.from, query.to, query.category)),
        dateBasis,
      }),
    );
  };
}
