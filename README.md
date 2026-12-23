# FinCore

[![CI](https://github.com/LeonardoBaldez/fincore/actions/workflows/ci.yml/badge.svg?branch=feature/code-challenge)](https://github.com/LeonardoBaldez/fincore/actions/workflows/ci.yml)

Sistema de gestão financeira que substitui as planilhas da FinCore, empresa fictícia do desafio DEV1 da CODE Jr. (2027.1). Reúne receitas, despesas, contas vencidas e compromissos futuros em uma API com interface web.

![Visão geral com saldo realizado, saldo projetado e gráfico por categoria](docs/imagens/visao-geral.png)

## O que ele faz

- **Transações:** cadastro, consulta com filtros, edição, cancelamento e remoção de receitas e despesas.
- **Contas a pagar e a receber:** pendentes, vencidas e liquidadas, com totais e data de referência. A mesma conta não é liquidada duas vezes, nem com pedidos simultâneos.
- **Recorrências mensais:** geram as transações de até 12 meses por vez, sem duplicar.
- **Fluxo de caixa:** saldo realizado e projetado por período e categoria, com exportação em CSV.

## Como rodar com Docker

Requisito: Docker com Compose.

```bash
git clone --branch feature/code-challenge https://github.com/LeonardoBaldez/fincore.git
cd fincore
docker compose up --build
```

- Interface: <http://localhost:3000>
- Documentação da API (Swagger): <http://localhost:3000/docs>

As migrations são aplicadas ao iniciar. Se a porta 3000 estiver ocupada, defina `API_PORT` com outra porta antes do comando. Para parar, use `docker compose down`; com `-v`, os dados também são apagados.

## Como rodar localmente

Requisitos: Node.js 24 ou superior e PostgreSQL. O comando abaixo sobe só o banco pelo Docker; se você já tem um PostgreSQL, pule-o e ajuste `DATABASE_URL` no `.env`.

```bash
docker compose up -d db
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

No Prompt de Comando do Windows, use `copy` no lugar de `cp`.

## Testes

```bash
npm test           # regras de negócio e API, sem banco
npm run test:db    # repositórios no PostgreSQL, em um banco separado (fincore_test)
```

Outros comandos: `npm run lint`, `npm run typecheck`, `npm run format` e `npm run build`. O CI roda todas as verificações e sobe a imagem Docker a cada push.

> **Windows:** se `npm test` falhar com `Cannot read properties of undefined (reading 'config')`, o terminal está em `c:` minúsculo. Entre na pasta usando `C:` maiúsculo.

## API

| Método e rota | O que faz |
| --- | --- |
| `POST /transactions` | Cadastra uma transação pendente |
| `GET /transactions` | Lista, com filtros por `type`, `status`, `category`, `dueFrom` e `dueTo` |
| `GET`, `PATCH`, `DELETE /transactions/:id` | Consulta, edita ou remove |
| `POST /transactions/:id/settle` | Liquida, hoje ou em uma data passada |
| `POST /transactions/:id/cancel` | Cancela |
| `GET /accounts?situation=OVERDUE` | Contas `PENDING`, `OVERDUE` ou `SETTLED`, com totais a pagar e a receber |
| `POST`, `GET /recurrences` | Cadastra ou lista recorrências |
| `GET`, `PATCH`, `DELETE /recurrences/:id` | Consulta, edita ou remove |
| `POST /recurrences/:id/occurrences` | Gera as transações de um período |
| `GET /reports/cash-flow?from=&to=` | Fluxo de caixa, com filtro opcional por `category` |
| `GET /reports/cash-flow.csv?from=&to=` | O mesmo relatório em CSV |

Exemplo:

```bash
curl http://localhost:3000/transactions \
  -H "content-type: application/json" \
  -d '{"description":"Aluguel","category":"contas fixas","type":"EXPENSE","amountCents":320000,"dueDate":"2027-01-10"}'
```

Valores são sempre centavos inteiros: `320000` é R$ 3.200,00. Erros seguem um único formato: `{ "error": { "code": "CONFLICT", "message": "A transação já foi liquidada." } }`.

## Regras principais

| Regra | Como funciona |
| --- | --- |
| Status | Pendente vira liquidada ou cancelada, e as duas são finais |
| Vencida | Calculada na consulta: pendente com vencimento anterior à data de referência |
| Meses curtos | Uma conta do dia 31 vence no último dia do mês e volta ao dia 31 depois: 31/01, 28/02, 31/03 |
| Repetir a geração | Cada recorrência gera uma transação por mês. O mês continua contado mesmo que ela seja removida |
| Saldo realizado | Receitas menos despesas, pela **data de liquidação** |
| Saldo projetado | Realizado mais todos os pendentes até o fim do período, pela **data de vencimento** |

## Documentação

- [Relatório técnico](docs/relatorio-tecnico.md): interpretação, decisões, dificuldades e metodologia
- [Arquitetura](docs/arquitetura.md): camadas, modelo de dados e diagramas
- [Uso de IA](docs/ia/log-uso-ia.md), [decisões](docs/ia/decisoes.md) e [métricas](docs/ia/metricas.md)

## Tecnologias

Node.js 24, TypeScript, Fastify, Zod, Prisma, PostgreSQL, Vitest, Docker e GitHub Actions. A interface usa HTML, CSS e JavaScript, sem framework.
