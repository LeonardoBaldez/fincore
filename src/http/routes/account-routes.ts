import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { AccountService } from "../../application/account-service.js";
import { accountQuerySchema, accountStatementSchema } from "../schemas/account-schemas.js";
import { errorSchema } from "../schemas/error-schema.js";

export function accountRoutes(service: AccountService): FastifyPluginAsyncZod {
  return async (app) => {
    app.get(
      "/accounts",
      {
        schema: {
          tags: ["Contas a pagar e a receber"],
          summary: "Consulta contas pendentes, vencidas ou liquidadas, com totais",
          querystring: accountQuerySchema,
          response: { 200: accountStatementSchema, 400: errorSchema },
        },
      },
      (request) => service.getStatement(request.query.situation, request.query.referenceDate),
    );
  };
}
