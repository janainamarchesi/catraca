# Contract: F04 — Check-in e painel do evento

*Generated together with the spec. Manual edits are overwritten on regeneration.*

> **Spec**: `specs/f04-checkin-painel/SPEC.md`
> **Plan**: `specs/f04-checkin-painel/PLAN.md`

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

- **G0 Spec** — `specs/f04-checkin-painel/SPEC.md` exists, is linked to TICKET-F04, and has the consolidated review
- **G1 Static** — `npm run lint` — no syntax errors
- **G2 Unit tests** — `npm test` — 0 failures
- **G3 Behavior verification** — the entries in §8 of the spec — every criterion PASS with evidence
- **G4 Review** — code review + repo standards — findings resolved
- **G5 Changelog + MR** — release note recorded — MR open, no merge

---

## Coverage Manifesto

| Criterion (verbatim from the spec) | Covered by |
|---|---|
| O check-in exibe a mensagem exata da primeira condição verdadeira de R10: código inexistente ou de outro evento → "Ingresso inválido para este evento"; evento cancelado → "Evento cancelado"; ingresso não confirmado → "Ingresso não confirmado"; já utilizado → "Ingresso já utilizado"; caso contrário → "Entrada liberada". | `tests/f04-checkin-panel.test.js::CA1` |
| O painel mostra Confirmados (incluindo os que passaram pelo check-in), Pendentes, Check-ins, Vagas disponíveis, Receita pelo preço gravado em cada compra e Estornados, batendo com o estado dos ingressos. | `tests/f04-checkin-panel.test.js::CA2` |
| O check-in e o painel só estão disponíveis ao organizador dono do evento: outro organizador recebe 404; participante e visitante recebem 403. | `tests/f04-checkin-panel.test.js::CA3` |
| Um check-in bem-sucedido marca checkedIn (verificável na consulta do ingresso) e incrementa Check-ins, mantendo o ingresso em Confirmados. | `tests/f04-checkin-panel.test.js::CA4` |
| O organizador dono do evento criado em F01 usa check-in e painel; outro organizador recebe 404 no painel e no check-in. | `tests/f04-checkin-panel.test.js::CA5` |
| Um ingresso confirmado em F02 pode ser usado no check-in de F04 e conta em Confirmados e Check-ins. | `tests/f04-checkin-panel.test.js::CA6` |

**Hard gate**: if any acceptance criterion has no coverage, nothing is saved.

---

## Surfaces

### UI flow

- **id**: `UI-F04-01`
- **given**: evento com um ingresso confirmado e um recusado
- **when**: organizador digita o código do confirmado duas vezes, o do recusado e um código inexistente
- **then**:
  - primeira vez: Entrada liberada
  - segunda vez: Ingresso já utilizado
  - recusado: Ingresso não confirmado
  - inexistente: Ingresso inválido para este evento
  - painel Check-ins 1
- **evidence**: `tests/f04-checkin-panel.test.js::CA1`

### UI flow

- **id**: `UI-F04-02`
- **given**: evento com um confirmado com check-in, um pendente e um estornado (fixtures diretos no store)
- **when**: abrir a página de gestão
- **then**:
  - Confirmados inclui check-in
  - Pendentes conta o pendente
  - Receita soma o preço gravado em cada compra confirmada
  - Estornados conta somente estornados
- **evidence**: `tests/f04-checkin-panel.test.js::CA2`

### Request and response

- **id**: `BE-F04-01`
- **given**: evento de A
- **when**: B envia POST de check-in na URL de A
- **then**:
  - resposta 404
  - o ingresso de A permanece com checkedIn falso
- **evidence**: `tests/f04-checkin-panel.test.js::CA3`

---

## Anti-patterns (what not to write)

- a `then` that only repeats the `when`
- an item per internal helper — the contract describes the boundary
- "the test passes" as the `then`
- an operational premise (the harness creates it; the contract only declares it)
- a criterion that depends on a feature outside this spec's scope
