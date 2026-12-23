const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const money = (cents) => currency.format(cents / 100);

export const date = (value) => value.split("-").reverse().join("/");

export const month = (value) => value.split("-").reverse().join("/");

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Converte "1.234,56" em 123456 sem passar por número decimal. */
export function parseCents(text) {
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text.trim());
  if (!match) throw new Error("Informe o valor no formato 1.234,56.");
  return Number(match[1].replaceAll(".", "") + (match[2] ?? "").padEnd(2, "0"));
}

export function centsToInput(cents) {
  const digits = String(cents).padStart(3, "0");
  return `${digits.slice(0, -2)},${digits.slice(-2)}`;
}

export function monthRange(yearMonth) {
  const [year, monthNumber] = yearMonth.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return { from: `${yearMonth}-01`, to: `${yearMonth}-${lastDay}` };
}

export const TYPES = { INCOME: "Receita", EXPENSE: "Despesa" };
export const STATUSES = { PENDING: "Pendente", SETTLED: "Liquidada", CANCELED: "Cancelada" };
