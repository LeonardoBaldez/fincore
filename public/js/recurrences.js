import { api } from "./api.js";
import { centsToInput, date, money, month, parseCents, today, TYPES } from "./format.js";
import { entryFields, field, h, openForm, table, toast } from "./ui.js";

export async function recurrences(render) {
  const items = await api("GET", "/recurrences");
  return [
    h(
      "div",
      { class: "head" },
      h("h1", {}, "Recorrências mensais"),
      h(
        "button",
        { class: "primary", onclick: () => openEditor(null, render) },
        "Nova recorrência",
      ),
    ),
    h(
      "section",
      { class: "panel" },
      table(
        [["Descrição"], ["Categoria"], ["Dia"], ["Início"], ["Valor", "number"], [""]],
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
            h("td", {}, String(item.dayOfMonth)),
            h("td", {}, date(item.startDate)),
            h("td", { class: "number" }, money(item.amountCents)),
            h(
              "td",
              { class: "actions" },
              h("button", { class: "link", onclick: () => openGeneration(item) }, "Gerar"),
              h("button", { class: "link", onclick: () => openEditor(item, render) }, "Editar"),
              h(
                "button",
                { class: "link danger", onclick: () => confirmRemoval(item, render) },
                "Remover",
              ),
            ),
          ),
        ),
        "Nenhuma recorrência. Cadastre aluguel, salários ou assinaturas para gerar as contas.",
      ),
    ),
  ];
}

function openEditor(item, render) {
  openForm({
    title: item ? "Editar recorrência" : "Nova recorrência",
    submitLabel: "Salvar",
    content: [
      item ? h("p", { class: "note" }, "As transações já geradas não mudam.") : null,
      ...entryFields(item, centsToInput),
      field(
        "Dia do vencimento (em meses curtos, usa o último dia)",
        h("input", {
          name: "dayOfMonth",
          type: "number",
          min: 1,
          max: 31,
          required: "",
          value: item?.dayOfMonth ?? 1,
        }),
      ),
      field(
        "Início",
        h("input", {
          name: "startDate",
          type: "date",
          required: "",
          value: item?.startDate ?? today(),
        }),
      ),
    ],
    onsubmit: async ({ amount, dayOfMonth, ...details }) => {
      const body = {
        ...details,
        amountCents: parseCents(amount),
        dayOfMonth: Number(dayOfMonth),
      };
      if (item) await api("PATCH", `/recurrences/${item.id}`, body);
      else await api("POST", "/recurrences", body);
      toast(item ? "Recorrência atualizada" : "Recorrência cadastrada");
      await render();
    },
  });
}

function openGeneration(item) {
  const currentMonth = today().slice(0, 7);
  const input = (name) =>
    h("input", { name, type: "month", required: "", placeholder: "AAAA-MM", value: currentMonth });
  openForm({
    title: "Gerar transações",
    submitLabel: "Gerar",
    content: [
      h("p", {}, `${item.description}. Até 12 meses por vez; meses já gerados não se repetem.`),
      field("Primeiro mês", input("from")),
      field("Último mês", input("to")),
    ],
    onsubmit: async (body) => {
      const result = await api("POST", `/recurrences/${item.id}/occurrences`, body);
      const skipped = result.alreadyGeneratedMonths.map(month).join(", ");
      toast(
        `Transações geradas: ${result.created.length}.${skipped && ` Já existiam: ${skipped}.`}`,
      );
    },
  });
}

function confirmRemoval(item, render) {
  openForm({
    title: "Remover recorrência",
    submitLabel: "Remover",
    content: h("p", {}, `"${item.description}" será apagada. As transações já geradas continuam.`),
    onsubmit: async () => {
      await api("DELETE", `/recurrences/${item.id}`);
      toast("Recorrência removida");
      await render();
    },
  });
}
