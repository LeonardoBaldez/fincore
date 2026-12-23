# Decisões

Toda regra de negócio é decidida por mim. A IA apresenta opções e trade-offs.

## Decisões tomadas

| ID | Data | Assunto | Decisão | Quem decidiu | Opções consideradas | Justificativa |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | 2026-12-22 | Autoria do código das regras do núcleo | A IA escreve o código; eu decido as regras, aprovo os testes e reviso | Eu | A) eu escrevo as regras e a IA apoia (recomendada pela IA); B) a IA escreve e eu reviso; C) consultar a CODE Jr. | Acredito que esse é o futuro que nos espera: aprender a usar a IA da melhor maneira poupa horas valiosas, que podem ser gastas revisando e aperfeiçoando o projeto |
| D2 | 2026-12-22 | PDF do edital | Fica fora do repositório | Eu | versionar; não versionar | Não é necessário no repositório |
| D3 | 2026-12-22 | Local do projeto | Permanece no OneDrive | Eu | manter; mover para fora do OneDrive | Sincronização do OneDrive desativada por mim, o que elimina o risco de arquivos travados |
| D4 | 2026-12-22 | Stack | Fastify + Prisma + PostgreSQL + Vitest + Zod | Eu | A) a escolhida (recomendada pela IA); B) NestJS + Prisma + PostgreSQL + Jest; C) Express + Drizzle + SQLite + Vitest | Por ser um teste técnico, não é necessário algo muito complexo |
| D5 | 2026-12-22 | Versões fixadas | Prisma 7.10.1 e TypeScript 6.0.3 | Eu | fixar; usar a tag `latest` do npm | Concordei com os motivos levantados pela IA: a `latest` do Prisma é um release candidate e o `typescript-eslint` ainda não aceita o TypeScript 7 |

Nenhuma regra de negócio foi decidida até o momento.

## Pendências

Nenhuma.

## Regras já fixadas pelo edital

Não são decisões do projeto, apenas a referência (seção 3.1).

- O valor da transação é positivo.
- Os status são pendente, liquidado e cancelado.
- Uma transação liquidada tem data de liquidação.
- A mesma transação não pode ser liquidada duas vezes.
- Uma conta pendente é vencida quando o vencimento é anterior à data de referência.
- Repetir a geração de recorrências não duplica lançamentos.
- Saldo realizado = receitas liquidadas − despesas liquidadas.
