import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { TransactionService } from "../../application/transaction-service.js";
import { errorSchema } from "../schemas/error-schema.js";
import {
  transactionBodySchema,
  transactionChangesSchema,
  transactionParamsSchema,
  transactionSchema,
} from "../schemas/transaction-schemas.js";

const tags = ["Transações"];

export function transactionRoutes(service: TransactionService): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      "/transactions",
      {
        schema: {
          tags,
          summary: "Cadastra uma transação pendente",
          body: transactionBodySchema,
          response: { 201: transactionSchema, 400: errorSchema },
        },
      },
      async (request, reply) => reply.status(201).send(await service.create(request.body)),
    );

    app.get(
      "/transactions",
      {
        schema: {
          tags,
          summary: "Lista as transações por ordem de vencimento",
          response: { 200: z.array(transactionSchema) },
        },
      },
      () => service.list(),
    );

    app.get(
      "/transactions/:id",
      {
        schema: {
          tags,
          summary: "Consulta uma transação",
          params: transactionParamsSchema,
          response: { 200: transactionSchema, 400: errorSchema, 404: errorSchema },
        },
      },
      (request) => service.get(request.params.id),
    );

    app.patch(
      "/transactions/:id",
      {
        schema: {
          tags,
          summary: "Edita os campos informados de uma transação não liquidada",
          params: transactionParamsSchema,
          body: transactionChangesSchema,
          response: {
            200: transactionSchema,
            400: errorSchema,
            404: errorSchema,
            409: errorSchema,
          },
        },
      },
      (request) => service.edit(request.params.id, request.body),
    );

    app.post(
      "/transactions/:id/cancel",
      {
        schema: {
          tags,
          summary: "Cancela uma transação pendente",
          params: transactionParamsSchema,
          response: {
            200: transactionSchema,
            400: errorSchema,
            404: errorSchema,
            409: errorSchema,
          },
        },
      },
      (request) => service.cancel(request.params.id),
    );

    app.delete(
      "/transactions/:id",
      {
        schema: {
          tags,
          summary: "Remove uma transação definitivamente",
          params: transactionParamsSchema,
          response: { 204: z.null(), 400: errorSchema, 404: errorSchema },
        },
      },
      async (request, reply) => {
        await service.delete(request.params.id);
        return reply.status(204).send(null);
      },
    );
  };
}
