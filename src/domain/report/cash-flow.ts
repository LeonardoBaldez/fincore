import { parseCalendarDate, type CalendarDate } from "../shared/calendar-date.js";
import { ValidationError } from "../shared/domain-error.js";
import type { Transaction } from "../transaction/transaction.js";

/** Intervalo com as duas pontas incluídas. */
export interface Period {
  from: CalendarDate;
  to: CalendarDate;
}

export interface CashFlowTotals {
  /** Liquidadas no período, pela data de liquidação. */
  settledIncomeCents: number;
  settledExpenseCents: number;
  /** Receitas liquidadas menos despesas liquidadas. */
  realizedBalanceCents: number;
  /** Pendentes com vencimento dentro do período. */
  pendingIncomeCents: number;
  pendingExpenseCents: number;
  /** Pendentes com vencimento anterior ao período: continuam sendo compromissos. */
  previousPendingIncomeCents: number;
  previousPendingExpenseCents: number;
  /** Saldo realizado mais todos os pendentes com vencimento até o fim do período. */
  projectedBalanceCents: number;
}

export interface CashFlow extends Period {
  totals: CashFlowTotals;
  byCategory: (CashFlowTotals & { category: string })[];
}

export function parsePeriod(from: string, to: string): Period {
  if (parseCalendarDate(from) > parseCalendarDate(to)) {
    throw new ValidationError("A data final não pode ser anterior à inicial.");
  }
  return { from, to };
}

/** Transações fora do período ou canceladas não entram em nenhum total. */
export function buildCashFlow(transactions: Transaction[], period: Period): CashFlow {
  const byCategory = [...Map.groupBy(transactions, (item) => item.category)]
    .map(([category, items]) => ({ category, ...sumTotals(items, period) }))
    .filter(hasMovement)
    .sort((a, b) => a.category.localeCompare(b.category, "pt-BR"));
  return { ...period, totals: sumTotals(transactions, period), byCategory };
}

function sumTotals(transactions: Transaction[], { from, to }: Period): CashFlowTotals {
  const settled = transactions.filter(
    ({ settlementDate }) =>
      settlementDate !== null && settlementDate >= from && settlementDate <= to,
  );
  const pending = transactions.filter(
    ({ status, dueDate }) => status === "PENDING" && dueDate <= to,
  );
  const inPeriod = pending.filter(({ dueDate }) => dueDate >= from);
  const previous = pending.filter(({ dueDate }) => dueDate < from);

  const realizedBalanceCents = sum(settled, "INCOME") - sum(settled, "EXPENSE");
  return {
    settledIncomeCents: sum(settled, "INCOME"),
    settledExpenseCents: sum(settled, "EXPENSE"),
    realizedBalanceCents,
    pendingIncomeCents: sum(inPeriod, "INCOME"),
    pendingExpenseCents: sum(inPeriod, "EXPENSE"),
    previousPendingIncomeCents: sum(previous, "INCOME"),
    previousPendingExpenseCents: sum(previous, "EXPENSE"),
    projectedBalanceCents: realizedBalanceCents + sum(pending, "INCOME") - sum(pending, "EXPENSE"),
  };
}

function sum(transactions: Transaction[], type: Transaction["type"]) {
  return transactions
    .filter((item) => item.type === type)
    .reduce((total, item) => total + item.amountCents, 0);
}

function hasMovement(totals: CashFlowTotals) {
  return [
    totals.settledIncomeCents,
    totals.settledExpenseCents,
    totals.pendingIncomeCents,
    totals.pendingExpenseCents,
    totals.previousPendingIncomeCents,
    totals.previousPendingExpenseCents,
  ].some((amount) => amount > 0);
}
