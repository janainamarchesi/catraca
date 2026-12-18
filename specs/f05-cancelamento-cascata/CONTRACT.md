# Contract: F05 — Cancelamento em cascata

*Generated together with the spec. Manual edits are overwritten on regeneration.*

> **Spec**: `specs/f05-cancelamento-cascata/SPEC.md`
> **Plan**: `specs/f05-cancelamento-cascata/PLAN.md`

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

- **G0 Spec** — `specs/f05-cancelamento-cascata/SPEC.md` exists, is linked to TICKET-F05, and has the consolidated review
- **G1 Static** — `npm run lint` — no syntax errors
- **G2 Unit tests** — `npm test` — 0 failures
- **G3 Behavior verification** — the entries in §8 of the spec — every criterion PASS with evidence
- **G4 Review** — code review + repo standards — findings resolved
- **G5 Changelog + MR** — release note recorded — MR open, no merge

---

## Coverage Manifesto

| Criterion (verbatim from the spec) | Covered by |
|---|---|
| Cancelar um evento publicado o remove da vitrine e da API, recusa novas compras com 404 event_not_available e bloqueia edição e republicação. | `tests/f05-cancel.test.js::CA1` |
| Em até 10 segundos contados da resposta do cancelamento, ingressos confirmados viram estornados e pendentes viram cancelados; depois que o gateway responde (45 s após a compra no modo padrão), nenhum status muda. Nos testes, `GATEWAY_TIME_SCALE=0.02` comprime 30–40 s para 600–800 ms; o limite de 10 s é medido com polling, não por leitura instantânea. | `tests/f05-cancel.test.js::CA2` |
| Após o cancelamento, o painel mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 0,00 e Estornados igual ao número de ingressos confirmados no instante do cancelamento, incluindo os que já tinham passado pelo check-in. | `tests/f05-cancel.test.js::CA3` |
| No evento cancelado, a página de gestão exibe "Evento cancelado" no lugar do campo de check-in; uma tentativa de POST de check-in com um código válido responde a mesma mensagem. Um código inexistente continua seguindo a primeira condição de R10 ("Ingresso inválido para este evento"). | `tests/f05-cancel.test.js::CA4` |
| O cancelamento de F05 converte ingressos de F02 (pendente para cancelado, confirmado para estornado) e ignora a resposta tardia do gateway. | `tests/f05-cancel.test.js::CA5` |
| Após o cancelamento, o painel de F04 mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita 0 e Estornados N. | `tests/f05-cancel.test.js::CA6` |

**Hard gate**: if any acceptance criterion has no coverage, nothing is saved.

---

## Surfaces

### UI flow

- **id**: `UI-F05-01`
- **given**: evento publicado com um confirmado e um pendente
- **when**: organizador cancela o evento
- **then**:
  - a página não oferece mais edição
  - a página exibe "Evento cancelado" no lugar do campo de check-in
  - Confirmados 0, Estornados 1, Receita 0
- **evidence**: `tests/f05-cancel.test.js::CA3`

### Request and response

- **id**: `BE-F05-01`
- **given**: evento cancelado
- **when**: POST de compra na API
- **then**:
  - 404 com event_not_available
  - nenhum ingresso criado
- **evidence**: `tests/f05-cancel.test.js::CA1`

### Data change

- **id**: `DB-F05-01`
- **given**: ingresso pendente com gateway 0003 agendado
- **when**: cancelar o evento e deixar o gateway responder
- **then**:
  - o ingresso permanece cancelled
  - não volta a confirmed
- **evidence**: `tests/f05-cancel.test.js::CA2`

---

## Anti-patterns (what not to write)

- a `then` that only repeats the `when`
- an item per internal helper — the contract describes the boundary
- "the test passes" as the `then`
- an operational premise (the harness creates it; the contract only declares it)
- a criterion that depends on a feature outside this spec's scope
