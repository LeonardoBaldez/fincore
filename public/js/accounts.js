import { api, query } from "./api.js";
import { money, today } from "./format.js";
import { transactionTable } from "./transactions.js";
import { field, h, select } from "./ui.js";

const SITUATIONS = { OVERDUE: "Vencidas", PENDING: "Pendentes a vencer", SETTLED: "Liquidadas" };
const filters = { situation: "OVERDUE", referenceDate: today() };

export async function accounts(render) {
  const { payable, receivable } = await api("GET", `/accounts?${query(filters)}`);
  const update = (event) => {
    filters[event.target.name] = event.target.value;
    render();
  };
  const group = (title, { totalCents, items }) =>
    h(
      "section",
      { class: "panel" },
      h("div", { class: "group-head" }, h("h2", {}, title), h("strong", {}, money(totalCents))),
      transactionTable(items, render),
    );

  return [
    h("div", { class: "head" }, h("h1", {}, "Contas a pagar e a receber")),
    h(
      "div",
      { class: "filters" },
      field("Situação", select("situation", SITUATIONS, filters.situation, update)),
      filters.situation === "SETTLED"
        ? null
        : field(
            "Data de referência",
            h("input", {
              name: "referenceDate",
              type: "date",
              value: filters.referenceDate,
              onchange: update,
            }),
          ),
    ),
    group("A pagar", payable),
    group("A receber", receivable),
  ];
}
