import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify, { type FastifyServerOptions } from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { z } from "zod";
import { AccountService } from "./application/account-service.js";
import { todayInBrasilia } from "./application/clock.js";
import { TransactionService } from "./application/transaction-service.js";
import type { CalendarDate } from "./domain/shared/calendar-date.js";
import type { TransactionRepository } from "./domain/transaction/transaction-repository.js";
import { registerErrorHandlers } from "./http/error-handler.js";
import { accountRoutes } from "./http/routes/account-routes.js";
import { transactionRoutes } from "./http/routes/transaction-routes.js";

z.config(z.locales.pt());

interface Dependencies {
  transactionRepository: TransactionRepository;
  /** Substituível nos testes. */
  today?: () => CalendarDate;
}

export async function buildApp(dependencies: Dependencies, options: FastifyServerOptions = {}) {
  const { transactionRepository, today = todayInBrasilia } = dependencies;
  const app = Fastify(options).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandlers(app);

  await app.register(swagger, {
    openapi: {
      info: {
        title: "FinCore API",
        description: "Gestão de receitas, despesas e fluxo de caixa",
        version: "0.1.0",
      },
    },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  await app.register(transactionRoutes(new TransactionService(transactionRepository, today)));
  await app.register(accountRoutes(new AccountService(transactionRepository, today)));

  return app;
}
