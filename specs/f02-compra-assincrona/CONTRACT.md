# Contract: F02 — Compra assíncrona, lotação e "Meus ingressos"

*Generated together with the spec. Manual edits are overwritten on regeneration.*

> **Spec**: `specs/f02-compra-assincrona/SPEC.md`
> **Plan**: `specs/f02-compra-assincrona/PLAN.md`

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

- **G0 Spec** — `specs/f02-compra-assincrona/SPEC.md` exists, is linked to TICKET-F02, and has the consolidated review
- **G1 Static** — `npm run lint` — no syntax errors
- **G2 Unit tests** — `npm test` — 0 failures
- **G3 Behavior verification** — the entries in §8 of the spec — every criterion PASS with evidence
- **G4 Review** — code review + repo standards — findings resolved
- **G5 Changelog + MR** — release note recorded — MR open, no merge

---

## Coverage Manifesto

| Criterion (verbatim from the spec) | Covered by |
|---|---|
| Uma compra na vitrine com o cartão 4000000000000001 nasce pendente, fica confirmada em até 5 segundos e aparece em "Meus ingressos" com evento, status e código. | `tests/f02-purchase.test.js::CA1` |
| Uma compra pendente ocupa vaga até a resposta do gateway; quando o gateway recusa, o ingresso fica recusado e a vaga é liberada. | `tests/f02-purchase.test.js::CA2` |
| Sem vaga disponível, a vitrine exibe "Ingressos esgotados" e o motor de compra retorna sold_out; a resposta HTTP 409 da API de parceiros é coberta por F03. | `tests/f02-purchase.test.js::CA3` |
| Em duas rodadas, cada uma em um evento novo com lotação 5, 30 chamadas concorrentes ao mesmo motor de compra resultam em exatamente 5 sucessos e 25 sold_out, e as vagas ocupadas nunca passam de 5. A execução HTTP equivalente pela API de parceiros é coberta por F03. | `tests/f02-purchase.test.js::CA4` |
| Cada ingresso tem um código único e guarda o preço vigente no momento da compra; o painel de F04 soma esse preço, não o preço atual do evento. | `tests/f02-purchase.test.js::CA5` |
| Um cartão sem exatamente 16 dígitos é rejeitado antes de qualquer ingresso ser criado. | `tests/f02-purchase.test.js::CA6` |
| Um evento publicado por F01 aceita a compra de F02 e o ingresso aparece em "Meus ingressos"; um evento em rascunho não aceita compra. | `tests/f02-purchase.test.js::CA7` |

**Hard gate**: if any acceptance criterion has no coverage, nothing is saved.

**Cross-feature notes**: CA3 and CA4 verify the engine and the showcase; the partner-API HTTP surface (409 `sold_out` and 30 concurrent `202`/`409`) is covered by F03's contract. CA5 verifies the price snapshot on the ticket; the panel rendering is covered by F04's contract.

---

## Surfaces

### UI flow

- **id**: `UI-F02-01`
- **given**: participante logado na vitrine de um evento com vaga
- **when**: compra com o cartão 4000000000000001
- **then**:
  - a página responde sem esperar o gateway
  - o ingresso aparece pendente e depois confirmado em até 5 s
  - o código é exibido
- **evidence**: `tests/f02-purchase.test.js::CA1`

### Request and response

- **id**: `BE-F02-01`
- **given**: evento com lotação 5 e nenhuma compra
- **when**: 30 POST simultâneos de compra
- **then**:
  - exatamente 5 respostas 202
  - exatamente 25 respostas 409 sold_out
  - ocupadas = 5
- **evidence**: `tests/f02-purchase.test.js::CA4`

### Data change

- **id**: `DB-F02-01`
- **given**: ingresso pendente
- **when**: gateway recusa
- **then**:
  - o ingresso fica declined
  - a vaga é liberada
- **evidence**: `tests/f02-purchase.test.js::CA2`

### Request and response

- **id**: `BE-F02-02`
- **given**: evento publicado com uma vaga e um ingresso pendente
- **when**: novo POST de compra com cartão válido
- **then**:
  - a resposta é 409 com `{"error":"sold_out"}`
  - nenhum ingresso novo é criado
- **evidence**: `tests/f02-purchase.test.js::CA3`

### Request and response

- **id**: `BE-F02-03`
- **given**: evento publicado com vaga
- **when**: POST de compra com `cardNumber` de 3 dígitos
- **then**:
  - a resposta é 422 com `{"error":"invalid_request"}`
  - o número de ingressos não muda
- **evidence**: `tests/f02-purchase.test.js::CA6`

### UI flow

- **id**: `UI-F02-02`
- **given**: evento em rascunho
- **when**: o participante tenta abrir a compra pela vitrine
- **then**:
  - a página do evento responde como inexistente
  - nenhum ingresso é criado
- **evidence**: `tests/f02-purchase.test.js::CA7`

---

## Anti-patterns (what not to write)

- a `then` that only repeats the `when`
- an item per internal helper — the contract describes the boundary
- "the test passes" as the `then`
- an operational premise (the harness creates it; the contract only declares it)
- a criterion that depends on a feature outside this spec's scope
