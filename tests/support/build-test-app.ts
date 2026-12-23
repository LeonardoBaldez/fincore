import { buildApp } from "../../src/app.js";
import { InMemoryRecurrenceRepository } from "./in-memory-recurrence-repository.js";
import { InMemoryTransactionRepository } from "./in-memory-transaction-repository.js";

/** API completa com repositórios em memória e "hoje" fixo. */
export async function buildTestApp(today = "2027-01-15") {
  const transactions = new InMemoryTransactionRepository();
  const recurrences = new InMemoryRecurrenceRepository(transactions);
  const app = await buildApp({
    transactionRepository: transactions,
    recurrenceRepository: recurrences,
    today: () => today,
  });
  return { app, transactions };
}

export type TestApp = Awaited<ReturnType<typeof buildTestApp>>["app"];
