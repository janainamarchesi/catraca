# Spec: F02 — Compra assíncrona, lotação e "Meus ingressos"

> **Status**: Approved
> **Author**: Agente implementador (Claude Code) · **Date**: 2026-12-17 · **Ticket**: TICKET-F02
> **PRD feature**: F02 — Compra assíncrona, lotação e "Meus ingressos" · doc: `docs/PRD.md`
> **Repos impacted**: catraca

---

## 1. Problem

Sem compra, o produto não vende. A compra precisa nascer pendente e ocupar vaga imediatamente, mas a resposta do gateway chega segundos depois; se a vaga for reservada só na resposta, duas compras simultâneas podem vender o mesmo lugar. O participante também precisa ver o próprio ingresso com status e código.

---

## 2. Objective and Non-Objective

**Objective** — Entregar o motor de compra de um ingresso: reserva atômica de vaga (R05–R07), gateway simulado assíncrono (R08), código único e "Meus ingressos" (R09), com vitrine exibindo esgotado.

**Non-Objective** — Não entrega a API de parceiros (F03), check-in/painel (F04) nem cancelamento (F05). A vitrine aqui é o canal web; o motor será reutilizado por F03. Os critérios que citam a API ou o painel são cross-feature: a metade HTTP é coberta por F03 e a receita exibida, por F04.

**Contrato observável desta feature** — status na API: `pending`, `confirmed`, `declined`, `cancelled`, `refunded`; rótulos na UI: `pendente`, `confirmado`, `recusado`, `cancelado`, `estornado`. O gateway simulado decide pelo final do cartão: `0001` aprova em 2–5 s; `0002` recusa em 2–5 s; `0003` aprova em 30–40 s; `0004` recusa em 30–40 s; qualquer outro final recusa em 2–5 s. Cartão fora de 16 dígitos é rejeitado antes de criar ingresso.

---

## 3. Hypothesis

> Se a checagem de vaga e a criação do ingresso pendente ocorrerem na mesma seção síncrona e a resposta do gateway só alterar ingresso ainda pendente, então a lotação nunca será excedida e a confirmação chegará sem bloquear a compra, porque não há ponto de suspensão entre ler e gravar.

**Hypothesis premises** — what must be true for the hypothesis to hold:

- O processo é único e o event loop não intercala duas seções síncronas (ADR-001, ADR-002).
- O ingresso é a única fonte de ocupação; pendentes e confirmados contam, recusados e cancelados não.
- O preço é copiado para o ingresso no momento da compra e não é recalculado depois.

---

## 4. Alternatives Considered

| Alternative | Why it was rejected |
|---|---|
| Reservar a vaga apenas quando o gateway aprovar | Duas compras simultâneas veriam a mesma vaga livre; viola R06 e R07. |
| Bloquear a requisição até o gateway responder | O cartão 0003 prenderia a requisição por 30–40 s e violaria a resposta sem espera de R06. |

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Oversell sob concorrência | high | Seção crítica síncrona e teste de 30 compras simultâneas em duas rodadas. |
| Resposta tardia alterar ingresso já cancelado | high | Guarda status === pending no callback do gateway; teste após cancelamento (coberto também em F05). |
| Perda de timers em restart | medium | Aceito no MVP; ingresso pendente órfão é documentado e não é confirmado por engano. |

---

## 6. Current State vs Desired State

| Dimension | Current state | Desired state |
|---|---|---|
| Compra | não existe | um ingresso pendente por compra, com resposta imediata |
| Vaga | não controlada | ocupadas = pendentes + confirmados; nunca acima da lotação |
| Status do ingresso | não existe | pendente, confirmado ou recusado com rótulo e valor de API |

---

## 7. Acceptance Criteria

- [ ] **CA1** — Uma compra na vitrine com o cartão 4000000000000001 nasce pendente, fica confirmada em até 5 segundos e aparece em "Meus ingressos" com evento, status e código.
- [ ] **CA2** — Uma compra pendente ocupa vaga até a resposta do gateway; quando o gateway recusa, o ingresso fica recusado e a vaga é liberada.
- [ ] **CA3** — Sem vaga disponível, a vitrine exibe "Ingressos esgotados" e o motor de compra retorna sold_out; a resposta HTTP 409 da API de parceiros é coberta por F03.
- [ ] **CA4** — Em duas rodadas, cada uma em um evento novo com lotação 5, 30 chamadas concorrentes ao mesmo motor de compra resultam em exatamente 5 sucessos e 25 sold_out, e as vagas ocupadas nunca passam de 5. A execução HTTP equivalente pela API de parceiros é coberta por F03.
- [ ] **CA5** — Cada ingresso tem um código único e guarda o preço vigente no momento da compra; o painel de F04 soma esse preço, não o preço atual do evento.
- [ ] **CA6** — Um cartão sem exatamente 16 dígitos é rejeitado antes de qualquer ingresso ser criado.
- [ ] **CA7** — Um evento publicado por F01 aceita a compra de F02 e o ingresso aparece em "Meus ingressos"; um evento em rascunho não aceita compra.

---

## 8. Verification Map

| Criterion | Verification | Type | Evidence |
|---|---|---|---|
| CA1 | `tests/f02-purchase.test.js::CA1` | deterministic | npm test — tests/f02-purchase.test.js (CA1) |
| CA2 | `tests/f02-purchase.test.js::CA2` | deterministic | npm test — tests/f02-purchase.test.js (CA2) |
| CA3 | `tests/f02-purchase.test.js::CA3` | deterministic | npm test — tests/f02-purchase.test.js (CA3) |
| CA4 | `tests/f02-purchase.test.js::CA4` | deterministic | npm test — tests/f02-purchase.test.js (CA4) |
| CA5 | `tests/f02-purchase.test.js::CA5` | deterministic | npm test — tests/f02-purchase.test.js (CA5) |
| CA6 | `tests/f02-purchase.test.js::CA6` | deterministic | npm test — tests/f02-purchase.test.js (CA6) |
| CA7 | `tests/f02-purchase.test.js::CA7` | deterministic | npm test — tests/f02-purchase.test.js (CA7) |

---

## 9. Implementation Plan (high level)

| Repo | Area | What changes |
|---|---|---|
| catraca | `src/gateway.js` (create) | Gateway simulado por final de cartão e atraso configurável |
| catraca | `src/domain.js` (modify) | createPurchase, availableSeats, resolveGateway e listagem de ingressos do participante |
| catraca | `src/web.js` (modify) | Vitrine, detalhe do evento, compra e "Meus ingressos" |
| catraca | `src/server.js` (modify) | Rotas web de compra e meus ingressos |
| catraca | `tests/f02-purchase.test.js` (create) | Verificações CA1–CA7 e rajada de concorrência |

**Where the artifact lives — and which is the gate.** The artifact is the repository itself; there is no out-of-repo prompt or control-plane object. The gate is the verification map above; the record is `CHANGELOG.md` and the evaluation report committed with the feature.

**Commit step**: every task ends in a commit on `feat/TICKET-F02-f02-compra-assincrona` with `(TICKET-F02)` in the message.

---

## 10. Rollout and Rollback

| Item | Value |
|---|---|
| Rollout | direct — internal/local MVP, no flag |
| Rollback | revert the feature commit; the store is seeded on boot and contains no production data |
| User-visible? | yes, from the feature merge |

---

## 11. Out of Scope

- Compras pela API de parceiros (F03).
- Check-in, painel e cancelamento (F04, F05).
- Múltiplos ingressos por compra e mapa de assentos.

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
