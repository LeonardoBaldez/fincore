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
| D6 | 2026-12-22 | Representação de dinheiro | Centavos inteiros em `INTEGER` (teto de R$ 21.474.836,47 por transação) | Eu | A) `INTEGER`; B) `BIGINT`; C) `NUMERIC(12,2)` | Segui a opção recomendada pela IA |
| D7 | 2026-12-22 | Transação vencida | Calculada na consulta, nunca salva no banco | Eu | A) calculada; B) salva | Segui a opção recomendada pela IA |
| D8 | 2026-12-22 | Transições de status | Pendente → liquidada ou pendente → cancelada; ambas são finais | Eu | A) só a partir de pendente; B) com estorno; C) com estorno e reabertura | Segui a opção recomendada pela IA |
| D9 | 2026-12-22 | Data de liquidação | Informada, sem data futura; se omitida, usa a data de hoje | Eu | A) informada, sem futuro; B) sempre hoje; C) qualquer data | Segui a opção recomendada pela IA |
| D10 | 2026-12-22 | Recorrência em meses curtos | Último dia do mês, preservando o dia original (31/jan → 28 ou 29/fev → 31/mar) | Eu | A) último dia; B) pular o mês; C) primeiro dia do mês seguinte | Segui a opção recomendada pela IA |
| D11 | 2026-12-22 | Identidade da ocorrência | Recorrência + mês de competência | Eu | A) recorrência + competência; B) recorrência + data de vencimento | Segui a opção recomendada pela IA |
| D12 | 2026-12-22 | Saldo projetado | Realizado do período + pendentes do período + pendentes vencidos antes do período | Eu | A) só o período; B) período + atrasados anteriores; C) acumulado desde o início | Segui a opção recomendada pela IA |
| D13 | 2026-12-22 | Categoria | Texto livre normalizado (sem espaços sobrando, em minúsculas) | Eu | A) texto livre normalizado; B) tabela; C) lista fixa | Segui a opção recomendada pela IA |
| D14 | 2026-12-22 | Recorrências não geradas na projeção | Não entram; só contam ocorrências já geradas | Eu | A) só as geradas; B) também as não geradas | Segui a opção recomendada pela IA |
| D15 | 2026-12-22 | Data usada em cada métrica | Liquidação para o realizado, vencimento para o pendente | Eu, revendo minha escolha inicial (vencimento para tudo) após alerta da IA | A) liquidação para o realizado e vencimento para o pendente (recomendada pela IA); B) vencimento para tudo; C) as duas visões | É melhor que as transações sigam fielmente os meses em que aconteceram de fato |
| D16 | 2026-12-22 | Edição e remoção (revista em D29) | Descrição, categoria, tipo, valor e vencimento são editáveis em qualquer status; o status só muda ao liquidar ou cancelar; qualquer transação pode ser removida. Consequência aceita: relatórios de meses passados podem mudar | Eu | A) só pendentes editáveis e liquidadas não removíveis (recomendada pela IA); B) tudo editável e removível; C) remoção lógica. Sobre o status: A) fora da edição (recomendada pela IA); B) dentro da edição | Dar mais liberdade ao usuário |
| D17 | 2026-12-22 | Remoção de ocorrência gerada | Não é recriada em uma nova geração; o sistema lembra os meses já gerados | Eu | A) é recriada; B) não é recriada (recomendada pela IA); C) remoção bloqueada | O sistema lembrar das escolhas evita retrabalho do usuário |
| D18 | 2026-12-22 | Correção da data de liquidação | Não é editável; para corrigir, remove-se a transação e lança-se de novo | Eu | manter fora da edição (proposta da IA); permitir editar | Concordei com a proposta da IA |
| D19 | 2026-12-22 | Idioma | Código e banco em inglês; mensagens de erro e documentação em português | Eu | proposta única da IA | Concordei com a proposta da IA |
| D20 | 2026-12-22 | Transações canceladas nos relatórios | Ficam fora de todos os totais | Eu | consequência da fórmula de D12 | Concordei com a proposta da IA |
| D21 | 2026-12-22 | Pendentes na projeção (complementa D12) | Entram todos os pendentes com vencimento até o fim do período, mesmo os anteriores ao período que ainda não venceram | Eu | incluir; não incluir | Enquanto não for liquidada o sistema não pode liquidar previamente |
| D22 | 2026-12-22 | Fuso de "hoje" | Horário de Brasília (`America/Sao_Paulo`) | Eu | pergunta aberta | Horário padrão |
| D23 | 2026-12-22 | Limite da geração de recorrências | Cada geração cobre no máximo 12 meses do período pedido; a recorrência tem data de início e não expira | Eu | A) 12 meses a partir do início da recorrência; B) 12 meses por período pedido (recomendada pela IA) | Não encher o banco |
| D24 | 2026-12-22 | Edição e remoção de uma recorrência | As ocorrências já geradas não mudam; a edição vale só para as próximas gerações | Eu | A) nada muda nas geradas (recomendada pela IA); B) as pendentes acompanham | Segui a opção recomendada pela IA |
| D25 | 2026-12-22 | Status no cadastro | Toda transação nasce pendente; liquidar é sempre um segundo passo | Eu | regra descrita por mim | É melhor que a conta seja cadastrada e só depois liquidada |
| D26 | 2026-12-22 | Vencimento no passado | Aceito no cadastro e na edição; a transação entra pendente e já aparece como vencida | Eu, revendo minha escolha inicial (recusar conta já vencida) após alerta da IA | A) aceitar (recomendada pela IA); B) recusar no cadastro e na edição; C) recusar só no cadastro | Eu não tinha pensado no caso de um vencimento ontem lançado hoje |
| D27 | 2026-12-22 | Valor na API | Centavos inteiros (`amountCents`) | Eu | A) centavos inteiros (recomendada pela IA); B) texto decimal | Segui a opção recomendada pela IA |
| D28 | 2026-12-22 | Limites de texto | Descrição até 200 caracteres e categoria até 50, obrigatórias e não vazias | Eu | A) com limites (recomendada pela IA); B) sem limite máximo | Segui a opção recomendada pela IA |
| D29 | 2026-12-23 | Edição de liquidadas (revisa D16) | Transação liquidada não pode ser editada, só removida; pendentes e canceladas continuam editáveis | Eu, revendo D16 na etapa de entendimento da funcionalidade 1 | A) bloquear a edição e manter a remoção (recomendada pela IA); B) permitir só a descrição; C) manter a edição livre | Editar uma liquidada pode deixar o relatório do mês passado inconsistente com a realidade |
| D30 | 2026-12-23 | Contas pendentes e vencidas | A conta vencida aparece só na lista de vencidas; a lista de pendentes traz apenas as que ainda não venceram | Eu | respostas minhas a perguntas abertas | Descrição minha da funcionalidade |
| D31 | 2026-12-23 | Data de referência | Opcional (padrão: hoje); separa pendentes de vencidas usando o status atual de cada conta | Eu | respostas minhas a perguntas abertas | Descrição minha da funcionalidade |
| D32 | 2026-12-23 | Totais das contas | Cada consulta traz a lista e as somas a pagar e a receber | Eu | respostas minhas a perguntas abertas | Descrição minha da funcionalidade |
| D33 | 2026-12-23 | Juros e desconto | Não há; a liquidação usa sempre o valor original | Eu | A) informar o valor pago (recomendada pela IA); B) calcular automaticamente; C) não ter | Eu queria juros e desconto, mas o edital não pede e o prazo é curto |
| D34 | 2026-12-23 | Primeira ocorrência da recorrência | Vencimentos anteriores à data de início não são gerados | Eu | A) não gerar (recomendada pela IA); B) gerar | Segui a opção recomendada pela IA |
| D35 | 2026-12-23 | Período da geração | Informado por mês (`2027-01` a `2027-06`) | Eu | A) por mês (recomendada pela IA); B) por data | Segui a opção recomendada pela IA |
| D36 | 2026-12-23 | Relatório por categoria | Totais gerais, detalhamento por categoria e filtro opcional | Eu | A) totais, detalhamento e filtro (recomendada pela IA); B) só o filtro | Segui a opção recomendada pela IA |
| D37 | 2026-12-23 | Interface gráfica | HTML, CSS e JavaScript puros, servidos pela API | Eu | A) sem framework (recomendada pela IA); B) React | Segui a opção recomendada pela IA |
| D38 | 2026-12-23 | Ritmo do projeto | Implementar todo o escopo primeiro e estudar depois. Nas funcionalidades 2 a 4, os testes não passaram pela minha revisão prévia e a etapa de entendimento foi adiada | Eu | manter o ciclo completo; agrupar as etapas (proposta da IA); adiar revisão e estudo | Prazo de entrega no mesmo dia |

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
