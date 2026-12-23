# Log de uso de IA

Registro de todo uso de IA no projeto, atualizado ao fim de cada ciclo.

Ferramenta: Claude Code (modelo Claude Opus 5.6), na extensão do VS Code.

## 2026-12-22: Fase 0, estado atual

- **O que eu pedi:** leitura da pasta e do edital, verificação do git e da branch e criação de `docs/ia/`, seguindo a metodologia que defini no prompt inicial (papéis, regras, ciclo por feature e fases).
- **O que a IA gerou:** `docs/ia/log-uso-ia.md`, `docs/ia/decisoes.md` e `docs/ia/metricas.md`. Nenhum código.
- **O que eu decidi, alterei ou rejeitei:** mantive a metodologia em que a IA escreve o código, rejeitando a recomendação da IA de eu mesmo escrever o núcleo (D1). Deixei o PDF fora do repositório (D2) e mantive a pasta no OneDrive, rejeitando a sugestão de mover (D3). Autorizei a inicialização do git.
- **Erros da IA que eu peguei na revisão:** pendente de revisão.
- **Alerta levantado pela IA:** a política de IA do DEV1 (seção 3.1 do edital) diz que o candidato deve implementar as regras de negócio do núcleo. Decidi seguir com a IA escrevendo o código, ciente do alerta (ver D1 em `decisoes.md`).

## 2026-12-22: Fase 1, stack

- **O que eu pedi:** comparação de combinações de stack em uma tabela de trade-offs, pensando em 12 h, com recomendação.
- **O que a IA gerou:** comparação de três combinações, consulta das versões atuais no npm e atualização dos arquivos em `docs/ia/`. Nenhum código e nenhuma dependência instalada.
- **O que eu decidi, alterei ou rejeitei:** aceitei a stack recomendada (D4) e a fixação de versões (D5). Escrevi as justificativas de D1 e D2, e a IA as adaptou para o registro.
- **Erros da IA que eu peguei na revisão:** nenhum apontado.

## 2026-12-22: Fase 2, modelagem

- **O que eu pedi:** perguntas de decisão sobre a modelagem, estrutura de pastas por camadas e diagrama Mermaid.
- **O que a IA gerou:** 11 perguntas com opções e trade-offs, 3 perguntas de esclarecimento e `docs/arquitetura.md`. Nenhum código.
- **O que eu decidi, alterei ou rejeitei:** decidi D6 a D22 e aprovei a modelagem. Rejeitei a recomendação da IA de bloquear a edição e a remoção de transações liquidadas (D16). Escolhi inicialmente o vencimento como data de todas as métricas e mudei para liquidação no realizado depois que a IA apontou o conflito com o edital (D15).
- **Erros da IA que eu peguei na revisão:** pendente de revisão.

## 2026-12-22: Fase 3, infraestrutura

- **O que eu pedi:** instalação das dependências autorizadas, `docker-compose.yml` com o banco, schema e migration a partir das minhas decisões, configuração de testes e esqueleto do Swagger. Pedi também que a IA preenchesse os tempos das fases.
- **O que a IA gerou:** `package.json`, `docker-compose.yml`, configurações de TypeScript, ESLint, Prettier, Vitest e Prisma, `prisma/`, `src/app.ts`, `src/server.ts`, `src/config.ts`, `src/persistence/prisma-client.ts` e `tests/integration/docs.test.ts`. Nenhuma regra de negócio em código; as restrições de integridade estão na migration.
- **O que eu decidi, alterei ou rejeitei:** decidi D23 e D24, escrevi as justificativas de D21 e D22 e preenchi os tempos das Fases 0 e 1.
- **Erros da IA que eu peguei na revisão:** pendente de revisão.
- **Dificuldade encontrada:** no Windows, o Vitest falha se o terminal estiver em `c:` (minúsculo). A IA tentou corrigir pela configuração, não funcionou e a mudança foi desfeita. O contorno é usar `C:`.

## 2026-12-23: Fase 4, funcionalidade 1 (CRUD de transações)

- **O que eu pedi:** cadastro, consulta, edição, cancelamento e remoção de transações, seguindo o ciclo completo. Pedi também a publicação do repositório no GitHub.
- **O que a IA gerou:** os testes em `tests/`, aprovados por mim antes da implementação, e o código em `src/domain/`, `src/application/`, `src/http/` e `src/persistence/prisma-transaction-repository.ts`.
- **O que eu decidi, alterei ou rejeitei:** decidi D25 a D29. Eu queria recusar o cadastro de conta já vencida e mudei de ideia depois que a IA mostrou o caso do vencimento de ontem lançado hoje (D26). Ao responder às perguntas de entendimento, percebi que editar uma transação liquidada distorce relatórios passados e revi a D16 (D29).
- **Entendimento:** três rodadas de perguntas. Na primeira, errei quais arquivos mudam ao trocar de banco e se uma conta vencida pode ser cadastrada. Na segunda, errei ao dizer que o banco muda quando a conta vence e pedi explicação sobre cancelamentos simultâneos. Acertei tudo na terceira.
- **Erros da IA que eu peguei na revisão:** nenhum apontado.
- **Corrigido pela própria IA:** a mensagem de valor inválido saía em português de Portugal e pouco clara.

## 2026-12-23: Fase 4, funcionalidades 2 a 4

- **O que eu pedi:** contas a pagar e a receber, recorrências e relatórios. Por causa do prazo, pedi para implementar todo o escopo primeiro e deixar a revisão e o estudo para depois (D38).
- **O que a IA gerou:** o código em `src/` e os testes em `tests/` dessas funcionalidades.
- **O que eu decidi, alterei ou rejeitei:** decidi D30 a D38. Rejeitei a recomendação da IA de registrar o valor pago na liquidação (D33).
- **Entendimento:** adiado. Não aprovei previamente os testes destas funcionalidades nem respondi às perguntas de verificação.
- **Erros da IA que eu peguei na revisão:** revisão pendente.

## 2026-12-23: Fases 5 e 6, diferenciais e entrega

- **O que eu pedi:** todos os diferenciais do escopo e a documentação da entrega.
- **O que a IA gerou:** exportação em CSV, testes com PostgreSQL, interface em `public/`, `Dockerfile`, CI, README e relatório técnico.
- **O que eu decidi, alterei ou rejeitei:** escolhi a interface sem framework (D37).
- **Erros da IA que eu peguei na revisão:** revisão pendente.
- **Erros da IA encontrados pelas verificações:** a imagem Docker compilava, mas não iniciava, porque o Prisma gerava imports com a extensão errada. O CI revelou o problema.
