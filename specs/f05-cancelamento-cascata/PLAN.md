# Plan: F05 — Cancelamento em cascata

> **Spec**: `specs/f05-cancelamento-cascata/SPEC.md` — the plan argues from the spec; read both.
> **Status**: Approved
> **Ticket**: TICKET-F05 · **Branch**: `feat/TICKET-F05-f05-cancelamento-cascata`

---

## Global Constraints

- Node.js 18+ sem dependências externas (ADR-001); nenhum `await` entre a checagem de vaga e a gravação do ingresso (ADR-002).
- Toda rota de organizador resolve `(eventId, organizerId)` no servidor (R13).
- Nenhum segredo real no repositório; a chave de parceiro vem da configuração/seed.
- Testes usam `node:test` e um diretório de dados temporário; o modo padrão do gateway é `GATEWAY_TIME_SCALE=1`.
- Cada task termina em commit com `(TICKET-F05)` no fim da mensagem.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/domain.js` | modify | cancelEvent e guarda de status no callback |
| `src/web.js` | modify | Ação de cancelar e estado da página de gestão |
| `src/server.js` | modify | Rota de cancelamento |
| `tests/f05-cancel.test.js` | create | Verificações CA1–CA6 |

---

## Tasks

### Task 1 — Cascata de cancelamento

**Files**
- Modify: `src/domain.js`
- Create: `tests/f05-cancel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; `store.state.tickets`; `resolveGateway(store, ticketId, approved)`; `cancelEvent(store, organizerId, eventId)` (`src/domain.js`).
- Produces: cancelEvent(store, organizerId, eventId)

**Acceptance criterion covered**: `CA1`, `CA2`, `CA5`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f05-cancel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f05): cascata de cancelamento (TICKET-F05)"`

### Task 2 — Efeitos na vitrine, API e gestão

**Files**
- Modify: `src/web.js`
- Modify: `src/server.js`
- Modify: `tests/f05-cancel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; `store.state.tickets`; `resolveGateway(store, ticketId, approved)`; `cancelEvent(store, organizerId, eventId)` (`src/domain.js`).
- Produces: rota POST /organizer/events/:id/cancel e bloqueio de edição

**Acceptance criterion covered**: `CA1`, `CA3`, `CA4`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f05-cancel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f05): efeitos na vitrine, api e gestão (TICKET-F05)"`

### Task 3 — Prova da resposta tardia

**Files**
- Modify: `tests/f05-cancel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; `store.state.tickets`; `resolveGateway(store, ticketId, approved)`; `cancelEvent(store, organizerId, eventId)` (`src/domain.js`).
- Produces: teste de cascata com relógio escalado e resposta tardia

**Acceptance criterion covered**: `CA2`, `CA6`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f05-cancel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f05): prova da resposta tardia (TICKET-F05)"`

### Task 4 — registrar changelog e evidência

**Files**
- Create: `specs/f05-cancelamento-cascata/evaluation/`
- Modify: `CHANGELOG.md`

**Acceptance criteria covered**: todos os critérios desta spec (evidência de gate).

- [ ] Rodar `npm run gates` e registrar a saída no relatório de avaliação.
- [ ] Atualizar `CHANGELOG.md` com o ticket e o commit da feature.
- [ ] Commitar: `docs(f05-cancelamento-cascata): changelog e evidência (TICKET-F05)`.

---

## Verification

| Gate | Command | Expected |
|---|---|---|
| G1 static | `npm run lint` | exit 0 |
| G2 unit | `npm test` | 0 failures |
| G3 verification | `npm test -- --test-name-pattern=CA1` and the full suite | PASS for every criterion |
| G4 review | `witness-verify` | findings resolved |
| G5 changelog + MR | `CHANGELOG.md` + `witness-mr` | MR open, no merge |

---

## Execution Notes

- **One task at a time.** Do not start task 2 before task 1 is green.
- **Commit per phase**, Conventional Commits with `(TICKET-F05)`.
- **The agent does not merge.** Opens the MR; merge is a human decision.
- **Ordem das tasks é uma dependência real.** A task 1 é infraestrutura; o critério que ela habilita é provado pelo teste nomeado no §8 quando as tasks seguintes montam a rota. O commit de cada task é verde para o escopo que ela entrega.
- If a gate fails, fix the cause — do not adjust the test to pass.
