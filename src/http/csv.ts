import type { CashFlow, CashFlowTotals } from "../domain/report/cash-flow.js";

const COLUMNS: [keyof CashFlowTotals, string][] = [
  ["settledIncomeCents", "Receitas liquidadas"],
  ["settledExpenseCents", "Despesas liquidadas"],
  ["realizedBalanceCents", "Saldo realizado"],
  ["pendingIncomeCents", "Receitas pendentes no período"],
  ["pendingExpenseCents", "Despesas pendentes no período"],
  ["previousPendingIncomeCents", "Receitas pendentes anteriores"],
  ["previousPendingExpenseCents", "Despesas pendentes anteriores"],
  ["projectedBalanceCents", "Saldo projetado"],
];

/** O BOM, o ponto e vírgula e a vírgula decimal fazem o Excel em português abrir certo. */
export function cashFlowToCsv({ byCategory, totals }: CashFlow) {
  const header = ["Categoria", ...COLUMNS.map(([, title]) => title)];
  const rows = [...byCategory, { category: "Total", ...totals }].map((row) => [
    escapeText(row.category),
    ...COLUMNS.map(([key]) => formatAmount(row[key])),
  ]);
  return `\uFEFF${[header, ...rows].map((cells) => cells.join(";")).join("\r\n")}\r\n`;
}

/** Só com inteiros, para não passar por número decimal. */
function formatAmount(cents: number) {
  const digits = String(Math.abs(cents)).padStart(3, "0");
  return `${cents < 0 ? "-" : ""}${digits.slice(0, -2)},${digits.slice(-2)}`;
}

/** O apóstrofo impede que a planilha execute como fórmula um texto digitado pelo usuário. */
function escapeText(text: string) {
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[;"\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
