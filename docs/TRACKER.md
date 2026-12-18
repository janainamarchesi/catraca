# Traceability Tracker — Catraca MVP

Cross-reference entre cada item dos documentos e sua origem no brief ou no código.

**Legenda**

- `Fonte = BRIEF` → `Localização` é uma âncora de [`design/SOURCE.md`](design/SOURCE.md).
- `Fonte = CODIGO` → `Localização` é o caminho real de um arquivo do repositório.
- Fontes permitidas pela configuração: **BRIEF** e **CODIGO**.
- Derivações de engenharia ficam no Apêndice A, fora desta tabela.

---

## PRD

| ID | Documento | Tipo | Conteúdo (resumo) | Fonte | Localização |
|---|---|---|---|---|---|
| PRD-01 | `docs/PRD.md` | Contexto | Produto vende ingressos para eventos pequenos; primeira tentativa falhou quando as features se encontraram | BRIEF | `[INTRO] Brief` |
| PRD-02 | `docs/PRD.md` | Objetivo | Entregar produto, PRD, specs, relatórios, estado, harness e wave paralela | BRIEF | `[OBJ] Brief` |
| PRD-03 | `docs/PRD.md` | Escopo | Regras R01–R13 são a fonte de verdade; stack e modelagem são decisão do time | BRIEF | `[BRIEF] Brief` |
| PRD-04 | `docs/PRD.md` | RF-01 | Evento: nome, data futura, local, lotação ≥ 1, preço > 0 | BRIEF | `[R01] Fundadora` |
| PRD-05 | `docs/PRD.md` | RF-02 | Rascunho por padrão; só publicado e não cancelado aparece e vende | BRIEF | `[R02] Fundadora` |
| PRD-06 | `docs/PRD.md` | RF-03 | Lotação não abaixo das ocupadas; preço novo só para compras novas | BRIEF | `[R03] Fundadora` |
| PRD-07 | `docs/PRD.md` | RF-04 | URL própria de gestão por evento | BRIEF | `[R04] Fundadora` |
| PRD-08 | `docs/PRD.md` | RF-05 | Ocupadas = pendentes + confirmados; disponíveis = lotação − ocupadas | BRIEF | `[R05] Fundadora` |
| PRD-09 | `docs/PRD.md` | RF-06 | Compra de um ingresso, pendente, ocupa vaga, responde sem esperar gateway | BRIEF | `[R06] Fundadora` |
| PRD-10 | `docs/PRD.md` | RF-07 | Esgotado na vitrine; `sold_out` na API; sem ultrapassar a lotação | BRIEF | `[R07] Fundadora` |
| PRD-11 | `docs/PRD.md` | RF-08 | Aprovação confirma; recusa recusa e libera vaga | BRIEF | `[R08] Fundadora` |
| PRD-12 | `docs/PRD.md` | RF-09 | Código único e "Meus ingressos" com evento, status e código | BRIEF | `[R09] Fundadora` |
| PRD-13 | `docs/PRD.md` | RF-10 | Mensagens de check-in na ordem definida | BRIEF | `[R10] Fundadora` |
| PRD-14 | `docs/PRD.md` | RF-11 | Cancelamento irreversível com cascata em ≤ 10 s e resposta tardia ignorada | BRIEF | `[R11] Fundadora` |
| PRD-15 | `docs/PRD.md` | RF-12 | Definições do painel, incluindo receita pelo preço da compra | BRIEF | `[R12] Fundadora` |
| PRD-16 | `docs/PRD.md` | RF-13 | Isolamento do organizador por lista e URL direta | BRIEF | `[R13] Fundadora` |
| PRD-17 | `docs/PRD.md` | RF-14 | Contrato fixo da API e códigos de erro | BRIEF | `[API] Brief` |
| PRD-18 | `docs/PRD.md` | RF-15 | Harness, seed idempotente e AGENTS.md | BRIEF | `[REQ-3] Avaliador` |
| PRD-19 | `docs/PRD.md` | RF-16 | Avaliação independente e arquivo de estado | BRIEF | `[REQ-5] Avaliador` |
| PRD-20 | `docs/PRD.md` | NFR | Máquina do avaliador tem Docker, Git e Node LTS | BRIEF | `[TEC] Brief` |
| PRD-21 | `docs/PRD.md` | Fora de escopo | Itens descartados (deploy, gateway real, mobile, cadastro de organizador etc.) | BRIEF | `[ESCOPO] Brief` |
| PRD-22 | `docs/PRD.md` | Métrica | 30 compras simultâneas → 5×202 + 25×409; cancelamento ≤ 10 s | BRIEF | `[CRITERIOS] Brief` |
| PRD-23 | `docs/PRD.md` | Métrica | Fluxo do avaliador de 18 passos é a cobrança final | BRIEF | `[FLUXO] Brief` |
| PRD-24 | `docs/PRD.md` | Entrega | README com como rodar, endereços, credenciais, mapa, decisões e PRs | BRIEF | `[ENTREGA] Brief` |
| PRD-25 | `docs/PRD.md` | Restrição | Atraso do gateway configurável em teste; padrão segue a lista | BRIEF | `[DICAS] Brief` |
| PRD-26 | `docs/PRD.md` | Features | PRD com ≥5 features, dependências, waves e cross-feature | BRIEF | `[REQ-1] Avaliador` |
| PRD-27 | `docs/PRD.md` | Processo | Spec, plano e contrato por feature | BRIEF | `[REQ-2] Avaliador` |
| PRD-28 | `docs/PRD.md` | Processo | Wave com ≥2 features integrada por PRs | BRIEF | `[REQ-4] Avaliador` |
| PRD-29 | `docs/PRD.md` | Processo | Arquivo de estado por feature | BRIEF | `[REQ-6] Avaliador` |

