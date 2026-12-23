import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildTestApp, type TestApp } from "../support/build-test-app.js";

let app: TestApp;

beforeEach(async () => {
  ({ app } = await buildTestApp("2027-01-15"));
});

afterEach(async () => {
  await app.close();
});

async function create(change: object) {
  const response = await app.inject({
    method: "POST",
    url: "/transactions",
    payload: {
      description: "Conta",
      category: "geral",
      type: "EXPENSE",
      amountCents: 100,
      dueDate: "2027-01-20",
      ...change,
    },
  });
  return response.json<{ id: string }>().id;
}

const report = (query: string) => app.inject(`/reports/cash-flow?${query}`);

describe("GET /reports/cash-flow", () => {
  it("calcula os totais e declara a data usada em cada grupo", async () => {
    const sale = await create({ type: "INCOME", category: "vendas", amountCents: 1_000 });
    await app.inject({ method: "POST", url: `/transactions/${sale}/settle` });
    await create({ amountCents: 300 });
    const canceled = await create({ amountCents: 7 });
    await app.inject({ method: "POST", url: `/transactions/${canceled}/cancel` });

    const response = await report("from=2027-01-01&to=2027-01-31");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      from: "2027-01-01",
      to: "2027-01-31",
      dateBasis: { settled: "settlementDate", pending: "dueDate" },
      totals: {
        realizedBalanceCents: 1_000,
        pendingExpenseCents: 300,
        projectedBalanceCents: 700,
      },
      byCategory: [{ category: "geral" }, { category: "vendas" }],
    });
  });

  it("inclui pendente que vence antes do período, mesmo sem estar vencida hoje (D21)", async () => {
    await create({ dueDate: "2027-02-15", amountCents: 40 });

    const { totals } = (await report("from=2027-03-01&to=2027-03-31")).json();

    expect(totals).toMatchObject({ previousPendingExpenseCents: 40, projectedBalanceCents: -40 });
  });

  it("filtra por categoria, ignorando maiúsculas e espaços", async () => {
    await create({ category: "Aluguel", amountCents: 5 });
    await create({ category: "luz", amountCents: 9 });

    const body = (
      await report(`from=2027-01-01&to=2027-01-31&category=${encodeURIComponent(" ALUGUEL ")}`)
    ).json();

    expect(body.totals.pendingExpenseCents).toBe(5);
    expect(body.byCategory).toHaveLength(1);
  });

  it.each([
    ["sem período", ""],
    ["período invertido", "from=2027-02-01&to=2027-01-01"],
    ["data inexistente", "from=2027-02-01&to=2027-02-30"],
  ])("recusa %s", async (_case, query) => {
    const response = await report(query);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
  });
});

describe("GET /reports/cash-flow.csv", () => {
  it("exporta as categorias e o total no formato do Excel em português", async () => {
    await create({ category: "=soma(a1)", amountCents: 5 });
    await create({ category: 'a;"b"', amountCents: 123_456 });

    const response = await app.inject("/reports/cash-flow.csv?from=2027-01-01&to=2027-01-31");
    const lines = response.body.split("\r\n");

    expect(response.headers["content-type"]).toBe("text/csv; charset=utf-8");
    expect(response.headers["content-disposition"]).toContain(
      "fluxo-de-caixa-2027-01-01-a-2027-01-31.csv",
    );
    expect(lines[0]).toMatch(/^\uFEFFCategoria;Receitas liquidadas;.*;Saldo projetado$/);
    expect(lines.slice(1)).toEqual(
      expect.arrayContaining([
        "'=soma(a1);0,00;0,00;0,00;0,00;0,05;0,00;0,00;-0,05",
        '"a;""b""";0,00;0,00;0,00;0,00;1234,56;0,00;0,00;-1234,56',
      ]),
    );
    expect(lines.at(-2)).toBe("Total;0,00;0,00;0,00;0,00;1234,61;0,00;0,00;-1234,61");
  });

  it("recusa período inválido", async () => {
    const response = await app.inject("/reports/cash-flow.csv?from=2027-02-01&to=2027-01-01");

    expect(response.statusCode).toBe(400);
  });
});
