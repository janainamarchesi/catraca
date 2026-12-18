# Plan: F04 — Check-in e painel do evento

> **Spec**: `specs/f04-checkin-painel/SPEC.md` — the plan argues from the spec; read both.
> **Status**: Approved
> **Ticket**: TICKET-F04 · **Branch**: `feat/TICKET-F04-f04-checkin-painel`

---

## Global Constraints

- Node.js 18+ sem dependências externas (ADR-001); nenhum `await` entre a checagem de vaga e a gravação do ingresso (ADR-002).
- Toda rota de organizador resolve `(eventId, organizerId)` no servidor (R13).
- Nenhum segredo real no repositório; a chave de parceiro vem da configuração/seed.
- Testes usam `node:test` e um diretório de dados temporário; o modo padrão do gateway é `GATEWAY_TIME_SCALE=1`.
- Cada task termina em commit com `(TICKET-F04)` no fim da mensagem.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/domain.js` | modify | checkIn, panel, contadores derivados |
| `src/web.js` | modify | Página de gestão com check-in e painel |
| `src/server.js` | modify | Rotas de check-in e painel |
| `tests/f04-checkin-panel.test.js` | create | Verificações CA1–CA6 |

---

## Tasks

### Task 1 — Check-in

**Files**
- Modify: `src/domain.js`
- Modify: `src/web.js`
- Create: `tests/f04-checkin-panel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; tickets com `status` e `checkedIn`; `availableSeats(store, event)` e `panel(store, eventId)` (`src/domain.js`).
- Produces: checkIn(store, eventId, organizerId, code)

**Acceptance criterion covered**: `CA1`, `CA3`, `CA4`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f04-checkin-panel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f04): check-in (TICKET-F04)"`

### Task 2 — Painel

**Files**
- Modify: `src/domain.js`
- Modify: `src/web.js`
- Modify: `tests/f04-checkin-panel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; tickets com `status` e `checkedIn`; `availableSeats(store, event)` e `panel(store, eventId)` (`src/domain.js`).
- Produces: panel(store, eventId)

**Acceptance criterion covered**: `CA2`, `CA6`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f04-checkin-panel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f04): painel (TICKET-F04)"`

### Task 3 — Integração e acesso

**Files**
- Modify: `src/server.js`
- Modify: `tests/f04-checkin-panel.test.js`

**Interfaces**
- Consumes: `getOwnedEvent(store, eventId, organizerId)`; tickets com `status` e `checkedIn`; `availableSeats(store, event)` e `panel(store, eventId)` (`src/domain.js`).
- Produces: rotas /organizer/events/:id/checkin e painel na página de gestão

**Acceptance criterion covered**: `CA3`, `CA5`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f04-checkin-panel.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f04): integração e acesso (TICKET-F04)"`

### Task 4 — registrar changelog e evidência

**Files**
- Create: `specs/f04-checkin-painel/evaluation/`
- Modify: `CHANGELOG.md`

**Acceptance criteria covered**: todos os critérios desta spec (evidência de gate).

- [ ] Rodar `npm run gates` e registrar a saída no relatório de avaliação.
- [ ] Atualizar `CHANGELOG.md` com o ticket e o commit da feature.
- [ ] Commitar: `docs(f04-checkin-painel): changelog e evidência (TICKET-F04)`.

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
- **Commit per phase**, Conventional Commits with `(TICKET-F04)`.
- **The agent does not merge.** Opens the MR; merge is a human decision.
- **Ordem das tasks é uma dependência real.** A task 1 é infraestrutura; o critério que ela habilita é provado pelo teste nomeado no §8 quando as tasks seguintes montam a rota. O commit de cada task é verde para o escopo que ela entrega.
- If a gate fails, fix the cause — do not adjust the test to pass.
