# Plan: F02 — Compra assíncrona, lotação e "Meus ingressos"

> **Spec**: `specs/f02-compra-assincrona/SPEC.md` — the plan argues from the spec; read both.
> **Status**: Approved
> **Ticket**: TICKET-F02 · **Branch**: `feat/TICKET-F02-f02-compra-assincrona`

---

## Global Constraints

- Node.js 18+ sem dependências externas (ADR-001); nenhum `await` entre a checagem de vaga e a gravação do ingresso (ADR-002).
- Toda rota de organizador resolve `(eventId, organizerId)` no servidor (R13).
- Nenhum segredo real no repositório; a chave de parceiro vem da configuração/seed.
- Testes usam `node:test` e um diretório de dados temporário; o modo padrão do gateway é `GATEWAY_TIME_SCALE=1`.
- Cada task termina em commit com `(TICKET-F02)` no fim da mensagem.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/gateway.js` | create | Gateway simulado por final de cartão e atraso configurável |
| `src/domain.js` | modify | createPurchase, availableSeats, resolveGateway e listagem de ingressos do participante |
| `src/web.js` | modify | Vitrine, detalhe do evento, compra e "Meus ingressos" |
| `src/server.js` | modify | Rotas web de compra e meus ingressos |
| `tests/f02-purchase.test.js` | create | Verificações CA1–CA7 e rajada de concorrência |

---

## Tasks

### Task 1 — Gateway simulado

**Files**
- Create: `src/gateway.js`
- Create: `tests/f02-purchase.test.js`

**Interfaces**
- Consumes: `loadConfig()` (`src/config.js`), `event.status`/`event.priceCents` (`src/domain.js`), `scheduleGateway(cardNumber, callback, { timeScale })` (`src/gateway.js`).
- Produces: scheduleGateway(cardNumber, callback, { timeScale })

**Acceptance criterion covered**: gateway unitário (habilita CA1/CA2; o critério ponta a ponta é provado na Task 3)

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f02-purchase.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f02): gateway simulado (TICKET-F02)"`

### Task 2 — Motor de compra e ocupação

**Files**
- Modify: `src/domain.js`
- Modify: `tests/f02-purchase.test.js`

**Interfaces**
- Consumes: `loadConfig()` (`src/config.js`), `event.status`/`event.priceCents` (`src/domain.js`), `scheduleGateway(cardNumber, callback, { timeScale })` (`src/gateway.js`).
- Produces: createPurchase({ eventId, buyerEmail, cardNumber, userId, channel })

**Acceptance criterion covered**: `CA2`, `CA3`, `CA4`, `CA5`, `CA6`, `CA7`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f02-purchase.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f02): motor de compra e ocupação (TICKET-F02)"`

### Task 3 — Vitrine e Meus ingressos

**Files**
- Modify: `src/web.js`
- Modify: `src/server.js`
- Modify: `tests/f02-purchase.test.js`

**Interfaces**
- Consumes: `loadConfig()` (`src/config.js`), `event.status`/`event.priceCents` (`src/domain.js`), `scheduleGateway(cardNumber, callback, { timeScale })` (`src/gateway.js`).
- Produces: GET /, GET /events/:id, POST /events/:id/purchase, GET /me/tickets

**Acceptance criterion covered**: `CA1`, `CA2`, `CA3`, `CA7`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f02-purchase.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f02): vitrine e meus ingressos (TICKET-F02)"`

### Task 4 — Prova de concorrência

**Files**
- Modify: `tests/f02-purchase.test.js`

**Interfaces**
- Consumes: `loadConfig()` (`src/config.js`), `event.status`/`event.priceCents` (`src/domain.js`), `scheduleGateway(cardNumber, callback, { timeScale })` (`src/gateway.js`).
- Produces: teste de 30 requisições concorrentes em duas rodadas

**Acceptance criterion covered**: `CA4`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f02-purchase.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f02): prova de concorrência (TICKET-F02)"`

### Task 5 — registrar changelog e evidência

**Files**
- Create: `specs/f02-compra-assincrona/evaluation/`
- Modify: `CHANGELOG.md`

**Acceptance criteria covered**: todos os critérios desta spec (evidência de gate).

- [ ] Rodar `npm run gates` e registrar a saída no relatório de avaliação.
- [ ] Atualizar `CHANGELOG.md` com o ticket e o commit da feature.
- [ ] Commitar: `docs(f02-compra-assincrona): changelog e evidência (TICKET-F02)`.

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
- **Commit per phase**, Conventional Commits with `(TICKET-F02)`.
- **The agent does not merge.** Opens the MR; merge is a human decision.
- **Ordem das tasks é uma dependência real.** A task 1 é infraestrutura; o critério que ela habilita é provado pelo teste nomeado no §8 quando as tasks seguintes montam a rota. O commit de cada task é verde para o escopo que ela entrega.
- If a gate fails, fix the cause — do not adjust the test to pass.
