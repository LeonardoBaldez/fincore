import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Recurrence } from "../../src/domain/recurrence/recurrence.js";
import type { Transaction } from "../../src/domain/transaction/transaction.js";
import { buildTestApp, type TestApp } from "../support/build-test-app.js";
import type { InMemoryTransactionRepository } from "../support/in-memory-transaction-repository.js";

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const body = {
  description: "Aluguel",
  category: "aluguel",
  type: "EXPENSE",
  amountCents: 150_000,
  dayOfMonth: 31,
  startDate: "2027-01-01",
} as const;

let app: TestApp;
let transactions: InMemoryTransactionRepository;
let recurrence: Recurrence;

beforeEach(async () => {
  ({ app, transactions } = await buildTestApp());
  const response = await app.inject({ method: "POST", url: "/recurrences", payload: body });
  expect(response.statusCode).toBe(201);
  recurrence = response.json();
});

afterEach(async () => {
  await app.close();
});

const url = (id = recurrence.id) => `/recurrences/${id}`;

async function generate(from: string, to: string, id?: string) {
  const response = await app.inject({
    method: "POST",
    url: `${url(id)}/occurrences`,
    payload: { from, to },
  });
  return {
    statusCode: response.statusCode,
    ...response.json<{ created: Transaction[]; alreadyGeneratedMonths: string[] }>(),
  };
}

describe("cadastro de recorrências", () => {
  it("cadastra, consulta, lista, edita e remove", async () => {
    expect(recurrence).toEqual({ ...body, id: expect.any(String) });
    expect((await app.inject(url())).json()).toEqual(recurrence);
    expect((await app.inject("/recurrences")).json()).toEqual([recurrence]);

    const edited = await app.inject({ method: "PATCH", url: url(), payload: { dayOfMonth: 5 } });
    expect(edited.json()).toEqual({ ...recurrence, dayOfMonth: 5 });

    expect((await app.inject({ method: "DELETE", url: url() })).statusCode).toBe(204);
    expect((await app.inject(url())).statusCode).toBe(404);
  });

  it.each([{ dayOfMonth: 32 }, { amountCents: 0 }, { startDate: "2027-02-30" }, { foo: 1 }, {}])(
    "recusa edição inválida: %j",
    async (payload) => {
      const response = await app.inject({ method: "PATCH", url: url(), payload });

      expect(response.statusCode).toBe(400);
    },
  );
});

describe("geração de ocorrências", () => {
  it("gera uma transação pendente por mês", async () => {
    const { statusCode, created } = await generate("2027-01", "2027-03");

    expect(statusCode).toBe(200);
    expect(created.map((item) => item.dueDate)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(await transactions.list()).toEqual(created);
  });

  it("não duplica ao repetir a geração", async () => {
    await generate("2027-01", "2027-03");
    const second = await generate("2027-01", "2027-03");

    expect(second.created).toEqual([]);
    expect(second.alreadyGeneratedMonths).toEqual(["2027-01", "2027-02", "2027-03"]);
    expect(await transactions.list()).toHaveLength(3);
  });

  it("completa só os meses que faltam em períodos sobrepostos", async () => {
    await generate("2027-01", "2027-03");
    const { created, alreadyGeneratedMonths } = await generate("2027-02", "2027-05");

    expect(created.map((item) => item.dueDate)).toEqual(["2027-04-30", "2027-05-31"]);
    expect(alreadyGeneratedMonths).toEqual(["2027-02", "2027-03"]);
  });

  it("não duplica se o vencimento da ocorrência for alterado (D11)", async () => {
    const { created } = await generate("2027-01", "2027-01");
    await app.inject({
      method: "PATCH",
      url: `/transactions/${created[0]?.id}`,
      payload: { dueDate: "2027-02-05" },
    });

    expect((await generate("2027-01", "2027-01")).created).toEqual([]);
  });

  it("não recria uma ocorrência removida (D17)", async () => {
    const { created } = await generate("2027-01", "2027-02");
    await app.inject({ method: "DELETE", url: `/transactions/${created[0]?.id}` });

    expect((await generate("2027-01", "2027-02")).created).toEqual([]);
    expect(await transactions.list()).toHaveLength(1);
  });

  it("aplica a edição só às próximas gerações (D24)", async () => {
    await generate("2027-01", "2027-01");
    await app.inject({ method: "PATCH", url: url(), payload: { amountCents: 200_000 } });
    await generate("2027-01", "2027-02");

    expect((await transactions.list()).map((item) => item.amountCents)).toEqual([150_000, 200_000]);
  });

  it("mantém as transações geradas ao remover a recorrência (D24)", async () => {
    const { created } = await generate("2027-01", "2027-02");
    await app.inject({ method: "DELETE", url: url() });

    expect(await transactions.list()).toEqual(created);
  });

  it.each([
    ["mais de 12 meses", "2027-01", "2028-01"],
    ["período invertido", "2027-02", "2027-01"],
    ["mês inválido", "2027-13", "2027-13"],
  ])("recusa %s sem gerar nada", async (_case, from, to) => {
    expect((await generate(from, to)).statusCode).toBe(400);
    expect(await transactions.list()).toEqual([]);
  });

  it("responde 404 para recorrência inexistente", async () => {
    expect((await generate("2027-01", "2027-01", UNKNOWN_ID)).statusCode).toBe(404);
  });
});
