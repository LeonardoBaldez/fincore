import { describe, expect, it } from "vitest";
import { buildCashFlow, parsePeriod } from "../../../src/domain/report/cash-flow.js";
import { ValidationError } from "../../../src/domain/shared/domain-error.js";
import {
  createTransaction,
  type Transaction,
} from "../../../src/domain/transaction/transaction.js";

const january = { from: "2027-01-01", to: "2027-01-31" };

function pending(type: "INCOME" | "EXPENSE", amountCents: number, dueDate: string, category = "x") {
  return createTransaction({ description: "Conta", category, type, amountCents, dueDate });
}

function settled(settlementDate: string, transaction: Transaction): Transaction {
  return { ...transaction, status: "SETTLED", settlementDate };
}

describe("fluxo de caixa", () => {
  it("reproduz o exemplo usado na decisão D12", () => {
    const { totals } = buildCashFlow(
      [
        settled("2027-01-10", pending("INCOME", 100_000, "2027-01-10")),
        settled("2027-01-10", pending("EXPENSE", 40_000, "2027-01-10")),
        pending("INCOME", 50_000, "2027-01-20"),
        pending("EXPENSE", 30_000, "2027-01-20"),
        pending("EXPENSE", 20_000, "2026-12-20"),
      ],
      january,
    );

    expect(totals).toEqual({
      settledIncomeCents: 100_000,
      settledExpenseCents: 40_000,
      realizedBalanceCents: 60_000,
      pendingIncomeCents: 50_000,
      pendingExpenseCents: 30_000,
      previousPendingIncomeCents: 0,
      previousPendingExpenseCents: 20_000,
      projectedBalanceCents: 60_000,
    });
  });

  it("conta a liquidada no mês da liquidação, não no do vencimento (D15)", () => {
    const paidLate = settled("2027-02-02", pending("EXPENSE", 100, "2027-01-30"));
    const february = { from: "2027-02-01", to: "2027-02-28" };

    expect(buildCashFlow([paidLate], january).totals.settledExpenseCents).toBe(0);
    expect(buildCashFlow([paidLate], february).totals.settledExpenseCents).toBe(100);
  });

  it("inclui o primeiro e o último dia do período e exclui os vizinhos", () => {
    const { totals } = buildCashFlow(
      [
        settled("2026-12-31", pending("INCOME", 1, "2027-01-15")),
        settled("2027-01-01", pending("INCOME", 10, "2027-01-15")),
        settled("2027-01-31", pending("INCOME", 100, "2027-01-15")),
        settled("2027-02-01", pending("INCOME", 1_000, "2027-01-15")),
        pending("EXPENSE", 1, "2026-12-31"),
        pending("EXPENSE", 10, "2027-01-01"),
        pending("EXPENSE", 100, "2027-01-31"),
        pending("EXPENSE", 1_000, "2027-02-01"),
      ],
      january,
    );

    expect(totals).toMatchObject({
      settledIncomeCents: 110,
      pendingExpenseCents: 110,
      previousPendingExpenseCents: 1,
      projectedBalanceCents: 110 - 111,
    });
  });

  it("ignora canceladas (D20)", () => {
    const canceled = { ...pending("EXPENSE", 100, "2027-01-10"), status: "CANCELED" } as const;
    const report = buildCashFlow([canceled], january);

    expect(report.totals.projectedBalanceCents).toBe(0);
    expect(report.byCategory).toEqual([]);
  });

  it("devolve zeros quando não há transações", () => {
    const { totals, byCategory } = buildCashFlow([], january);

    expect(Object.values(totals).every((amount) => amount === 0)).toBe(true);
    expect(byCategory).toEqual([]);
  });

  it("detalha por categoria em ordem alfabética, e a soma bate com o total", () => {
    const { totals, byCategory } = buildCashFlow(
      [
        settled("2027-01-05", pending("INCOME", 500, "2027-01-05", "vendas")),
        settled("2027-01-06", pending("EXPENSE", 33, "2027-01-06", "água")),
        pending("EXPENSE", 67, "2027-01-07", "água"),
        pending("EXPENSE", 9, "2026-11-07", "luz"),
        pending("EXPENSE", 5, "2027-02-07", "fora do período"),
      ],
      january,
    );

    expect(byCategory.map((item) => item.category)).toEqual(["água", "luz", "vendas"]);
    expect(byCategory[0]).toMatchObject({ settledExpenseCents: 33, pendingExpenseCents: 67 });
    expect(byCategory.reduce((sum, item) => sum + item.projectedBalanceCents, 0)).toBe(
      totals.projectedBalanceCents,
    );
  });

  it("soma centavos sem erro de arredondamento", () => {
    const items = Array.from({ length: 1_000 }, () =>
      settled("2027-01-10", pending("INCOME", 10, "2027-01-10")),
    );

    expect(buildCashFlow(items, january).totals.settledIncomeCents).toBe(10_000);
  });
});

describe("período", () => {
  it("aceita um único dia e recusa período invertido ou data inexistente", () => {
    expect(parsePeriod("2027-01-01", "2027-01-01")).toEqual({
      from: "2027-01-01",
      to: "2027-01-01",
    });
    expect(() => parsePeriod("2027-01-02", "2027-01-01")).toThrow(ValidationError);
    expect(() => parsePeriod("2027-02-01", "2027-02-29")).toThrow(ValidationError);
  });
});
