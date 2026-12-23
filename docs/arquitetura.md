# Arquitetura

As decisões citadas (D6 a D37) estão em [ia/decisoes.md](ia/decisoes.md).

## Camadas

```mermaid
flowchart LR
    client[Cliente HTTP] --> http

    subgraph app[Aplicação]
        http["http<br/>rotas, validação, erros"] --> application["application<br/>casos de uso"]
        application --> domain["domain<br/>regras e contratos"]
        persistence["persistence<br/>repositórios Prisma"] -. implementa .-> domain
    end

    persistence --> db[(PostgreSQL)]
```

O domínio não conhece Fastify nem Prisma. Por isso, as regras são testadas sem servidor e sem banco.

## Pastas

```text
prisma/
  schema.prisma
  migrations/
src/
  domain/
    transaction/
      transaction.ts                      regras: criar, editar, liquidar, cancelar, vencida
      transaction-repository.ts           contrato
    recurrence/
      recurrence.ts                       regras: vencimento por mês, meses do período
      recurrence-repository.ts            contrato
    report/
      cash-flow.ts                        regras: realizado, pendente, projetado
    shared/
      calendar-date.ts                    data sem hora nem fuso
      domain-error.ts
  application/
    transaction-service.ts
    recurrence-service.ts
    report-service.ts
  http/
    routes/
    schemas/
    error-handler.ts
  persistence/
    prisma-client.ts
    prisma-transaction-repository.ts
    prisma-recurrence-repository.ts
  config.ts                               variáveis de ambiente
  app.ts                                  monta as dependências
  server.ts                               inicia o servidor
tests/
  unit/
  integration/
```

## Modelo de dados

```mermaid
erDiagram
    RECURRENCE ||--o{ RECURRENCE_OCCURRENCE : gera
    RECURRENCE_OCCURRENCE |o--o| TRANSACTION : cria

    TRANSACTION {
        uuid id PK
        text description
        text category
        enum type
        int amount_cents
        date due_date
        enum status
        date settlement_date
    }
    RECURRENCE {
        uuid id PK
        text description
        text category
        enum type
        int amount_cents
        int day_of_month
        date start_date
    }
    RECURRENCE_OCCURRENCE {
        uuid recurrence_id PK
        text competence PK
        uuid transaction_id FK
    }
```

`settlement_date` e `transaction_id` aceitam nulo. `competence` é o mês no formato `2027-03`.

### Garantias no banco

| Regra | Garantia |
| --- | --- |
| Valor positivo | `CHECK (amount_cents > 0)` |
| Data de liquidação se, e somente se, liquidada | `CHECK ((status = 'SETTLED') = (settlement_date IS NOT NULL))` |
| Dia da recorrência válido | `CHECK (day_of_month BETWEEN 1 AND 31)` |
| Uma ocorrência por mês (D11) | Chave primária `(recurrence_id, competence)` |
| Ocorrência removida não volta (D17) | Ao remover a transação, `transaction_id` fica nulo e a linha da ocorrência permanece |

A liquidação dupla é barrada no domínio e também na gravação: a atualização só vale se o status ainda for pendente, o que cobre duas requisições simultâneas.

## Status

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> SETTLED : liquidar
    PENDING --> CANCELED : cancelar
```

`SETTLED` e `CANCELED` são finais (D8). "Vencida" não é um status: é uma transação `PENDING` com vencimento anterior à data de referência (D7).

## Datas nos relatórios

| Métrica | Data usada |
| --- | --- |
| Receitas e despesas liquidadas, saldo realizado | Liquidação |
| Valores pendentes | Vencimento dentro do período |
| Saldo projetado | Liquidação dentro do período para a parte realizada; vencimento até o fim do período para a parte pendente (D21) |

Transações canceladas não entram em nenhuma métrica (D20). "Hoje" segue o horário de Brasília (D22).
