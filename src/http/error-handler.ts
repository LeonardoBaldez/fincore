import type { FastifyError, FastifyInstance } from "fastify";
import { ConflictError, NotFoundError, ValidationError } from "../domain/shared/domain-error.js";

export function registerErrorHandlers(app: FastifyInstance) {
  app.setNotFoundHandler((_request, reply) =>
    reply.status(404).send(errorBody("NOT_FOUND", "Rota não encontrada.")),
  );

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error instanceof ValidationError) {
      return reply.status(400).send(errorBody("VALIDATION_ERROR", error.message));
    }
    if (error instanceof NotFoundError) {
      return reply.status(404).send(errorBody("NOT_FOUND", error.message));
    }
    if (error instanceof ConflictError) {
      return reply.status(409).send(errorBody("CONFLICT", error.message));
    }
    if (error.validation) {
      return reply.status(400).send(errorBody("VALIDATION_ERROR", describeValidation(error)));
    }
    if (error.statusCode === 400) {
      return reply.status(400).send(errorBody("VALIDATION_ERROR", "Requisição malformada."));
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply
        .status(error.statusCode)
        .send(errorBody("REQUEST_ERROR", "Requisição não aceita."));
    }

    request.log.error(error);
    return reply.status(500).send(errorBody("INTERNAL_ERROR", "Erro interno. Tente novamente."));
  });
}

function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

function describeValidation(error: FastifyError) {
  return (error.validation ?? [])
    .map(({ instancePath, message }) => {
      const field = instancePath.replace(/^\//, "");
      return field ? `${field}: ${message}` : message;
    })
    .join("; ");
}
