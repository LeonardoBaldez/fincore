# Relatório técnico: FinCore

Desafio DEV1 (Engenharia de Software), processo seletivo CODE Jr. 2027.1. Autor: Leonardo Baldez.

## 1. Contextualização

A FinCore é uma empresa fictícia em expansão que controla receitas, despesas e compromissos em planilhas dispersas. Por isso, a diretoria não sabe com segurança quanto dinheiro há disponível, o que está vencido e o que ainda precisa pagar.

Este projeto é o núcleo de um sistema que centraliza essas operações. A prioridade é que os números estejam certos: um saldo errado é pior do que uma funcionalidade a menos.

## 2. Interpretação do desafio

O edital define quatro funcionalidades e deixa várias regras em aberto. Estas foram as ambiguidades mais importantes e como as resolvi. A lista completa, com as opções descartadas, está em [ia/decisoes.md](ia/decisoes.md).

| O que o edital não define | Decisão |
| --- | --- |
| O que entra no "saldo projetado" | Saldo realizado mais **todos** os pendentes com vencimento até o fim do período, inclusive os atrasados de meses anteriores (D12, D21) |
| Em que mês conta uma conta paga com atraso | No mês em que foi paga, porque o relatório é de caixa (D15) |
| O que são "meses com menos dias" | O vencimento cai no último dia do mês, e o dia original é preservado para os meses seguintes (D10) |
| O que é "duplicar" uma ocorrência | Gerar duas vezes a mesma recorrência para o mesmo mês, ainda que o vencimento tenha mudado ou a transação tenha sido removida (D11, D17) |
| Se "vencida" é um status | Não. É calculada na consulta, com a data de referência (D7) |
| Se uma liquidada pode ser alterada | Não pode ser editada, apenas removida (D29) |

Ficaram fora do escopo: autenticação, vários usuários, várias moedas, juros e desconto na liquidação.

## 3. Arquitetura

O sistema tem quatro camadas, e o domínio não depende de nenhuma outra.

```mermaid
flowchart LR
    ui[Interface web] --> http
    client[Outros clientes] --> http
    http["http<br/>rotas, validação, erros"] --> application["application<br/>casos de uso"]
    application --> domain["domain<br/>regras e contratos"]
    persistence["persistence<br/>repositórios Prisma"] -. implementa .-> domain
    persistence --> db[(PostgreSQL)]
```

- **`domain`** contém as regras, em funções puras: recebem dados e devolvem dados ou um erro. Não conhece servidor nem banco.
- **`application`** coordena cada operação: busca, aplica a regra e grava.
- **`http`** valida o formato da entrada e traduz os erros do domínio para 400, 404 e 409.
- **`persistence`** implementa com Prisma os contratos definidos no domínio.

Na prática, as regras são testadas sem servidor e sem banco. Trocar o PostgreSQL afetaria `prisma/`, `src/persistence/` e a configuração do banco, mas não as regras. O modelo de dados e o diagrama de status estão em [arquitetura.md](arquitetura.md).

### Exemplo: duas liquidações simultâneas

```mermaid
sequenceDiagram
    participant A as Pedido A
    participant B as Pedido B
    participant S as API
    participant D as PostgreSQL
    A->>S: liquidar conta
    B->>S: liquidar conta
    S->>D: busca (A): pendente
    S->>D: busca (B): pendente
    Note over S: a regra do domínio aprova os dois
    S->>D: grava A se ainda pendente
    D-->>S: 1 linha alterada
    S-->>A: 200
    S->>D: grava B se ainda pendente
    D-->>S: 0 linhas alteradas
    S-->>B: 409, conflito
```

O domínio barra o caso comum, e o banco barra o simultâneo. Um teste dispara dez liquidações ao mesmo tempo no PostgreSQL e confirma que só uma passa.

## 4. Principais decisões técnicas

| Decisão | Por quê | O que se perde |
| --- | --- | --- |
| **Centavos em inteiros** | Números decimais comuns do JavaScript erram na soma: `0.1 + 0.2` resulta em `0.30000000000000004` | Há um teto de R$ 21.474.836,47 por transação |
| **Datas como texto `AAAA-MM-DD`** | Vencimento não tem hora. Usar `Date` abriria espaço para o fuso mudar o dia | As conversões ficam concentradas na camada de persistência |
| **"Hoje" no horário de Brasília** | Às 22h em Brasília já é o dia seguinte em UTC, e uma conta apareceria vencida antes da hora | O fuso é fixo |
| **Regras também no banco** | `CHECK` impede valor zero e liquidada sem data, mesmo que o código falhe | Algumas regras existem em dois lugares |
| **Tabela de meses gerados** | A chave primária (recorrência, mês) impede duplicação, inclusive em gerações simultâneas, e lembra meses cuja transação foi removida | Uma tabela a mais |
| **Fastify e Zod** | O mesmo schema valida a entrada e gera o Swagger | As camadas foram montadas à mão, sem a estrutura pronta de um NestJS |
| **PostgreSQL** | Tipo `DATE`, `CHECK` e controle de concorrência | Exige Docker ou instalação própria, ao contrário do SQLite |
| **Interface sem framework** | Sem build separado e com pouco código para manter | Menos recursos prontos do que em React |

### Datas usadas nos cálculos

| Valor | Data usada |
| --- | --- |
| Receitas e despesas liquidadas, saldo realizado | **Liquidação**, dentro do período |
| Pendentes do período | **Vencimento**, dentro do período |
| Pendentes anteriores | **Vencimento**, antes do período |
| Saldo projetado | As duas: liquidação na parte realizada, vencimento na pendente |

