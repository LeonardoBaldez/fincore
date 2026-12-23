import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { RecurrenceService } from "../../application/recurrence-service.js";
import { errorSchema } from "../schemas/error-schema.js";
import {
  generationBodySchema,
  generationResultSchema,
  recurrenceBodySchema,
  recurrenceChangesSchema,
  recurrenceParamsSchema,
  recurrenceSchema,
} from "../schemas/recurrence-schemas.js";

const tags = ["Recorrências"];

export function recurrenceRoutes(service: RecurrenceService): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      "/recurrences",
      {
        schema: {
          tags,
          summary: "Cadastra uma receita ou despesa mensal",
          body: recurrenceBodySchema,
          response: { 201: recurrenceSchema, 400: errorSchema },
        },
      },
      async (request, reply) => reply.status(201).send(await service.create(request.body)),
    );

    app.get(
      "/recurrences",
      {
        schema: {
          tags,
          summary: "Lista as recorrências",
          response: { 200: z.array(recurrenceSchema) },
        },
      },
      () => service.list(),
    );

    app.get(
      "/recurrences/:id",
      {
        schema: {
          tags,
          summary: "Consulta uma recorrência",
          params: recurrenceParamsSchema,
          response: { 200: recurrenceSchema, 400: errorSchema, 404: errorSchema },
        },
      },
      (request) => service.get(request.params.id),
    );

    app.patch(
      "/recurrences/:id",
      {
        schema: {
          tags,
          summary: "Edita uma recorrência, sem alterar as transações já geradas",
          params: recurrenceParamsSchema,
          body: recurrenceChangesSchema,
          response: { 200: recurrenceSchema, 400: errorSchema, 404: errorSchema },
        },
      },
      (request) => service.edit(request.params.id, request.body),
    );

    app.delete(
      "/recurrences/:id",
      {
        schema: {
          tags,
          summary: "Remove uma recorrência, mantendo as transações já geradas",
          params: recurrenceParamsSchema,
          response: { 204: z.null(), 400: errorSchema, 404: errorSchema },
        },
      },
      async (request, reply) => {
        await service.delete(request.params.id);
        return reply.status(204).send(null);
      },
    );

    app.post(
      "/recurrences/:id/occurrences",
      {
        schema: {
          tags,
          summary: "Gera as transações do período, sem duplicar meses já gerados",
          params: recurrenceParamsSchema,
          body: generationBodySchema,
          response: { 200: generationResultSchema, 400: errorSchema, 404: errorSchema },
        },
      },
      (request) => service.generate(request.params.id, request.body.from, request.body.to),
    );
  };
}
