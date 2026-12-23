import { describe, expect, it } from "vitest";
import { ConflictError, ValidationError } from "../../../src/domain/shared/domain-error.js";
import {
  cancelTransaction,
  createTransaction,
  editTransaction,
  isOverdue,
  settleTransaction,
  type Transaction,
} from "../../../src/domain/transaction/transaction.js";

const input = {
  description: "Aluguel do escritório",
  category: "aluguel",
  type: "EXPENSE",
  amountCents: 150_000,
  dueDate: "2027-01-10",
} as const;

const pending = (): Transaction => createTransaction(input);
const settled = (): Transaction => ({
  ...pending(),
  status: "SETTLED",
  settlementDate: "2027-01-09",
});
const canceled = (): Transaction => ({ ...pending(), status: "CANCELED" });

describe("cadastrar", () => {
  it("nasce pendente e sem data de liquidação (D25)", () => {
    expect(createTransaction(input)).toEqual({
      ...input,
      id: expect.any(String),
      status: "PENDING",
      settlementDate: null,
    });
  });

  it("gera um ID diferente para cada transação", () => {
    expect(pending().id).not.toBe(pending().id);
  });

  it.each([1, 2_147_483_647])("aceita o valor limite de %i centavos", (amountCents) => {
    expect(createTransaction({ ...input, amountCents }).amountCents).toBe(amountCents);
  });

  it.each([
    ["zero", 0],
    ["negativo", -1],
    ["fração de centavo", 10.5],
    ["não numérico", Number.NaN],
    ["acima do teto (D6)", 2_147_483_648],
  ])("recusa valor %s", (_case, amountCents) => {
    expect(() => createTransaction({ ...input, amountCents })).toThrow(ValidationError);
  });

  it("aceita vencimento no passado (D26)", () => {
    const transaction = createTransaction({ ...input, dueDate: "2020-01-01" });

    expect(transaction).toMatchObject({ dueDate: "2020-01-01", status: "PENDING" });
  });

  it("recusa vencimento inexistente", () => {
    expect(() => createTransaction({ ...input, dueDate: "2027-02-30" })).toThrow(ValidationError);
  });

  it("normaliza a categoria em minúsculas e sem espaços sobrando (D13)", () => {
    const transaction = createTransaction({ ...input, category: "  Material   de Escritório " });

    expect(transaction.category).toBe("material de escritório");
  });

  it("remove espaços das pontas da descrição e preserva maiúsculas", () => {
    const transaction = createTransaction({ ...input, description: "  Conta de Luz " });

    expect(transaction.description).toBe("Conta de Luz");
  });

  it("aceita os tamanhos máximos de texto (D28)", () => {
    const texts = { description: "a".repeat(200), category: "b".repeat(50) };

    expect(createTransaction({ ...input, ...texts })).toMatchObject(texts);
  });

  it.each([
    ["descrição vazia", { description: "" }],
    ["descrição só com espaços", { description: "   " }],
    ["descrição com 201 caracteres", { description: "a".repeat(201) }],
    ["categoria vazia", { category: "" }],
    ["categoria só com espaços", { category: "   " }],
    ["categoria com 51 caracteres", { category: "b".repeat(51) }],
  ])("recusa %s (D28)", (_case, change) => {
    expect(() => createTransaction({ ...input, ...change })).toThrow(ValidationError);
  });
});

describe("editar", () => {
  it("altera os campos informados e mantém os demais", () => {
    const original = pending();

    expect(editTransaction(original, { amountCents: 160_000 })).toEqual({
      ...original,
      amountCents: 160_000,
    });
  });

  it("altera todos os campos editáveis", () => {
    const changes = {
      description: "Venda de licença",
      category: "vendas",
      type: "INCOME",
      amountCents: 99,
      dueDate: "2020-03-05",
    } as const;

    expect(editTransaction(pending(), changes)).toMatchObject(changes);
  });

  it("recusa editar transação liquidada (D29)", () => {
    expect(() => editTransaction(settled(), { description: "Corrigida" })).toThrow(ConflictError);
  });

  it("edita transação cancelada sem mudar o status (D29)", () => {
    const original = canceled();

    expect(editTransaction(original, { description: "Corrigida" })).toEqual({
      ...original,
      description: "Corrigida",
    });
  });

  it("aplica as mesmas validações do cadastro", () => {
    expect(() => editTransaction(pending(), { amountCents: 0 })).toThrow(ValidationError);
    expect(() => editTransaction(pending(), { description: " " })).toThrow(ValidationError);
    expect(() => editTransaction(pending(), { dueDate: "2027-02-30" })).toThrow(ValidationError);
    expect(editTransaction(pending(), { category: " ÁGUA " }).category).toBe("água");
  });

  it("não modifica a transação original", () => {
    const original = pending();
    const copy = { ...original };

    editTransaction(original, { amountCents: 1 });

    expect(original).toEqual(copy);
  });
});

describe("cancelar", () => {
  it("muda pendente para cancelada, sem data de liquidação", () => {
    const original = pending();

    expect(cancelTransaction(original)).toEqual({ ...original, status: "CANCELED" });
  });

  it("cancela pendente com vencimento no passado", () => {
    const overdue = createTransaction({ ...input, dueDate: "2020-01-01" });

    expect(cancelTransaction(overdue).status).toBe("CANCELED");
  });

  it.each([
    ["liquidada", settled],
    ["já cancelada", canceled],
  ])("recusa transação %s (D8)", (_case, build) => {
    expect(() => cancelTransaction(build())).toThrow(ConflictError);
  });
});

describe("liquidar", () => {
  const today = "2027-01-15";

  it.each([
    ["hoje", today],
    ["antes do vencimento", "2027-01-05"],
    ["depois do vencimento", "2027-01-12"],
  ])("aceita data de liquidação %s", (_case, settlementDate) => {
    const original = pending();

    expect(settleTransaction(original, settlementDate, today)).toEqual({
      ...original,
      status: "SETTLED",
      settlementDate,
    });
  });

  it("recusa data futura (D9)", () => {
    expect(() => settleTransaction(pending(), "2027-01-16", today)).toThrow(ValidationError);
  });

  it("recusa data inexistente", () => {
    expect(() => settleTransaction(pending(), "2026-02-30", today)).toThrow(ValidationError);
  });

  it.each([
    ["já liquidada", settled],
    ["cancelada", canceled],
  ])("recusa transação %s (D8)", (_case, build) => {
    expect(() => settleTransaction(build(), today, today)).toThrow(ConflictError);
  });
});

describe("vencida (D7)", () => {
  it.each([
    ["véspera do vencimento", "2027-01-09", false],
    ["dia do vencimento", "2027-01-10", false],
    ["dia seguinte ao vencimento", "2027-01-11", true],
  ])("pendente: %s", (_case, referenceDate, expected) => {
    expect(isOverdue(pending(), referenceDate)).toBe(expected);
  });

  it("liquidada e cancelada nunca estão vencidas", () => {
    expect(isOverdue(settled(), "2030-01-01")).toBe(false);
    expect(isOverdue(canceled(), "2030-01-01")).toBe(false);
  });
});
