# Spec: F04 — Check-in e painel do evento

> **Status**: Approved
> **Author**: Agente implementador (Claude Code) · **Date**: 2026-12-17 · **Ticket**: TICKET-F04
> **PRD feature**: F04 — Check-in e painel do evento · doc: `docs/PRD.md`
> **Repos impacted**: catraca

---

## 1. Problem

O organizador precisa liberar a entrada e enxergar os números do evento. Uma mensagem de check-in fora de ordem ou um painel que soma estorno como receita faz o organizador tomar decisões erradas e é uma das falhas da primeira tentativa.

---

## 2. Objective and Non-Objective

**Objective** — Implementar o check-in com a precedência exata de R10 e o painel com as definições de R12, sempre restritos ao organizador dono.

**Non-Objective** — Não implementa cancelamento (F05), não altera a compra e não cria um segundo cálculo de ocupação; o painel lê o mesmo estado dos ingressos. Os estados `cancelled` e `refunded` usados em CA1/CA2 são produzidos por F05; a verificação dessas partes é feita na main, depois da wave 4, ou com fixtures diretos no store. O painel soma `ticket.priceCents`, o preço gravado na compra (R12).

---

## 3. Hypothesis

> Se o check-in avaliar as condições na ordem de R10 e o painel derivar todos os números do estado dos ingressos, então as mensagens e os totais coincidirão com o fluxo do avaliador, porque não há contadores paralelos.

**Hypothesis premises** — what must be true for the hypothesis to hold:

- O ingresso tem status e checkedIn como campos separados.
- O evento tem status draft, published ou cancelled; o dono é resolvido por organizerId.
- A receita usa o preço gravado no ingresso, não o preço atual do evento.

---

## 4. Alternatives Considered

| Alternative | Why it was rejected |
|---|---|
| Um contador incremental por painel | Contadores paralelos divergem após recusa, cancelamento ou correção; derivar do estado é auditável. |
| Check-in que só verifica se o código existe | Ignoraria evento cancelado, ingresso não confirmado e reutilização, violando R10. |

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Ordem de mensagens trocada | high | Teste de matriz com as cinco situações, incluindo evento cancelado. |
| Painel somar estorno como receita | high | Receita filtra status confirmed; teste após cancelamento (F05). |
| Acesso cruzado ao painel | medium | requireOwnedEvent em toda rota; teste com organizador B. |

---

## 6. Current State vs Desired State

| Dimension | Current state | Desired state |
|---|---|---|
| Check-in | não existe | mensagem exata da primeira condição verdadeira de R10 |
| Painel | não existe | números derivados dos ingressos, incluindo check-ins e estornados |
| Acesso | inexistente | somente o organizador dono |

---

## 7. Acceptance Criteria

- [ ] **CA1** — O check-in exibe a mensagem exata da primeira condição verdadeira de R10: código inexistente ou de outro evento → "Ingresso inválido para este evento"; evento cancelado → "Evento cancelado"; ingresso não confirmado → "Ingresso não confirmado"; já utilizado → "Ingresso já utilizado"; caso contrário → "Entrada liberada".
- [ ] **CA2** — O painel mostra Confirmados (incluindo os que passaram pelo check-in), Pendentes, Check-ins, Vagas disponíveis, Receita pelo preço gravado em cada compra e Estornados, batendo com o estado dos ingressos.
- [ ] **CA3** — O check-in e o painel só estão disponíveis ao organizador dono do evento: outro organizador recebe 404; participante e visitante recebem 403.
- [ ] **CA4** — Um check-in bem-sucedido marca checkedIn (verificável na consulta do ingresso) e incrementa Check-ins, mantendo o ingresso em Confirmados.
- [ ] **CA5** — O organizador dono do evento criado em F01 usa check-in e painel; outro organizador recebe 404 no painel e no check-in.
- [ ] **CA6** — Um ingresso confirmado em F02 pode ser usado no check-in de F04 e conta em Confirmados e Check-ins.

---

## 8. Verification Map

| Criterion | Verification | Type | Evidence |
|---|---|---|---|
| CA1 | `tests/f04-checkin-panel.test.js::CA1` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA1) |
| CA2 | `tests/f04-checkin-panel.test.js::CA2` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA2) |
| CA3 | `tests/f04-checkin-panel.test.js::CA3` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA3) |
| CA4 | `tests/f04-checkin-panel.test.js::CA4` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA4) |
| CA5 | `tests/f04-checkin-panel.test.js::CA5` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA5) |
| CA6 | `tests/f04-checkin-panel.test.js::CA6` | deterministic | npm test — tests/f04-checkin-panel.test.js (CA6) |

---

## 9. Implementation Plan (high level)

| Repo | Area | What changes |
|---|---|---|
| catraca | `src/domain.js` (modify) | checkIn, panel, contadores derivados |
| catraca | `src/web.js` (modify) | Página de gestão com check-in e painel |
| catraca | `src/server.js` (modify) | Rotas de check-in e painel |
| catraca | `tests/f04-checkin-panel.test.js` (create) | Verificações CA1–CA6 |

**Where the artifact lives — and which is the gate.** The artifact is the repository itself; there is no out-of-repo prompt or control-plane object. The gate is the verification map above; the record is `CHANGELOG.md` and the evaluation report committed with the feature.

**Commit step**: every task ends in a commit on `feat/TICKET-F04-f04-checkin-painel` with `(TICKET-F04)` in the message.

---

## 10. Rollout and Rollback

| Item | Value |
|---|---|
| Rollout | direct — internal/local MVP, no flag |
| Rollback | revert the feature commit; the store is seeded on boot and contains no production data |
| User-visible? | yes, from the feature merge |

---

## 11. Out of Scope

- Cancelamento e estorno (F05).
- Relatórios exportáveis.
- Check-in por QR code ou leitor.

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
