# Spec: F03 — API de parceiros

> **Status**: Approved
> **Author**: Agente implementador (Claude Code) · **Date**: 2026-12-17 · **Ticket**: TICKET-F03
> **PRD feature**: F03 — API de parceiros · doc: `docs/PRD.md`
> **Repos impacted**: catraca

---

## 1. Problem

Parceiros vendem pela API com contrato fixo, e o avaliador a exercita por curl. Uma API que reimplemente vaga ou status divergiria da vitrine e contaminaria painel, check-in e cancelamento — a falha de integração que o desafio descreve.

---

## 2. Objective and Non-Objective

**Objective** — Implementar as três rotas fixas com autenticação por X-Api-Key, validação na ordem do contrato e compras que usam o mesmo motor de F02.

**Non-Objective** — Não cria um serviço separado, não duplica regra de venda e não expõe rotas além das três do contrato. O adaptador é `handlePartnerApi(req, res, ctx)` em `src/partner-api.js` e chama `createPurchase` do mesmo motor de F02. `availableSeats` é `max(0, lotação − (pendentes + confirmados))`, e zero em evento cancelado (R05).

---

## 3. Hypothesis

> Se a API for um adaptador fino sobre createPurchase, então compras de parceiros contarão em lotação, painel, check-in e cancelamento sem código duplicado, porque só existe um caminho de escrita de ingresso.

**Hypothesis premises** — what must be true for the hypothesis to hold:

- O motor de compra de F02 é estável e aceita channel partner com userId nulo.
- A chave de parceiro vem da configuração/seed, não do corpo da requisição.
- A ordem dos erros é validada antes de qualquer efeito de estado.
- O contrato HTTP (CA1–CA3, CA5) é independente de F04/F05. CA4 e CA7 são cross-feature: verificam que a compra da API aparece no painel, no check-in e no cancelamento quando F04/F05 estão na main; a verificação roda na main, depois da wave 4.

---

## 4. Alternatives Considered

| Alternative | Why it was rejected |
|---|---|
| Serviço separado para parceiros | Exigiria sincronizar dois stores e criaria a divergência que o desafio quer evitar. |
| Duplicar a checagem de vaga no handler | Duas fontes de verdade para ocupação; uma correção em F02 não chegaria à API. |

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Divergência entre canais | high | Adaptador chama createPurchase; teste compara compra web e API no mesmo evento. |
| Ordem de erro errada | medium | Teste de matriz 401 → 422 → 404 → 409. |
| Chave vazando em log | medium | Nunca logar o valor de X-Api-Key; comparação em tempo constante. |

---

## 6. Current State vs Desired State

| Dimension | Current state | Desired state |
|---|---|---|
| API de parceiros | não existe | três rotas com contrato fixo |
| Autenticação | não existe | X-Api-Key obrigatória em todas as rotas |
| Compra de parceiro | não existe | mesmo motor da vitrine, sem conta de participante |

---

## 7. Acceptance Criteria

- [ ] **CA1** — GET /api/partner/events responde 200 com um array JSON contendo apenas eventos publicados e não cancelados; cada item tem id, name, startsAt, priceCents e availableSeats conforme R05.
- [ ] **CA2** — POST /api/partner/events/{eventId}/purchases recebe `{"buyerEmail","cardNumber"}` e retorna 202 com `{"ticketId","code","status":"pending"}`; os erros são 401 `{"error":"unauthorized"}`, 422 `{"error":"invalid_request"}`, 404 `{"error":"event_not_available"}` e 409 `{"error":"sold_out"}`, nessa ordem de verificação.
- [ ] **CA3** — GET /api/partner/tickets/{ticketId} responde 200 com ticketId, code, eventId, status e checkedIn; um id inexistente responde 404 com `{"error":"ticket_not_found"}`.
- [ ] **CA4** — Quando F04/F05 estão presentes na main, compras pela API contam na lotação, no painel, no check-in e no cancelamento exatamente como as da vitrine.
- [ ] **CA5** — Sem X-Api-Key ou com chave inválida, as três rotas respondem 401 com unauthorized.
- [ ] **CA6** — Um evento publicado por F01 aparece em GET /api/partner/events com availableSeats; um rascunho e um cancelado não aparecem.
- [ ] **CA7** — Uma compra feita pela API usa o motor de F02: ocupa vaga, respeita sold_out e, quando F04/F05 estão na main, é visível no painel, no check-in e no cancelamento.

---

## 8. Verification Map

| Criterion | Verification | Type | Evidence |
|---|---|---|---|
| CA1 | `tests/f03-partner.test.js::CA1` | deterministic | npm test — tests/f03-partner.test.js (CA1) |
| CA2 | `tests/f03-partner.test.js::CA2` | deterministic | npm test — tests/f03-partner.test.js (CA2) |
| CA3 | `tests/f03-partner.test.js::CA3` | deterministic | npm test — tests/f03-partner.test.js (CA3) |
| CA4 | `tests/f03-partner.test.js::CA4` | deterministic | npm test — tests/f03-partner.test.js (CA4) |
| CA5 | `tests/f03-partner.test.js::CA5` | deterministic | npm test — tests/f03-partner.test.js (CA5) |
| CA6 | `tests/f03-partner.test.js::CA6` | deterministic | npm test — tests/f03-partner.test.js (CA6) |
| CA7 | `tests/f03-partner.test.js::CA7` | deterministic | npm test — tests/f03-partner.test.js (CA7) |

---

## 9. Implementation Plan (high level)

| Repo | Area | What changes |
|---|---|---|
| catraca | `src/partner-api.js` (create) | Adaptador das três rotas, autenticação e tradução de erros |
| catraca | `src/http.js` (modify) | Respostas JSON e leitura de X-Api-Key |
| catraca | `src/server.js` (modify) | Registro das rotas /api/partner/* |
| catraca | `tests/f03-partner.test.js` (create) | Verificações CA1–CA7 |

**Where the artifact lives — and which is the gate.** The artifact is the repository itself; there is no out-of-repo prompt or control-plane object. The gate is the verification map above; the record is `CHANGELOG.md` and the evaluation report committed with the feature.

**Commit step**: every task ends in a commit on `feat/TICKET-F03-f03-api-parceiros` with `(TICKET-F03)` in the message.

---

## 10. Rollout and Rollback

| Item | Value |
|---|---|
| Rollout | direct — internal/local MVP, no flag |
| Rollback | revert the feature commit; the store is seeded on boot and contains no production data |
| User-visible? | yes, from the feature merge |

---

## 11. Out of Scope

- Rotas além das três do contrato.
- Autenticação por usuário parceiro ou OAuth.
- Webhooks para parceiros.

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
