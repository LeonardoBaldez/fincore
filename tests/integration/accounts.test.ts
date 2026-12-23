import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../../src/app.js";
import { createTransaction, type Transaction } from "../../src/domain/transaction/transaction.js";
import { InMemoryTransactionRepository } from "../support/in-memory-transaction-repository.js";

const TODAY = "2027-01-15";
let app: Awaited<ReturnType<typeof buildApp>>;
let repository: InMemoryTransactionRepository;

beforeEach(async () => {
  repository = new InMemoryTransactionRepository();
  app = await buildApp({ transactionRepository: repository, today: () => TODAY });
});

afterEach(async () => {
  await app.close();
});

async function store(change: Partial<Transaction> = {}) {
  const base = createTransaction({
    description: "Conta",
    category: "geral",
    type: "EXPENSE",
    amountCents: 100,
    dueDate: "2027-01-20",
  });
  const transaction = { ...base, ...change };
  await repository.create(transaction);
  return transaction;
}

const settle = (id: string, payload?: object) =>
  app.inject({ method: "POST", url: `/transactions/${id}/settle`, ...(payload && { payload }) });

async function getAccounts(query: string) {
  const response = await app.inject({ method: "GET", url: `/accounts?${query}` });
  return response.json<{
    referenceDate: string;
    payable: { totalCents: number; items: Transaction[] };
    receivable: { totalCents: number; items: Transaction[] };
  }>();
}

describe("POST /transactions/:id/settle", () => {
  it("liquida com a data de hoje quando ela não é informada (D9)", async () => {
    const { id } = await store();
    const response = await settle(id);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: "SETTLED", settlementDate: TODAY });
  });

  it("liquida com a data informada", async () => {
    const { id } = await store();

    expect((await settle(id, { settlementDate: "2027-01-10" })).json()).toMatchObject({
      settlementDate: "2027-01-10",
    });
  });

  it("impede liquidar duas vezes e preserva a primeira data", async () => {
    const { id } = await store();
    await settle(id, { settlementDate: "2027-01-10" });
    const second = await settle(id, { settlementDate: "2027-01-12" });

    expect(second.statusCode).toBe(409);
    expect((await repository.findById(id))?.settlementDate).toBe("2027-01-10");
  });

  it("impede liquidação dupla simultânea", async () => {
    const { id } = await store();
    vi.spyOn(repository, "saveStatus").mockResolvedValueOnce(false);

    expect((await settle(id)).statusCode).toBe(409);
  });

  it("recusa data futura e mantém a conta pendente", async () => {
    const { id } = await store();

    expect((await settle(id, { settlementDate: "2027-01-16" })).statusCode).toBe(400);
    expect((await repository.findById(id))?.status).toBe("PENDING");
  });

  it("recusa conta cancelada e ID inexistente", async () => {
    const { id } = await store({ status: "CANCELED" });

    expect((await settle(id)).statusCode).toBe(409);
    expect((await settle("00000000-0000-4000-8000-000000000000")).statusCode).toBe(404);
  });
});

describe("GET /accounts", () => {
  beforeEach(async () => {
    await store({ description: "vencida", dueDate: "2027-01-14", amountCents: 1 });
    await store({ description: "vence hoje", dueDate: TODAY, amountCents: 10 });
    await store({ description: "futura", dueDate: "2027-02-01", amountCents: 100 });
    await store({ description: "a receber", type: "INCOME", amountCents: 1_000 });
    await store({ description: "paga", status: "SETTLED", settlementDate: TODAY, amountCents: 7 });
    await store({ description: "cancelada", status: "CANCELED", dueDate: "2027-01-01" });
  });

  it("pendentes: só as que ainda não venceram, separadas por tipo e com totais (D30)", async () => {
    const accounts = await getAccounts("situation=PENDING");

    expect(accounts.referenceDate).toBe(TODAY);
    expect(accounts.payable.items.map((item) => item.description)).toEqual([
      "vence hoje",
      "futura",
    ]);
    expect(accounts.payable.totalCents).toBe(110);
    expect(accounts.receivable).toMatchObject({ totalCents: 1_000, items: [{ type: "INCOME" }] });
  });

  it("vencidas: só pendentes com vencimento anterior à data de referência", async () => {
    const accounts = await getAccounts("situation=OVERDUE");

    expect(accounts.payable.items.map((item) => item.description)).toEqual(["vencida"]);
    expect(accounts.payable.totalCents).toBe(1);
    expect(accounts.receivable).toEqual({ totalCents: 0, items: [] });
  });

  it("vencidas em outra data de referência (D31)", async () => {
    const accounts = await getAccounts("situation=OVERDUE&referenceDate=2027-02-02");

    expect(accounts.payable.totalCents).toBe(111);
    expect(accounts.receivable.totalCents).toBe(1_000);
  });

  it("liquidadas", async () => {
    const accounts = await getAccounts("situation=SETTLED");

    expect(accounts.payable).toMatchObject({ totalCents: 7, items: [{ description: "paga" }] });
  });

  it.each(["", "situation=CANCELED", "situation=OVERDUE&referenceDate=2027-02-30"])(
    "recusa consulta inválida: '%s'",
    async (query) => {
      const response = await app.inject({ method: "GET", url: `/accounts?${query}` });

      expect(response.statusCode).toBe(400);
    },
  );
});

describe("GET /transactions com filtros", () => {
  it("combina tipo, status, categoria e vencimento", async () => {
    const wanted = await store({ category: "aluguel", dueDate: "2027-01-31" });
    await store({ category: "aluguel", dueDate: "2027-02-01" });
    await store({ category: "aluguel", dueDate: "2027-01-31", type: "INCOME" });
    await store({ category: "aluguel", dueDate: "2027-01-31", status: "CANCELED" });
    await store({ dueDate: "2027-01-31" });

    const response = await app.inject({
      method: "GET",
      url: "/transactions",
      query: {
        type: "EXPENSE",
        status: "PENDING",
        category: " Aluguel ",
        dueFrom: "2027-01-31",
        dueTo: "2027-01-31",
      },
    });

    expect(response.json()).toEqual([wanted]);
  });
});
