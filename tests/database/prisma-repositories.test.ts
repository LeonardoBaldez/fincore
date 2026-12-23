import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { RecurrenceService } from "../../src/application/recurrence-service.js";
import { TransactionService } from "../../src/application/transaction-service.js";
import { ConflictError } from "../../src/domain/shared/domain-error.js";
import { createTransaction, type Transaction } from "../../src/domain/transaction/transaction.js";
import { createPrismaClient } from "../../src/persistence/prisma-client.js";
import { PrismaRecurrenceRepository } from "../../src/persistence/prisma-recurrence-repository.js";
import { PrismaTransactionRepository } from "../../src/persistence/prisma-transaction-repository.js";
import { TEST_DATABASE_URL } from "./test-database.js";

const prisma = createPrismaClient(TEST_DATABASE_URL);
const transactions = new PrismaTransactionRepository(prisma);
const transactionService = new TransactionService(transactions, () => "2027-01-15");
const recurrenceService = new RecurrenceService(new PrismaRecurrenceRepository(prisma));

beforeEach(async () => {
  await prisma.$transaction([prisma.recurrence.deleteMany(), prisma.transaction.deleteMany()]);
});

afterAll(async () => {
  await prisma.$disconnect();
});

const details = {
  description: "Conta",
  category: "geral",
  type: "EXPENSE",
  amountCents: 2_147_483_647,
  dueDate: "2028-02-29",
} as const;

async function store(change: Partial<Transaction> = {}) {
  const transaction = { ...createTransaction(details), ...change };
  await transactions.create(transaction);
  return transaction;
}

const createRecurrence = () =>
  recurrenceService.create({
    description: "Aluguel",
    category: "aluguel",
    type: "EXPENSE",
    amountCents: 150_000,
    dayOfMonth: 31,
    startDate: "2027-01-01",
  });

function countFulfilled(results: PromiseSettledResult<unknown>[]) {
  return results.filter((result) => result.status === "fulfilled").length;
}

describe("transações no PostgreSQL", () => {
  it("preserva valor máximo e datas, sem deslocar o fuso", async () => {
    const transaction = await store({ status: "SETTLED", settlementDate: "2027-01-01" });

    expect(await transactions.findById(transaction.id)).toEqual(transaction);
  });

  it("aplica os filtros com limites inclusivos e ordena por vencimento", async () => {
    const last = await store({ dueDate: "2027-01-31" });
    const first = await store({ dueDate: "2027-01-01" });
    await store({ dueDate: "2026-12-31" });
    await store({ dueDate: "2027-02-01" });
    await store({ dueDate: "2027-01-10", type: "INCOME" });
    await store({ dueDate: "2027-01-10", category: "outra" });
    const settled = await store({ status: "SETTLED", settlementDate: "2027-01-31" });
    await store({ status: "SETTLED", settlementDate: "2027-02-01" });

    expect(
      await transactions.list({
        type: "EXPENSE",
        status: "PENDING",
        category: "geral",
        dueFrom: "2027-01-01",
        dueTo: "2027-01-31",
      }),
    ).toEqual([first, last]);
    expect(await transactions.list({ settledFrom: "2027-01-31", settledTo: "2027-01-31" })).toEqual(
      [settled],
    );
  });

  it("aceita só uma de dez liquidações simultâneas", async () => {
    const { id } = await store();
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => transactionService.settle(id)),
    );

    expect(countFulfilled(results)).toBe(1);
    for (const result of results) {
      if (result.status === "rejected") expect(result.reason).toBeInstanceOf(ConflictError);
    }
  });

  it("não grava edição sobre uma transação liquidada depois da leitura (D29)", async () => {
    const transaction = await store();
    await transactionService.settle(transaction.id);

    expect(await transactions.saveDetails({ ...transaction, amountCents: 1 })).toBe(false);
    expect((await transactions.findById(transaction.id))?.amountCents).toBe(details.amountCents);
  });

  it.each([
    ["valor zero", { amountCents: 0 }],
    ["liquidada sem data", { status: "SETTLED" }],
    ["pendente com data de liquidação", { settlementDate: "2027-01-01" }],
  ] as const)("o banco recusa %s", async (_case, change) => {
    await expect(store(change)).rejects.toThrow();
    expect(await transactions.list()).toEqual([]);
  });
});

describe("recorrências no PostgreSQL", () => {
  it("não duplica em cinco gerações simultâneas do mesmo período", async () => {
    const { id } = await createRecurrence();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => recurrenceService.generate(id, "2027-01", "2027-12")),
    );

    expect(results.flatMap(({ created }) => created)).toHaveLength(12);
    expect(await transactions.list()).toHaveLength(12);
  });

  it("não recria uma ocorrência removida (D17)", async () => {
    const { id } = await createRecurrence();
    const { created } = await recurrenceService.generate(id, "2027-01", "2027-02");
    await transactionService.delete(created[0]!.id);

    const second = await recurrenceService.generate(id, "2027-01", "2027-02");

    expect(second).toEqual({ created: [], alreadyGeneratedMonths: ["2027-01", "2027-02"] });
    expect(await transactions.list()).toEqual([created[1]]);
  });

  it("mantém as transações ao remover a recorrência (D24)", async () => {
    const { id } = await createRecurrence();
    const { created } = await recurrenceService.generate(id, "2027-01", "2027-02");
    await recurrenceService.delete(id);

    expect(await recurrenceService.list()).toEqual([]);
    expect(await transactions.list()).toEqual(created);
  });
});
