# Contract: F01 — Núcleo de eventos, contas e isolamento

*Generated together with the spec. Manual edits are overwritten on regeneration.*

> **Spec**: `specs/f01-core-eventos-contas/SPEC.md`
> **Plan**: `specs/f01-core-eventos-contas/PLAN.md`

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

- **G0 Spec** — `specs/f01-core-eventos-contas/SPEC.md` exists, is linked to TICKET-F01, and has the consolidated review
- **G1 Static** — `npm run lint` — no syntax errors
- **G2 Unit tests** — `npm test` — 0 failures
- **G3 Behavior verification** — the entries in §8 of the spec — every criterion PASS with evidence
- **G4 Review** — code review + repo standards — findings resolved
- **G5 Changelog + MR** — release note recorded — MR open, no merge

---

## Coverage Manifesto

| Criterion (verbatim from the spec) | Covered by |
|---|---|
| Dado um organizador autenticado, criar evento com nome, data futura, local, lotação maior ou igual a 1 e preço maior que zero resulta em rascunho; data no passado, lotação menor que 1 ou preço menor ou igual a zero é rejeitado. | `tests/f01-core.test.js::CA1` |
| Um rascunho não aparece na vitrine; depois de publicado, o mesmo evento aparece na vitrine e na página de gestão do organizador. A listagem da API e a compra são verificadas nos contratos de F03 e F02. | `tests/f01-core.test.js::CA2` |
| Com ingressos injetados diretamente no store como fixtures, reduzir a lotação abaixo das vagas ocupadas é rejeitado; aumentar é aceito; mudar o preço não altera ingressos já comprados. | `tests/f01-core.test.js::CA3` |
| O organizador B não vê o evento de A na lista e, ao abrir a URL direta de gestão de A, recebe 404 sem nenhum dado do evento; participante e visitante recebem 403 na área de organizador. | `tests/f01-core.test.js::CA4` |
| Cada evento tem uma URL de gestão própria e estável, derivada do seu id. | `tests/f01-core.test.js::CA5` |
| Um visitante cria conta de participante com nome, e-mail e senha, entra, vê a própria sessão e sai; credenciais inválidas são rejeitadas. | `tests/f01-core.test.js::CA6` |

**Hard gate**: if any acceptance criterion has no coverage, nothing is saved.

---

## Surfaces

### UI flow

- **id**: `UI-F01-01`
- **given**: um organizador autenticado na área de organizador
- **when**: cria um evento com data futura e publica
- **then**:
  - a página de gestão mostra o evento e o link próprio
  - a vitrine passa a listar o evento
- **evidence**: `tests/f01-core.test.js::CA2`

### Request and response

- **id**: `BE-F01-01`
- **given**: dois organizadores e um evento de A
- **when**: B acessa GET /organizer/events/{eventIdDeA}
- **then**:
  - a resposta é 404
  - nenhum nome, número ou ingresso de A aparece
- **evidence**: `tests/f01-core.test.js::CA4`

### Data change

- **id**: `DB-F01-01`
- **given**: store com a seed carregada e nenhum evento
- **when**: criar evento com data de ontem
- **then**:
  - nenhum registro de evento é criado
  - a mensagem de validação é exibida
- **evidence**: `tests/f01-core.test.js::CA1`

---

## Anti-patterns (what not to write)

- a `then` that only repeats the `when`
- an item per internal helper — the contract describes the boundary
- "the test passes" as the `then`
- an operational premise (the harness creates it; the contract only declares it)
- a criterion that depends on a feature outside this spec's scope
