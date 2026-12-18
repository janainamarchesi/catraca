# Plan: F03 — API de parceiros

> **Spec**: `specs/f03-api-parceiros/SPEC.md` — the plan argues from the spec; read both.
> **Status**: Approved
> **Ticket**: TICKET-F03 · **Branch**: `feat/TICKET-F03-f03-api-parceiros`

---

## Global Constraints

- Node.js 18+ sem dependências externas (ADR-001); nenhum `await` entre a checagem de vaga e a gravação do ingresso (ADR-002).
- Toda rota de organizador resolve `(eventId, organizerId)` no servidor (R13).
- Nenhum segredo real no repositório; a chave de parceiro vem da configuração/seed.
- Testes usam `node:test` e um diretório de dados temporário; o modo padrão do gateway é `GATEWAY_TIME_SCALE=1`.
- Cada task termina em commit com `(TICKET-F03)` no fim da mensagem.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/partner-api.js` | create | Adaptador das três rotas, autenticação e tradução de erros |
| `src/http.js` | modify | Respostas JSON e leitura de X-Api-Key |
| `src/server.js` | modify | Registro das rotas /api/partner/* |
| `tests/f03-partner.test.js` | create | Verificações CA1–CA7 |

---

## Tasks

### Task 1 — Autenticação e listagem

**Files**
- Create: `src/partner-api.js`
- Modify: `src/http.js`
- Create: `tests/f03-partner.test.js`

**Interfaces**
- Consumes: `handlePartnerApi(req, res, { store, config, gateway, url })`; `createPurchase` (`src/domain.js`); `safeEqual` (`src/auth.js`); `readBody`/`sendJson` (`src/http.js`).
- Produces: handlePartnerApi(req, res, ctx) com GET /events

**Acceptance criterion covered**: `CA1`, `CA5`, `CA6`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f03-partner.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f03): autenticação e listagem (TICKET-F03)"`

### Task 2 — Compra e consulta

**Files**
- Modify: `src/partner-api.js`
- Modify: `tests/f03-partner.test.js`

**Interfaces**
- Consumes: `handlePartnerApi(req, res, { store, config, gateway, url })`; `createPurchase` (`src/domain.js`); `safeEqual` (`src/auth.js`); `readBody`/`sendJson` (`src/http.js`).
- Produces: POST /events/:id/purchases e GET /tickets/:id

**Acceptance criterion covered**: `CA2`, `CA3`, `CA4`, `CA7`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f03-partner.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f03): compra e consulta (TICKET-F03)"`

### Task 3 — Integração no servidor

**Files**
- Modify: `src/server.js`
- Modify: `tests/f03-partner.test.js`

**Interfaces**
- Consumes: `handlePartnerApi(req, res, { store, config, gateway, url })`; `createPurchase` (`src/domain.js`); `safeEqual` (`src/auth.js`); `readBody`/`sendJson` (`src/http.js`).
- Produces: rotas montadas antes do fallback web

**Acceptance criterion covered**: `CA1`, `CA2`, `CA3`, `CA5`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f03-partner.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f03): integração no servidor (TICKET-F03)"`

### Task 4 — registrar changelog e evidência

**Files**
- Create: `specs/f03-api-parceiros/evaluation/`
- Modify: `CHANGELOG.md`

**Acceptance criteria covered**: todos os critérios desta spec (evidência de gate).

- [ ] Rodar `npm run gates` e registrar a saída no relatório de avaliação.
- [ ] Atualizar `CHANGELOG.md` com o ticket e o commit da feature.
- [ ] Commitar: `docs(f03-api-parceiros): changelog e evidência (TICKET-F03)`.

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
- **Commit per phase**, Conventional Commits with `(TICKET-F03)`.
- **The agent does not merge.** Opens the MR; merge is a human decision.
- **Ordem das tasks é uma dependência real.** A task 1 é infraestrutura; o critério que ela habilita é provado pelo teste nomeado no §8 quando as tasks seguintes montam a rota. O commit de cada task é verde para o escopo que ela entrega.
- If a gate fails, fix the cause — do not adjust the test to pass.
