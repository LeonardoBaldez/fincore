import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPrismaClient } from "./persistence/prisma-client.js";
import { PrismaRecurrenceRepository } from "./persistence/prisma-recurrence-repository.js";
import { PrismaTransactionRepository } from "./persistence/prisma-transaction-repository.js";

const config = loadConfig();
const prisma = createPrismaClient(config.DATABASE_URL);
const app = await buildApp(
  {
    transactionRepository: new PrismaTransactionRepository(prisma),
    recurrenceRepository: new PrismaRecurrenceRepository(prisma),
  },
  { logger: true },
);

await app.listen({ host: "0.0.0.0", port: config.PORT });