---

## ADRs

| ID | Documento | Tipo | Conteúdo (resumo) | Fonte | Localização |
|---|---|---|---|---|---|
| ADR-001-01 | `docs/adrs/ADR-001-node-sem-dependencias.md` | Decisão | Node sem dependências, processo único, JSON | BRIEF | `[TEC] Brief` |
| ADR-001-02 | `docs/adrs/ADR-001-node-sem-dependencias.md` | Decisão | Clone limpo sobe com um comando | BRIEF | `[REQ-3] Avaliador` |
| ADR-002-01 | `docs/adrs/ADR-002-secao-critica-sincrona.md` | Decisão | Seção crítica síncrona para R07 | BRIEF | `[R07] Fundadora` |
| ADR-002-02 | `docs/adrs/ADR-002-secao-critica-sincrona.md` | Decisão | Compra pendente ocupa vaga antes do gateway | BRIEF | `[R06] Fundadora` |
| ADR-003-01 | `docs/adrs/ADR-003-gateway-assincrono-com-guarda.md` | Decisão | Timer assíncrono com guarda de status | BRIEF | `[R08] Fundadora` |
| ADR-003-02 | `docs/adrs/ADR-003-gateway-assincrono-com-guarda.md` | Decisão | Resposta tardia não altera status cancelado/estornado | BRIEF | `[R11] Fundadora` |
| ADR-003-03 | `docs/adrs/ADR-003-gateway-assincrono-com-guarda.md` | Decisão | Atraso padrão pelo final do cartão | BRIEF | `[GATEWAY] Brief` |
| ADR-004-01 | `docs/adrs/ADR-004-html-servidor-cookie-assinado.md` | Decisão | HTML no servidor e cookie assinado | BRIEF | `[R04] Fundadora` |
| ADR-004-02 | `docs/adrs/ADR-004-html-servidor-cookie-assinado.md` | Decisão | Sem design avaliado; recarregar basta | BRIEF | `[ESCOPO] Brief` |
| ADR-005-01 | `docs/adrs/ADR-005-api-parceiros-adaptador-fino.md` | Decisão | API como adaptador do motor de compra | BRIEF | `[API] Brief` |
| ADR-005-02 | `docs/adrs/ADR-005-api-parceiros-adaptador-fino.md` | Decisão | Compras da API contam como as da vitrine | BRIEF | `[API] Brief` |

