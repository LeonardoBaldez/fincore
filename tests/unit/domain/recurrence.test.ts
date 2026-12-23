import { describe, expect, it } from "vitest";
import {
  createRecurrence,
  editRecurrence,
  planOccurrences,
} from "../../../src/domain/recurrence/recurrence.js";
import { ValidationError } from "../../../src/domain/shared/domain-error.js";

const input = {
  description: "Aluguel",
  category: "Aluguel",
  type: "EXPENSE",
  amountCents: 150_000,
  dayOfMonth: 31,
  startDate: "2027-01-01",
} as const;

function dueDates(change: object, from: string, to: string) {
  const recurrence = createRecurrence({ ...input, ...change });
  return planOccurrences(recurrence, from, to).map(({ transaction }) => transaction.dueDate);
}

describe("cadastrar e editar recorrência", () => {
  it("normaliza os campos como em uma transação", () => {
    expect(createRecurrence(input)).toEqual({
      ...input,
      id: expect.any(String),
      category: "aluguel",
    });
  });

  it.each([0, 32, 1.5])("recusa dia %s", (dayOfMonth) => {
    expect(() => createRecurrence({ ...input, dayOfMonth })).toThrow(ValidationError);
  });

  it("recusa valor zero e data de início inexistente", () => {
    expect(() => createRecurrence({ ...input, amountCents: 0 })).toThrow(ValidationError);
    expect(() => createRecurrence({ ...input, startDate: "2027-02-30" })).toThrow(ValidationError);
  });

  it("edita só os campos informados", () => {
    const original = createRecurrence(input);

    expect(editRecurrence(original, { amountCents: 1 })).toEqual({ ...original, amountCents: 1 });
  });
});

describe("planejar ocorrências", () => {
  it("usa o último dia em meses curtos e volta ao dia original (D10)", () => {
    expect(dueDates({}, "2027-01", "2027-05")).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
    ]);
  });

  it("usa 29 de fevereiro em ano bissexto", () => {
    expect(dueDates({}, "2028-02", "2028-02")).toEqual(["2028-02-29"]);
    expect(dueDates({ dayOfMonth: 30 }, "2028-02", "2028-03")).toEqual([
      "2028-02-29",
      "2028-03-30",
    ]);
  });

  it("atravessa a virada do ano", () => {
    expect(dueDates({ dayOfMonth: 5 }, "2027-11", "2028-02")).toEqual([
      "2027-11-05",
      "2027-12-05",
      "2028-01-05",
      "2028-02-05",
    ]);
  });

  it("não gera vencimento anterior à data de início (D34)", () => {
    const change = { dayOfMonth: 10, startDate: "2027-01-15" };

    expect(dueDates(change, "2027-01", "2027-02")).toEqual(["2027-02-10"]);
  });

  it("gera quando o vencimento cai na própria data de início", () => {
    const change = { dayOfMonth: 15, startDate: "2027-01-15" };

    expect(dueDates(change, "2027-01", "2027-01")).toEqual(["2027-01-15"]);
  });

  it("não gera nada para um período anterior ao início", () => {
    expect(dueDates({}, "2026-01", "2026-12")).toEqual([]);
  });

  it("cria transações pendentes com os dados da recorrência e o mês de competência", () => {
    const [occurrence] = planOccurrences(createRecurrence(input), "2027-02", "2027-02");

    expect(occurrence).toEqual({
      competence: "2027-02",
      transaction: {
        id: expect.any(String),
        description: "Aluguel",
        category: "aluguel",
        type: "EXPENSE",
        amountCents: 150_000,
        dueDate: "2027-02-28",
        status: "PENDING",
        settlementDate: null,
      },
    });
  });

  it("aceita 12 meses e recusa 13 (D23)", () => {
    expect(dueDates({}, "2027-01", "2027-12")).toHaveLength(12);
    expect(() => dueDates({}, "2027-01", "2028-01")).toThrow(ValidationError);
  });

  it.each([
    ["período invertido", "2027-02", "2027-01"],
    ["mês 13", "2027-13", "2027-13"],
    ["data completa", "2027-01-01", "2027-02-01"],
  ])("recusa %s", (_case, from, to) => {
    expect(() => dueDates({}, from, to)).toThrow(ValidationError);
  });
});
