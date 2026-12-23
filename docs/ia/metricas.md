# Métricas

A estimativa sem IA é feita por mim, antes de começar a tarefa. O tempo real inclui a minha revisão.

Estimativa sem IA para o projeto inteiro: 12 h.

Fases 0 e 1: tempos preenchidos por mim. A partir da Fase 2, a meu pedido, a IA preenche: a estimativa sem IA é dela, e o tempo com IA é o intervalo entre commits ou horários de arquivos, que inclui pausas.

| Tarefa | Estimativa sem IA | Tempo real com IA | Iterações | Retrabalho |
| --- | --- | --- | --- | --- |
| Fase 0: estado atual | 30min | 15min | 1 | nenhum |
| Fase 1: stack | 30min | 15min | 1 | nenhum |
| Fase 2: modelagem | 1h30 | 24min | 3 | revisão da data usada nas métricas (D15) |
| Fase 3: infraestrutura | 2h | cerca de 15min | 1 | tentativa de correção do Vitest desfeita |
| Funcionalidade 1: CRUD de transações | 3h | 1h | 3 | testes e código ajustados após rever a D16 (D29) |
| Funcionalidade 2: contas a pagar e a receber | 1h30 | 14min | 1 | um script de alteração da IA parou no meio e foi refeito |
| Funcionalidade 3: recorrências | 2h | 1min | 1 | nenhum |
| Funcionalidade 4: relatórios | 1h30 | 2min | 1 | nenhum |
| Diferenciais: CSV, testes no banco, interface, Docker e CI | 6h | cerca de 20min | 3 | Dockerfile refeito e imports do Prisma corrigidos |

## Como ler estes números

- Nas funcionalidades 2 a 4, o tempo **não inclui a minha revisão nem o meu estudo do código**, que ficaram para depois da entrega (D38). O intervalo entre commits mede só a escrita e as verificações da IA, então não é comparável ao da funcionalidade 1, que inclui três rodadas de perguntas.
- As estimativas sem IA da Fase 2 em diante foram feitas pela própria IA e não foram medidas.
- O núcleo (fases 0 a 3 e funcionalidades 1 a 4) soma 12h30 na estimativa sem IA, próximo das 12 h previstas para o MVP.