---

## Código

| ID | Documento | Tipo | Conteúdo (resumo) | Fonte | Localização |
|---|---|---|---|---|---|
| CODE-01 | `src/domain.js` | Código | Motor de compra, vaga, gateway, check-in, painel e cancelamento | CODIGO | `src/domain.js` |
| CODE-02 | `src/store.js` | Código | Persistência JSON com escrita atômica e seed | CODIGO | `src/store.js` |
| CODE-03 | `src/gateway.js` | Código | Gateway simulado por final de cartão | CODIGO | `src/gateway.js` |
| CODE-04 | `src/partner-api.js` | Código | Contrato fixo da API de parceiros | CODIGO | `src/partner-api.js` |
| CODE-05 | `src/web.js` | Código | Vitrine, conta, compra, meus ingressos e área do organizador | CODIGO | `src/web.js` |
| CODE-06 | `src/auth.js` | Código | Hash de senha e sessão assinada | CODIGO | `src/auth.js` |
| CODE-07 | `src/seed.js` | Código | Seed idempotente de organizadores, participante e chave | CODIGO | `src/seed.js` |
| CODE-08 | `tests/f01-core.test.js` | Código | Testes do núcleo, eventos e isolamento | CODIGO | `tests/f01-core.test.js` |
| CODE-09 | `tests/f02-purchase.test.js` | Código | Testes de compra, gateway e concorrência | CODIGO | `tests/f02-purchase.test.js` |
| CODE-10 | `tests/f03-partner.test.js` | Código | Testes do contrato da API | CODIGO | `tests/f03-partner.test.js` |
| CODE-11 | `tests/f04-checkin-panel.test.js` | Código | Testes de UI, check-in e painel | CODIGO | `tests/f04-checkin-panel.test.js` |
| CODE-12 | `tests/f05-cancel.test.js` | Código | Testes da cascata de cancelamento | CODIGO | `tests/f05-cancel.test.js` |

---

## Coverage summary

| Métrica | Valor | Requisito |
|---|---|---|
| Total de linhas rastreáveis | — | — |
| Linhas com `Fonte = BRIEF` | — | — |
| Linhas com `Fonte = CODIGO` | — | ≥ 5 |
| Percentual de localizadores válidos | — | ≥ 70% |
| Percentual com localização verificável | — | — |

> Os números são recalculados pelo validador (`node scripts/verify.mjs . docs/design/coc.config.json --summary`).

---

## Apêndice A — Derivações de engenharia

Itens que são elaboração do autor e não têm âncora direta no brief. Ficam fora da tabela para não serem confundidos com fatos.

| ID | Documento | Tipo | Resumo | Nota |
|---|---|---|---|---|
| DER-01 | ADR-001 | Decisão | Node sem dependências, JSON e processo único | O brief delega stack (`[BRIEF] Brief`); escolha guiada por `[TEC] Brief` e pelo requisito de subir com um comando. |
| DER-02 | ADR-002 | Decisão | Seção crítica síncrona | Técnica escolhida para satisfazer R07; o brief pede que a garantia seja pesquisada e provada. |
| DER-03 | ADR-003 | Decisão | Timers com guarda de status | Implementação escolhida para R06/R08/R11. |
| DER-04 | ADR-004 | Decisão | HTML no servidor e cookie assinado | O brief não fixa UI; escolha guiada por `[ESCOPO] Brief`. |
| DER-05 | ADR-005 | Decisão | Adaptador fino da API | Escolha guiada por `[API] Brief` e pela falha de integração descrita em `[INTRO] Brief`. |
| DER-06 | PRD §13 | Decomposição | Features F01–F05 e waves | O brief exige ≥5 features e waves, mas não define a divisão (`[REQ-1] Avaliador`). |
| DER-07 | PRD §14 | Critérios | Critérios CA-F01..CA-F05 e CA-XF-01..07 | Derivados dos critérios do brief e das regras; a numeração é nossa. |
