import { api, query } from "./api.js";
import { date, money, monthRange, today } from "./format.js";
import { field, h, table } from "./ui.js";

const filters = { ...monthRange(today().slice(0, 7)), category: "" };

export async function overview(render) {
  const params = query(filters);
  const [report, overdue] = await Promise.all([
    api("GET", `/reports/cash-flow?${params}`),
    api("GET", "/accounts?situation=OVERDUE"),
  ]);

  const input = (name, type) =>
    h("input", {
      type,
      name,
      value: filters[name],
      onchange: (event) => {
        filters[name] = event.target.value;
        render();
      },
    });

  return [
    h("div", { class: "head" }, h("h1", {}, "Visão geral")),
    h(
      "div",
      { class: "filters" },
      field("De", input("from", "date")),
      field("Até", input("to", "date")),
      field("Categoria", input("category", "text")),
      h("a", { class: "button", href: `/reports/cash-flow.csv?${params}` }, "Exportar CSV"),
    ),
    overdueAlert(overdue),
    balances(report.totals),
    chart(report.byCategory),
    categoryTable(report.byCategory),
  ];
}

function overdueAlert({ payable, receivable }) {
  if (payable.items.length + receivable.items.length === 0) return null;
  return h(
    "div",
    { class: "alert" },
    h("strong", {}, "⚠ Contas vencidas hoje"),
    h("span", {}, `A pagar: ${money(payable.totalCents)} (${payable.items.length})`),
    h("span", {}, `A receber: ${money(receivable.totalCents)} (${receivable.items.length})`),
    h("a", { href: "#contas" }, "Ver contas"),
  );
}

function balances(totals) {
  const line = (label, cents) => h("div", {}, h("dt", {}, label), h("dd", {}, money(cents)));
  return h(
    "section",
    { class: "panel balance" },
    h(
      "div",
      {},
      h("h2", {}, "Saldo realizado"),
      h("p", { class: "hero" }, money(totals.realizedBalanceCents)),
      h("p", { class: "note" }, "Pela data de liquidação, dentro do período"),
      h(
        "dl",
        {},
        line("Receitas liquidadas", totals.settledIncomeCents),
        line("Despesas liquidadas", totals.settledExpenseCents),
      ),
    ),
    h(
      "div",
      {},
      h("h2", {}, "Saldo projetado"),
      h("p", { class: "hero" }, money(totals.projectedBalanceCents)),
      h("p", { class: "note" }, "Realizado mais pendentes, pela data de vencimento"),
      h(
        "dl",
        {},
        line("Receitas pendentes no período", totals.pendingIncomeCents),
        line("Despesas pendentes no período", totals.pendingExpenseCents),
        line("Receitas pendentes anteriores", totals.previousPendingIncomeCents),
        line("Despesas pendentes anteriores", totals.previousPendingExpenseCents),
      ),
    ),
  );
}

const incomeOf = (row) =>
  row.settledIncomeCents + row.pendingIncomeCents + row.previousPendingIncomeCents;
const expenseOf = (row) =>
  row.settledExpenseCents + row.pendingExpenseCents + row.previousPendingExpenseCents;

function chart(rows) {
  if (rows.length === 0) return null;
  const max = Math.max(...rows.flatMap((row) => [incomeOf(row), expenseOf(row)]));
  const bar = (type, cents) =>
    cents === 0
      ? null
      : h(
          "div",
          { class: `bar ${type}`, style: `width: ${(cents / max) * 100}%` },
          h("span", {}, money(cents)),
        );
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, "Receitas e despesas por categoria"),
    h("p", { class: "note" }, "Soma de liquidadas e pendentes até o fim do período"),
    h(
      "div",
      { class: "legend" },
      h("span", { class: "INCOME" }, "Receitas"),
      h("span", { class: "EXPENSE" }, "Despesas"),
    ),
    h(
      "div",
      { class: "bars" },
      rows
        .toSorted((a, b) => incomeOf(b) + expenseOf(b) - incomeOf(a) - expenseOf(a))
        .map((row) =>
          h(
            "div",
            { class: "bar-row", tabindex: 0, ...tooltipHandlers(describe(row)) },
            h("span", { class: "name" }, row.category),
            h(
              "div",
              { class: "plot" },
              bar("INCOME", incomeOf(row)),
              bar("EXPENSE", expenseOf(row)),
            ),
          ),
        ),
    ),
  );
}

function describe(row) {
  const pendingIncome = row.pendingIncomeCents + row.previousPendingIncomeCents;
  const pendingExpense = row.pendingExpenseCents + row.previousPendingExpenseCents;
  return [
    row.category,
    `Receitas: ${money(row.settledIncomeCents)} liquidadas, ${money(pendingIncome)} pendentes`,
    `Despesas: ${money(row.settledExpenseCents)} liquidadas, ${money(pendingExpense)} pendentes`,
  ].join("\n");
}

function tooltipHandlers(text) {
  const tooltip = document.querySelector("#tooltip");
  const show = (x, y) => {
    tooltip.textContent = text;
    tooltip.hidden = false;
    tooltip.style.left = `${Math.min(x + 14, window.innerWidth - tooltip.offsetWidth - 8)}px`;
    tooltip.style.top = `${Math.min(y + 14, window.innerHeight - tooltip.offsetHeight - 8)}px`;
  };
  const hide = () => {
    tooltip.hidden = true;
  };
  return {
    onpointermove: (event) => show(event.clientX, event.clientY),
    onpointerleave: hide,
    onfocus: (event) => {
      const { left, bottom } = event.target.getBoundingClientRect();
      show(left, bottom);
    },
    onblur: hide,
  };
}

function categoryTable(rows) {
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, "Detalhamento por categoria"),
    h("p", { class: "note" }, `Período de ${date(filters.from)} a ${date(filters.to)}`),
    table(
      [
        ["Categoria"],
        ["Realizado", "number"],
        ["A receber", "number"],
        ["A pagar", "number"],
        ["Projetado", "number"],
      ],
      rows.map((row) =>
        h(
          "tr",
          {},
          h("td", {}, row.category),
          h("td", { class: "number" }, money(row.realizedBalanceCents)),
          h(
            "td",
            { class: "number" },
            money(row.pendingIncomeCents + row.previousPendingIncomeCents),
          ),
          h(
            "td",
            { class: "number" },
            money(row.pendingExpenseCents + row.previousPendingExpenseCents),
          ),
          h("td", { class: "number" }, money(row.projectedBalanceCents)),
        ),
      ),
      "Nenhuma movimentação no período. Cadastre uma transação para começar.",
    ),
  );
}
