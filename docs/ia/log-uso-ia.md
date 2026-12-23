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
