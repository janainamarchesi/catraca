# Plan: F01 — Núcleo de eventos, contas e isolamento

> **Spec**: `specs/f01-core-eventos-contas/SPEC.md` — the plan argues from the spec; read both.
> **Status**: Approved
> **Ticket**: TICKET-F01 · **Branch**: `feat/TICKET-F01-f01-core-eventos-contas`

---

## Global Constraints

- Node.js 18+ sem dependências externas (ADR-001); nenhum `await` entre a checagem de vaga e a gravação do ingresso (ADR-002).
- Toda rota de organizador resolve `(eventId, organizerId)` no servidor (R13).
- Nenhum segredo real no repositório; a chave de parceiro vem da configuração/seed.
- Testes usam `node:test` e um diretório de dados temporário; o modo padrão do gateway é `GATEWAY_TIME_SCALE=1`.
- Cada task termina em commit com `(TICKET-F01)` no fim da mensagem.

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/store.js` | create | Store JSON, escrita atômica, coleções de usuários, eventos, ingressos e sessão de seed |
| `src/auth.js` | create | Hash scrypt, cookie assinado e verificação de papel |
| `src/domain.js` | create | Funções de evento: criar, editar, publicar, listar, visibilidade e validações R01–R03 |
| `src/web.js` | create | Páginas de cadastro/login, vitrine vazia, área do organizador e gestão do evento |
| `src/http.js` | create | Router mínimo, parsing de corpo, cookies e respostas |
| `src/server.js` | create | Composição do servidor e rotas |
| `src/seed.js` | create | Seed idempotente de organizadores e participante |
| `tests/f01-core.test.js` | create | Verificações CA1–CA5 |

---

## Tasks

### Task 1 — Store, configuração e seed

**Files**
- Create: `src/store.js`
- Create: `src/config.js`
- Create: `src/seed.js`
- Create: `tests/helpers.js`
- Create: `tests/f01-core.test.js`

**Interfaces**
- Consumes: `createStore(dataDir)` (`src/store.js`), `loadConfig()` (`src/config.js`); nas tasks seguintes, `currentUser(req, store, config)` (`src/auth.js`) e `getOwnedEvent(store, eventId, organizerId)` (`src/domain.js`).
- Produces: createStore(dataDir), seed(store), usuários orgA/orgB/participante

**Acceptance criterion covered**: infraestrutura (nenhum critério isolado; habilita CA1–CA6)

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/helpers.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f01): store, configuração e seed (TICKET-F01)"`

### Task 2 — Sessão e contas de participante

**Files**
- Create: `src/auth.js`
- Create: `src/http.js`
- Create: `src/web.js`
- Modify: `tests/f01-core.test.js`

**Interfaces**
- Consumes: `createStore(dataDir)` (`src/store.js`), `loadConfig()` (`src/config.js`); nas tasks seguintes, `currentUser(req, store, config)` (`src/auth.js`) e `getOwnedEvent(store, eventId, organizerId)` (`src/domain.js`).
- Produces: hashPassword, verifyPassword, signSession, readSession, requireRole

**Acceptance criterion covered**: `CA6`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f01-core.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f01): sessão e contas de participante (TICKET-F01)"`

### Task 3 — Domínio de evento e área do organizador

**Files**
- Create: `src/domain.js`
- Modify: `src/web.js`
- Create: `src/server.js`
- Modify: `tests/f01-core.test.js`

**Interfaces**
- Consumes: `createStore(dataDir)` (`src/store.js`), `loadConfig()` (`src/config.js`); nas tasks seguintes, `currentUser(req, store, config)` (`src/auth.js`) e `getOwnedEvent(store, eventId, organizerId)` (`src/domain.js`).
- Produces: createEvent, updateEvent, publishEvent, getOwnedEvent, listShowcase

**Acceptance criterion covered**: `CA1`, `CA2`, `CA3`, `CA4`, `CA5`

- [ ] **Step 1 — write the failing test**
  Adicionar em `tests/f01-core.test.js` um caso com o nome do critério e os valores exatos da spec.
- [ ] **Step 2 — run and confirm it fails**
  `npm test` → expected: FAIL no caso novo.
- [ ] **Step 3 — implement the minimum to pass**
  Criar/modificar apenas os arquivos de **Files**, sem antecipar a próxima task.
- [ ] **Step 4 — run and confirm it passes**
  `npm test` → expected: PASS no caso novo e sem regressão.
- [ ] **Step 5 — commit**
  `git commit -m "feat(f01): domínio de evento e área do organizador (TICKET-F01)"`

### Task 4 — registrar changelog e evidência

**Files**
- Create: `specs/f01-core-eventos-contas/evaluation/`
- Modify: `CHANGELOG.md`

**Acceptance criteria covered**: todos os critérios desta spec (evidência de gate).

- [ ] Rodar `npm run gates` e registrar a saída no relatório de avaliação.
- [ ] Atualizar `CHANGELOG.md` com o ticket e o commit da feature.
- [ ] Commitar: `docs(f01-core-eventos-contas): changelog e evidência (TICKET-F01)`.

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
- **Commit per phase**, Conventional Commits with `(TICKET-F01)`.
- **The agent does not merge.** Opens the MR; merge is a human decision.
- **Ordem das tasks é uma dependência real.** A task 1 é infraestrutura; o critério que ela habilita é provado pelo teste nomeado no §8 quando as tasks seguintes montam a rota. O commit de cada task é verde para o escopo que ela entrega.
- If a gate fails, fix the cause — do not adjust the test to pass.
