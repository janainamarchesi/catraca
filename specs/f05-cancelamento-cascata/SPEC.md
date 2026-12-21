# Spec: F05 — Cancelamento em cascata

> **Status**: Approved
> **Author**: Agente implementador (Claude Code) · **Date**: 2026-12-17 · **Ticket**: TICKET-F05
> **PRD feature**: F05 — Cancelamento em cascata · doc: `docs/PRD.md`
> **Repos impacted**: catraca

---

## 1. Problem

Cancelar um evento publicado é irreversível e precisa converter todos os ingressos em até 10 segundos. Uma resposta do gateway que chega depois pode reabrir um ingresso estornado ou cancelado, e o painel passaria a somar receita que não existe.

---

## 2. Objective and Non-Objective

**Objective** — Implementar o cancelamento de evento publicado com bloqueio de venda/edição, cascata confirmado→estornado e pendente→cancelado em ≤10 s, guarda contra resposta tardia e painel pós-cancelamento correto.

**Non-Objective** — Não implementa cancelamento de ingresso pelo participante, reembolso real, nem reabertura de evento. O cancelamento é terminal. O relógio de referência é o instante da resposta do cancelamento; a cascata é síncrona no MVP, e o teste aceita qualquer implementação que conclua em até 10 s.

---

## 3. Hypothesis

> Se o cancelamento gravar um status terminal no evento e em cada ingresso, e o callback do gateway só agir sobre ingresso pending, então nenhuma resposta tardia reverterá a cascata, porque o estado terminal é verificado antes de qualquer transição.

**Hypothesis premises** — what must be true for the hypothesis to hold:

- A máquina de estados permite cancelled/refunded apenas a partir de pending/confirmed.
- O callback do gateway relê o ingresso antes de aplicar a resposta (ADR-003).
- O painel deriva de status; não há contador a corrigir à mão.

---

## 4. Alternatives Considered

| Alternative | Why it was rejected |
|---|---|
| Cancelar apenas o evento e deixar ingressos como estão | Check-in continuaria liberando e o painel contaria receita de evento cancelado; viola R11/R12. |
| Reembolsar e depois apagar ingressos | Perde a trilha de auditoria e o painel não teria Estornados; viola R12. |

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Resposta tardia reverter status | high | Guarda de status e teste com 45 s simulados após o cancelamento. |
| Evento cancelado ainda aceitar compra/edição | high | Checagem de status em toda rota; teste de 404 e de edição bloqueada. |
| Painel com receita residual | medium | Receita só de confirmados; teste de painel após cascata. |

---

## 6. Current State vs Desired State

| Dimension | Current state | Desired state |
|---|---|---|
| Cancelamento | não existe | terminal, com cascata em ≤10 s |
| Resposta tardia | não tratada | ignorada para ingresso cancelado ou estornado |
| Painel pós-cancelamento | não existe | zeros e Estornados igual ao número de confirmados |

---

## 7. Acceptance Criteria

- [ ] **CA1** — Cancelar um evento publicado o remove da vitrine e da API, recusa novas compras com 404 event_not_available e bloqueia edição e republicação.
- [ ] **CA2** — Em até 10 segundos contados da resposta do cancelamento, ingressos confirmados viram estornados e pendentes viram cancelados; depois que o gateway responde (45 s após a compra no modo padrão), nenhum status muda. Nos testes, `GATEWAY_TIME_SCALE=0.02` comprime 30–40 s para 600–800 ms; o limite de 10 s é medido com polling, não por leitura instantânea.
- [ ] **CA3** — Após o cancelamento, o painel mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 0,00 e Estornados igual ao número de ingressos confirmados no instante do cancelamento, incluindo os que já tinham passado pelo check-in.
- [ ] **CA4** — No evento cancelado, a página de gestão exibe "Evento cancelado" no lugar do campo de check-in; uma tentativa de POST de check-in com um código válido responde a mesma mensagem. Um código inexistente continua seguindo a primeira condição de R10 ("Ingresso inválido para este evento").
- [ ] **CA5** — O cancelamento de F05 converte ingressos de F02 (pendente para cancelado, confirmado para estornado) e ignora a resposta tardia do gateway.
- [ ] **CA6** — Após o cancelamento, o painel de F04 mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita 0 e Estornados N.

---

## 8. Verification Map

| Criterion | Verification | Type | Evidence |
|---|---|---|---|
| CA1 | `tests/f05-cancel.test.js::CA1` | deterministic | npm test — tests/f05-cancel.test.js (CA1) |
| CA2 | `tests/f05-cancel.test.js::CA2` | deterministic | npm test — tests/f05-cancel.test.js (CA2) |
| CA3 | `tests/f05-cancel.test.js::CA3` | deterministic | npm test — tests/f05-cancel.test.js (CA3) |
| CA4 | `tests/f05-cancel.test.js::CA4` | deterministic | npm test — tests/f05-cancel.test.js (CA4) |
| CA5 | `tests/f05-cancel.test.js::CA5` | deterministic | npm test — tests/f05-cancel.test.js (CA5) |
| CA6 | `tests/f05-cancel.test.js::CA6` | deterministic | npm test — tests/f05-cancel.test.js (CA6) |

---

## 9. Implementation Plan (high level)

| Repo | Area | What changes |
|---|---|---|
| catraca | `src/domain.js` (modify) | cancelEvent e guarda de status no callback |
| catraca | `src/web.js` (modify) | Ação de cancelar e estado da página de gestão |
| catraca | `src/server.js` (modify) | Rota de cancelamento |
| catraca | `tests/f05-cancel.test.js` (create) | Verificações CA1–CA6 |

**Where the artifact lives — and which is the gate.** The artifact is the repository itself; there is no out-of-repo prompt or control-plane object. The gate is the verification map above; the record is `CHANGELOG.md` and the evaluation report committed with the feature.

**Commit step**: every task ends in a commit on `feat/TICKET-F05-f05-cancelamento-cascata` with `(TICKET-F05)` in the message.

---

## 10. Rollout and Rollback

| Item | Value |
|---|---|
| Rollout | direct — internal/local MVP, no flag |
| Rollback | revert the feature commit; the store is seeded on boot and contains no production data |
| User-visible? | yes, from the feature merge |

---

## 11. Out of Scope

- Cancelamento pelo participante.
- Reembolso financeiro real.
- Republicação ou edição de evento cancelado.

---

## 12. Open Points

Nenhum ponto em aberto. As decisões técnicas necessárias estão nos ADRs e não bloqueiam a implementação.

---

## Review Output

| Stage | Reviewer | Findings | State |
|---|---|---|---|
| Comprehension | `witness-goldfish-comprehension` (essentials) | consolidado | applied |
| Design critique | `witness-goldfish-design` | — | not run (essentials) |
| Structure | `witness-goldfish-structural` | — | not run (essentials) |
| Verification | `witness-goldfish-verification-coverage` (essentials) | consolidado | applied |
| Readiness | `witness-goldfish-impl-readiness` (essentials) | consolidado | applied / accepted trade-off |
