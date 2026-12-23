import { api, query } from "./api.js";
import { centsToInput, date, money, parseCents, STATUSES, today, TYPES } from "./format.js";
import { entryFields, field, h, openForm, select, table, toast } from "./ui.js";

const filters = { type: "", status: "", category: "", dueFrom: "", dueTo: "" };

export async function transactions(render) {
  const items = await api("GET", `/transactions?${query(filters)}`);
  const update = (event) => {
    filters[event.target.name] = event.target.value;
    render();
  };
  const input = (name, type) => h("input", { name, type, value: filters[name], onchange: update });

  return [
    h(
      "div",
      { class: "head" },
      h("h1", {}, "Transações"),
      h("button", { class: "primary", onclick: () => openEditor(null, render) }, "Nova transação"),
    ),
    h(
      "div",
      { class: "filters" },
      field("Tipo", select("type", { "": "Todos", ...TYPES }, filters.type, update)),
      field("Status", select("status", { "": "Todos", ...STATUSES }, filters.status, update)),
      field("Categoria", input("category", "text")),
      field("Vencimento de", input("dueFrom", "date")),
      field("Até", input("dueTo", "date")),
    ),
    h("section", { class: "panel" }, transactionTable(items, render)),
  ];
}

export function transactionTable(items, render) {
  return table(
    [["Descrição"], ["Categoria"], ["Vencimento"], ["Situação"], ["Valor", "number"], [""]],
    items.map((item) =>
      h(
        "tr",
        {},
        h(
          "td",
          {},
          h("span", { class: `type ${item.type}`, title: TYPES[item.type] }, item.description),
        ),
        h("td", {}, item.category),
        h("td", {}, date(item.dueDate)),
        h("td", {}, situation(item)),
        h("td", { class: "number" }, money(item.amountCents)),
        h("td", { class: "actions" }, actions(item, render)),
      ),
    ),
    "Nenhuma transação encontrada.",
  );
}

function situation(item) {
  if (item.status === "SETTLED") return `Liquidada em ${date(item.settlementDate)}`;
  if (item.status === "PENDING" && item.dueDate < today()) {
    return h("span", { class: "overdue" }, "⚠ Vencida");
  }
  return STATUSES[item.status];
}

function actions(item, render) {
  const pending = item.status === "PENDING";
  const button = (label, onclick, className = "link") =>
    h("button", { class: className, onclick, "aria-label": `${label} ${item.description}` }, label);
  return [
    pending ? button("Liquidar", () => openSettlement(item, render)) : null,
    item.status === "SETTLED" ? null : button("Editar", () => openEditor(item, render)),
    pending ? button("Cancelar", () => confirmCancel(item, render)) : null,
    button("Remover", () => confirmRemoval(item, render), "link danger"),
  ];
}

function openEditor(item, render) {
  openForm({
    title: item ? "Editar transação" : "Nova transação",
    submitLabel: "Salvar",
    content: [
      ...entryFields(item, centsToInput),
      field(
        "Vencimento",
        h("input", {
          name: "dueDate",
          type: "date",
          required: "",
          value: item?.dueDate ?? today(),
        }),
      ),
    ],
    onsubmit: async ({ amount, ...details }) => {
      const body = { ...details, amountCents: parseCents(amount) };
      if (item) await api("PATCH", `/transactions/${item.id}`, body);
      else await api("POST", "/transactions", body);
      toast(item ? "Transação atualizada" : "Transação cadastrada");
      await render();
    },
  });
}

function openSettlement(item, render) {
  openForm({
    title: "Liquidar transação",
    submitLabel: "Liquidar",
    content: [
      h("p", {}, `${item.description}: ${money(item.amountCents)}`),
      field(
        "Data de liquidação",
        h("input", {
          name: "settlementDate",
          type: "date",
          required: "",
          max: today(),
          value: today(),
        }),
      ),
    ],
    onsubmit: async (body) => {
      await api("POST", `/transactions/${item.id}/settle`, body);
      toast("Transação liquidada");
      await render();
    },
  });
}

function confirmCancel(item, render) {
  openForm({
    title: "Cancelar transação",
    submitLabel: "Cancelar transação",
    content: h("p", {}, `"${item.description}" deixará de contar nos relatórios. É definitivo.`),
    onsubmit: async () => {
      await api("POST", `/transactions/${item.id}/cancel`);
      toast("Transação cancelada");
      await render();
    },
  });
}

function confirmRemoval(item, render) {
  openForm({
    title: "Remover transação",
    submitLabel: "Remover",
    content: h("p", {}, `"${item.description}" será apagada definitivamente.`),
    onsubmit: async () => {
      await api("DELETE", `/transactions/${item.id}`);
      toast("Transação removida");
      await render();
    },
  });
}
