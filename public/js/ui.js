/** Cria um elemento. Textos entram como texto, nunca como HTML. */
export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
    else if (name === "value") element.value = value;
    else if (value !== undefined && value !== false) element.setAttribute(name, value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return element;
}

export const field = (label, control) => h("label", {}, label, control);

export function select(name, options, value = "", onchange = () => {}) {
  const element = h(
    "select",
    { name, onchange },
    Object.entries(options).map(([key, text]) => h("option", { value: key }, text)),
  );
  element.value = value;
  return element;
}

export function table(headers, rows, emptyMessage) {
  if (rows.length === 0) return h("p", { class: "empty" }, emptyMessage);
  return h(
    "div",
    { class: "scroll" },
    h(
      "table",
      {},
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          headers.map(([text, className]) => h("th", { class: className, scope: "col" }, text)),
        ),
      ),
      h("tbody", {}, rows),
    ),
  );
}

let toastTimer;
export function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("visible"), 3500);
}

/** Abre um formulário. Se o envio falhar, mostra o erro e mantém o que foi digitado. */
export function openForm({ title, content, submitLabel, onsubmit }) {
  const dialog = document.querySelector("#dialog");
  const error = h("p", { class: "form-error", role: "alert" });
  const submit = h("button", { class: "primary" }, submitLabel);
  const form = h(
    "form",
    {
      onsubmit: async (event) => {
        event.preventDefault();
        error.textContent = "";
        submit.disabled = true;
        try {
          await onsubmit(Object.fromEntries(new FormData(form)));
          dialog.close();
        } catch (cause) {
          error.textContent = cause.message;
        } finally {
          submit.disabled = false;
        }
      },
    },
    h("h2", {}, title),
    content,
    error,
    h(
      "div",
      { class: "buttons" },
      h("button", { type: "button", onclick: () => dialog.close() }, "Voltar"),
      submit,
    ),
  );
  dialog.replaceChildren(form);
  dialog.showModal();
}

/** Campos comuns a transações e recorrências. */
export function entryFields(entry, centsToInput) {
  return [
    field(
      "Descrição",
      h("input", {
        name: "description",
        required: "",
        maxlength: 200,
        value: entry?.description ?? "",
      }),
    ),
    field(
      "Categoria",
      h("input", { name: "category", required: "", maxlength: 50, value: entry?.category ?? "" }),
    ),
    field(
      "Tipo",
      select("type", { EXPENSE: "Despesa", INCOME: "Receita" }, entry?.type ?? "EXPENSE"),
    ),
    field(
      "Valor (R$)",
      h("input", {
        name: "amount",
        required: "",
        inputmode: "decimal",
        placeholder: "0,00",
        value: entry ? centsToInput(entry.amountCents) : "",
      }),
    ),
  ];
}
