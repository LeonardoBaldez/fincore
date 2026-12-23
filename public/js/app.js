import { accounts } from "./accounts.js";
import { overview } from "./overview.js";
import { recurrences } from "./recurrences.js";
import { transactions } from "./transactions.js";
import { h } from "./ui.js";

const views = {
  "#visao-geral": overview,
  "#contas": accounts,
  "#transacoes": transactions,
  "#recorrencias": recurrences,
};
const container = document.querySelector("#view");
let latestRender = 0;

async function render() {
  const current = ++latestRender;
  const hash = views[location.hash] ? location.hash : "#visao-geral";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === hash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.querySelector("#tooltip").hidden = true;

  let content;
  try {
    content = await views[hash](render);
  } catch (error) {
    content = [
      h("h1", {}, "Não foi possível carregar"),
      h("p", { role: "alert" }, error.message),
      h("button", { onclick: () => location.reload() }, "Recarregar a página"),
    ];
  }
  // Uma resposta atrasada não pode substituir a tela mais recente.
  if (current === latestRender) container.replaceChildren(...content.filter(Boolean));
}

window.addEventListener("hashchange", render);
render();
