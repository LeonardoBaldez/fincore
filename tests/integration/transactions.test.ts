import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../../src/app.js";
import { createTransaction } from "../../src/domain/transaction/transaction.js";
import { InMemoryTransactionRepository } from "../support/in-memory-transaction-repository.js";

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const body = {
  description: "Aluguel do escritório",
  category: "Aluguel",
  type: "EXPENSE",
  amountCents: 150_000,
  dueDate: "2027-01-10",
} as const;

let app: Awaited<ReturnType<typeof buildApp>>;
let repository: InMemoryTransactionRepository;

beforeEach(async () => {
  repository = new InMemoryTransactionRepository();
  app = await buildApp({ transactionRepository: repository });
});

afterEach(async () => {
  await app.close();
});

const post = (payload: object) => app.inject({ method: "POST", url: "/transactions", payload });
const get = (id: string) => app.inject({ method: "GET", url: `/transactions/${id}` });
const patch = (id: string, payload: object) =>
  app.inject({ method: "PATCH", url: `/transactions/${id}`, payload });
const remove = (id: string) => app.inject({ method: "DELETE", url: `/transactions/${id}` });
const cancel = (id: string) => app.inject({ method: "POST", url: `/transactions/${id}/cancel` });

async function createPending(change: object = {}) {
  const response = await post({ ...body, ...change });
  return response.json<{ id: string }>();
}

async function storeSettled() {
  const transaction = {
    ...createTransaction(body),
    status: "SETTLED",
    settlementDate: "2027-01-09",
  } as const;
  await repository.create(transaction);
  return transaction;
}

function expectError(
  response: { statusCode: number; json: () => unknown },
  statusCode: number,
  code: string,
) {
  expect(response.statusCode).toBe(statusCode);
  expect(response.json()).toMatchObject({ error: { code, message: expect.any(String) } });
}

describe("POST /transactions", () => {
  it("cadastra e devolve a transação pendente", async () => {
    const response = await post(body);

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      ...body,
      id: expect.any(String),
      category: "aluguel",
      status: "PENDING",
      settlementDate: null,
    });
  });

  it.each([
    ["valor zero", { amountCents: 0 }],
    ["valor negativo", { amountCents: -100 }],
    ["valor com fração", { amountCents: 10.5 }],
    ["valor em texto", { amountCents: "1050" }],
    ["tipo desconhecido", { type: "TRANSFER" }],
    ["data inexistente", { dueDate: "2027-02-30" }],
    ["descrição só com espaços", { description: "   " }],
    ["categoria ausente", { category: undefined }],
    ["status enviado pelo cliente", { status: "SETTLED" }],
    ["data de liquidação enviada pelo cliente", { settlementDate: "2027-01-09" }],
  ])("recusa %s e não grava nada", async (_case, change) => {
    expectError(await post({ ...body, ...change }), 400, "VALIDATION_ERROR");
    expect(await repository.list()).toEqual([]);
  });

  it("responde JSON malformado no mesmo formato de erro", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/transactions",
      headers: { "content-type": "application/json" },
      payload: "{ inválido",
    });

    expectError(response, 400, "VALIDATION_ERROR");
  });
});

describe("GET /transactions", () => {
  it("devolve lista vazia quando não há transações", async () => {
    const response = await app.inject({ method: "GET", url: "/transactions" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it("lista por ordem de vencimento", async () => {
    await createPending({ dueDate: "2027-03-01" });
    await createPending({ dueDate: "2027-01-01" });
    await createPending({ dueDate: "2027-02-01" });

    const response = await app.inject({ method: "GET", url: "/transactions" });

    expect(response.json<{ dueDate: string }[]>().map((item) => item.dueDate)).toEqual([
      "2027-01-01",
      "2027-02-01",
      "2027-03-01",
    ]);
  });
});

describe("GET /transactions/:id", () => {
  it("devolve a transação", async () => {
    const created = await createPending();
    const response = await get(created.id);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(created);
  });

  it("responde 404 para ID inexistente e 400 para ID inválido", async () => {
    expectError(await get(UNKNOWN_ID), 404, "NOT_FOUND");
    expectError(await get("abc"), 400, "VALIDATION_ERROR");
  });
});

describe("PATCH /transactions/:id", () => {
  it("altera só os campos enviados e persiste", async () => {
    const created = await createPending();
    const response = await patch(created.id, { amountCents: 160_000 });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...created, amountCents: 160_000 });
    expect((await get(created.id)).json()).toEqual(response.json());
  });

  it("recusa editar uma liquidada e a mantém intacta (D29)", async () => {
    const settled = await storeSettled();

    expectError(await patch(settled.id, { description: "Corrigida" }), 409, "CONFLICT");
    expect(await repository.findById(settled.id)).toEqual(settled);
  });

  it("recusa se a transação for liquidada entre a leitura e a gravação", async () => {
    const created = await createPending();
    vi.spyOn(repository, "saveDetails").mockResolvedValueOnce(false);

    expectError(await patch(created.id, { amountCents: 1 }), 409, "CONFLICT");
  });

  it.each([
    ["status", { status: "SETTLED" }],
    ["data de liquidação (D18)", { settlementDate: "2027-01-09" }],
    ["campo desconhecido", { foo: 1 }],
    ["corpo vazio", {}],
    ["valor inválido", { amountCents: 0 }],
  ])("recusa %s e mantém a transação", async (_case, payload) => {
    const created = await createPending();

    expectError(await patch(created.id, payload), 400, "VALIDATION_ERROR");
    expect((await get(created.id)).json()).toEqual(created);
  });

  it("responde 404 para ID inexistente", async () => {
    expectError(await patch(UNKNOWN_ID, { amountCents: 1 }), 404, "NOT_FOUND");
  });
});

describe("POST /transactions/:id/cancel", () => {
  it("cancela uma pendente e persiste", async () => {
    const created = await createPending();
    const response = await cancel(created.id);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...created, status: "CANCELED" });
    expect((await get(created.id)).json()).toEqual(response.json());
  });

  it("recusa cancelar duas vezes", async () => {
    const created = await createPending();
    await cancel(created.id);

    expectError(await cancel(created.id), 409, "CONFLICT");
  });

  it("recusa cancelar uma liquidada e a mantém intacta", async () => {
    const settled = await storeSettled();

    expectError(await cancel(settled.id), 409, "CONFLICT");
    expect(await repository.findById(settled.id)).toEqual(settled);
  });

  it("recusa se o status mudar entre a leitura e a gravação", async () => {
    const created = await createPending();
    vi.spyOn(repository, "saveStatus").mockResolvedValueOnce(false);

    expectError(await cancel(created.id), 409, "CONFLICT");
  });

  it("responde 404 para ID inexistente", async () => {
    expectError(await cancel(UNKNOWN_ID), 404, "NOT_FOUND");
  });
});

describe("DELETE /transactions/:id", () => {
  it("remove uma pendente", async () => {
    const created = await createPending();

    expect((await remove(created.id)).statusCode).toBe(204);
    expectError(await get(created.id), 404, "NOT_FOUND");
  });

  it("remove uma liquidada (D16)", async () => {
    const settled = await storeSettled();

    expect((await remove(settled.id)).statusCode).toBe(204);
    expect(await repository.findById(settled.id)).toBeNull();
  });

  it("responde 404 para ID inexistente", async () => {
    expectError(await remove(UNKNOWN_ID), 404, "NOT_FOUND");
  });
});

describe("rota inexistente", () => {
  it("responde 404 no mesmo formato de erro", async () => {
    expectError(await app.inject({ method: "GET", url: "/nada" }), 404, "NOT_FOUND");
  });
});