A resposta da API repete essa informação no campo `dateBasis`, e a interface a mostra junto de cada saldo.

Exemplo de janeiro, usado também como teste automatizado:

| Lançamento | Receita | Despesa |
| --- | --- | --- |
| Liquidado em janeiro | 1.000 | 400 |
| Pendente que vence em janeiro | 500 | 300 |
| Pendente vencido em dezembro | 0 | 200 |

Saldo realizado: 1.000 − 400 = **600**. Saldo projetado: 600 + 500 − 300 − 200 = **600**.

### Testes

- **Regras e API** (`npm test`), sem banco: bordas de valor, 29 de fevereiro, dia 31, liquidação dupla, geração repetida, canceladas nos relatórios e limites de período.
- **Banco** (`npm run test:db`), no PostgreSQL real: datas sem deslocamento de fuso, filtros, restrições e concorrência.
- **CI:** lint, formatação, tipos, os dois grupos de testes, build e a imagem Docker em execução.

## 5. Dificuldades encontradas

- **Imagem Docker que compilava, mas não iniciava.** O Prisma escolhe a extensão dos arquivos gerados lendo o `tsconfig.json`, que ainda não existia naquela etapa do build. Tudo funcionava localmente, e só o CI revelou o erro. A extensão agora é fixa no schema.
- **Rede do Docker na minha máquina.** Os containers não conseguiam acessar o npm por HTTPS, o que impediu o build local da imagem. A validação foi feita no GitHub Actions.
- **Vitest no Windows.** Os testes falhavam quando o terminal abria a pasta com `c:` minúsculo. O contorno está no README.
- **Versões das bibliotecas.** A versão padrão do Prisma no npm era um release candidate, e o `typescript-eslint` ainda não aceitava o TypeScript 7. As versões foram fixadas (D5).
- **Regras que mudaram no caminho.** Eu queria recusar contas já vencidas no cadastro, até considerar o boleto que venceu ontem e só foi lançado hoje (D26). Também permitia editar liquidadas, até perceber que isso alteraria relatórios de meses passados (D29).

## 6. Metodologia: vibe coding consciente

**Declaração:** usei IA (Claude Code, modelo Claude Opus 5.6) em todo o projeto. Ela escreveu o código, inclusive o das regras de negócio do núcleo, os testes, a interface, a infraestrutura e o texto inicial desta documentação. As regras de negócio foram decididas por mim.

A política do DEV1 diz que o candidato deve implementar e compreender as regras do núcleo. A IA me alertou para isso na primeira fase e recomendou que eu mesmo escrevesse essa parte. Decidi manter a metodologia (D1) porque acredito que saber conduzir uma IA já faz parte do trabalho de desenvolvimento, e registro a escolha aqui para que a avaliação seja feita com essa informação.

### Quem fez o quê

| Eu | IA |
| --- | --- |
| Defini a metodologia, o ciclo e os limites da IA | Levantou ambiguidades do edital e propôs opções com prós e contras |
| Escolhi a stack e todas as regras de negócio | Escreveu código, testes e documentação |
| Aprovei a modelagem e os testes da funcionalidade 1 | Executou as verificações e corrigiu as falhas |
| Revi regras ao perceber consequências (D29) | Alertou para conflitos entre decisões e com o edital |

### O que mudou durante o projeto

O plano era aprovar os testes antes de cada implementação e responder a perguntas de entendimento antes de cada commit. Isso aconteceu por completo na **funcionalidade 1**, com três rodadas de perguntas, nas quais errei algumas respostas e as revi.

Nas **funcionalidades 2 a 4 e nos diferenciais**, por causa do prazo, decidi primeiro todas as regras e deixei a revisão do código e o estudo para depois (D38). Portanto, esses testes não passaram pela minha aprovação prévia.

### Resultado

Os tempos estão em [ia/metricas.md](ia/metricas.md). A comparação tem limites: as estimativas sem IA a partir da Fase 2 foram feitas pela própria IA, e os tempos com IA são intervalos entre commits.

- **Onde a IA ajudou:** no volume de código e testes e, principalmente, em mostrar consequências de decisões que eu não tinha previsto, como na D15 e na D26.
- **Onde atrapalhou:** em problemas de ambiente, com uma correção do Vitest que não funcionou e um Dockerfile que só falhava ao iniciar.
- **O que custou:** velocidade de escrita não é velocidade de compreensão. Adiar a revisão acelerou a entrega e deixou o estudo como dívida.

O registro completo está em [ia/log-uso-ia.md](ia/log-uso-ia.md).

## 7. Melhorias futuras

- Valor efetivamente pago na liquidação, para registrar juros e descontos.
- Estorno de liquidação com histórico de alterações, no lugar de remover e lançar de novo.
- Autenticação e permissões por usuário.
- Paginação das listagens e soma dos relatórios feita pelo banco, quando o volume crescer.
- Geração automática das recorrências do mês seguinte.
- Aviso quando duas pessoas editam a mesma transação ao mesmo tempo. Hoje, vale a última gravação.

## 8. Conclusão

O sistema atende às quatro funcionalidades obrigatórias e responde às perguntas que a diretoria não conseguia responder: quanto há de saldo realizado, o que está vencido e como o saldo deve ficar. As garantias mais importantes, como não liquidar duas vezes e não duplicar recorrências, valem também com pedidos simultâneos e são verificadas no banco real.

As decisões mais difíceis não estavam no código, e sim nas regras: em que mês uma conta conta, o que é uma duplicata e o que pode mudar depois de liquidado.
