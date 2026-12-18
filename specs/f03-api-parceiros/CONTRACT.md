# Contract: F03 — API de parceiros

*Generated together with the spec. Manual edits are overwritten on regeneration.*

> **Spec**: `specs/f03-api-parceiros/SPEC.md`
> **Plan**: `specs/f03-api-parceiros/PLAN.md`

---

## Prerequisites

### Running services

- the service running at `http://localhost:3000`, started by the documented harness, with the seed loaded.

### Persistent state

- the seeded accounts: organizer A, organizer B and one participant (see `README.md`).
- the partner key in the environment/seed, documented in `README.md`.

### Static inputs

- `tests/helpers.js` provides a fresh temporary data directory and an HTTP client with a cookie jar.

### Configuration

- `GATEWAY_TIME_SCALE` is set to a small value only in automated tests; the default is `1`.

### External dependencies

- payment gateway → simulated (in-process).
- database → JSON file (real, temporary in tests).

---

## Quality Gates

- **G0 Spec** — `specs/f03-api-parceiros/SPEC.md` exists, is linked to TICKET-F03, and has the consolidated review
- **G1 Static** — `npm run lint` — no syntax errors
- **G2 Unit tests** — `npm test` — 0 failures
- **G3 Behavior verification** — the entries in §8 of the spec — every criterion PASS with evidence
- **G4 Review** — code review + repo standards — findings resolved
- **G5 Changelog + MR** — release note recorded — MR open, no merge

---

## Coverage Manifesto

| Criterion (verbatim from the spec) | Covered by |
|---|---|
| GET /api/partner/events responde 200 com um array JSON contendo apenas eventos publicados e não cancelados; cada item tem id, name, startsAt, priceCents e availableSeats conforme R05. | `tests/f03-partner.test.js::CA1` |
| POST /api/partner/events/{eventId}/purchases recebe `{"buyerEmail","cardNumber"}` e retorna 202 com `{"ticketId","code","status":"pending"}`; os erros são 401 `{"error":"unauthorized"}`, 422 `{"error":"invalid_request"}`, 404 `{"error":"event_not_available"}` e 409 `{"error":"sold_out"}`, nessa ordem de verificação. | `tests/f03-partner.test.js::CA2` |
| GET /api/partner/tickets/{ticketId} responde 200 com ticketId, code, eventId, status e checkedIn; um id inexistente responde 404 com `{"error":"ticket_not_found"}`. | `tests/f03-partner.test.js::CA3` |
| Quando F04/F05 estão presentes na main, compras pela API contam na lotação, no painel, no check-in e no cancelamento exatamente como as da vitrine. | `tests/f03-partner.test.js::CA4` |
| Sem X-Api-Key ou com chave inválida, as três rotas respondem 401 com unauthorized. | `tests/f03-partner.test.js::CA5` |
| Um evento publicado por F01 aparece em GET /api/partner/events com availableSeats; um rascunho e um cancelado não aparecem. | `tests/f03-partner.test.js::CA6` |
| Uma compra feita pela API usa o motor de F02: ocupa vaga, respeita sold_out e, quando F04/F05 estão na main, é visível no painel, no check-in e no cancelamento. | `tests/f03-partner.test.js::CA7` |

**Hard gate**: if any acceptance criterion has no coverage, nothing is saved.

---

## Surfaces

### Request and response

- **id**: `BE-F03-01`
- **given**: evento publicado com 1 vaga
- **when**: POST /api/partner/events/{id}/purchases com `X-Api-Key` válida e corpo `{"buyerEmail":"ana@example.com","cardNumber":"4000000000000001"}`
- **then**:
  - a resposta é 202 com `{"ticketId":"tkt_...","code":"...","status":"pending"}`
  - availableSeats cai para 0
- **evidence**: `tests/f03-partner.test.js::CA2`

### Request and response

- **id**: `BE-F03-03`
- **given**: um evento publicado e sem vaga, e um eventId inexistente
- **when**: POST de compra com corpo inválido, depois válido em id inexistente, depois válido no evento esgotado
- **then**:
  - corpo inválido → 422 `{"error":"invalid_request"}`
  - id inexistente → 404 `{"error":"event_not_available"}`
  - sem vaga → 409 `{"error":"sold_out"}`
- **evidence**: `tests/f03-partner.test.js::CA2`

### Request and response

- **id**: `BE-F03-02`
- **given**: três rotas
- **when**: requisição sem X-Api-Key
- **then**:
  - 401 com {"error":"unauthorized"}
  - nenhum efeito de estado
- **evidence**: `tests/f03-partner.test.js::CA5`

### Data change

- **id**: `DB-F03-01`
- **given**: evento publicado e rascunho
- **when**: GET /api/partner/events
- **then**:
  - somente o publicado aparece
  - o rascunho não aparece
- **evidence**: `tests/f03-partner.test.js::CA1`

---

## Anti-patterns (what not to write)

- a `then` that only repeats the `when`
- an item per internal helper — the contract describes the boundary
- "the test passes" as the `then`
- an operational premise (the harness creates it; the contract only declares it)
- a criterion that depends on a feature outside this spec's scope
