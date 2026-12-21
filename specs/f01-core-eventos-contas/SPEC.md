# Spec: F01 — Núcleo de eventos, contas e isolamento

> **Status**: Approved
> **Author**: Agente implementador (Claude Code) · **Date**: 2026-12-17 · **Ticket**: TICKET-F01
> **PRD feature**: F01 — Núcleo de eventos, contas e isolamento · doc: `docs/PRD.md`
> **Repos impacted**: catraca

---

## 1. Problem

A Catraca ainda não existe como produto: o organizador não tem onde criar, editar, publicar ou abrir a gestão de um evento, e o participante não tem conta. Sem uma fonte de verdade única para evento e sessão, cada feature seguinte inventaria o próprio recorte e o isolamento entre organizadores dependeria da interface — que é justamente o tipo de falha que a primeira tentativa produziu.

---

## 2. Objective and Non-Objective

**Objective** — Entregar o núcleo que as demais features consomem: evento com estado rascunho/publicado, validações de R01–R04, conta de participante, sessão e área de organizador com isolamento R13. Ao final, um evento publicado tem URL própria e só o organizador dono o opera. O preço do formulário é informado em reais e persistido em centavos; vagas ocupadas são pendentes + confirmados (R05).

**Non-Objective** — Esta feature não vende, não processa gateway, não faz check-in, não calcula painel e não cancela. Esses comportamentos pertencem a F02–F05 e não podem ser antecipados aqui.

---

## 3. Hypothesis

> Se o evento e a sessão forem modelados em um único store e toda rota de organizador resolver o par (eventId, organizerId) no servidor, então as features seguintes herdam visibilidade e isolamento corretos, porque não haverá caminho alternativo de leitura ou escrita.

**Hypothesis premises** — what must be true for the hypothesis to hold:

- O store é a única fonte de verdade para eventos e usuários; nenhuma rota mantém cópia paralela.
- A sessão identifica o usuário e o papel; a autorização é verificada no servidor, não na tela.
- Data e preço são validados na criação e na edição, com a mesma função.

---

## 4. Alternatives Considered

| Alternative | Why it was rejected |
|---|---|
| Modelar o evento apenas na camada de UI | A API de parceiros e o avaliador precisam ler o mesmo estado; uma cópia na UI divergiria na primeira edição. |
| Confiar no filtro da lista e não verificar o dono na URL direta | R13 exige negar o acesso por endereço direto; filtrar só a lista deixaria o evento acessível. |

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Isolamento quebrado por uma rota nova | high | Toda rota de organizador passa por getOwnedEvent(store, eventId, organizerId); teste de URL direta com outro organizador. |
| Data aceita no passado por parsing ambíguo | medium | Normalização única para ISO e comparação com o relógio do servidor; testes com data de ontem e de amanhã. |
| Regressão de visibilidade ao publicar | medium | Teste que verifica rascunho fora da vitrine/API e publicado dentro, no mesmo evento. |

---

## 6. Current State vs Desired State

| Dimension | Current state | Desired state |
|---|---|---|
| Evento (antes desta feature) | não existe | criado como rascunho, editável, publicável e com URL própria |
| Conta de participante (antes desta feature) | não existe | cadastro, login e logout com sessão assinada |
| Área de organizador (antes desta feature) | não existe | lista e gestão restritas ao dono |

---

## 7. Acceptance Criteria

- [ ] **CA1** — Dado um organizador autenticado, criar evento com nome, data futura (comparada ao relógio do servidor), local, lotação maior ou igual a 1 e preço maior que zero resulta em rascunho; data no passado, lotação menor que 1 ou preço menor ou igual a zero é rejeitado.
- [ ] **CA2** — Um rascunho não aparece na vitrine; depois de publicado, o mesmo evento aparece na vitrine e na página de gestão do organizador. A listagem da API e a compra são verificadas nos contratos de F03 e F02.
- [ ] **CA3** — Com ingressos injetados diretamente no store como fixtures, reduzir a lotação abaixo das vagas ocupadas é rejeitado; aumentar é aceito; mudar o preço não altera ingressos já comprados.
- [ ] **CA4** — O organizador B não vê o evento de A na lista e, ao abrir a URL direta de gestão de A, recebe 404 sem nenhum dado do evento; participante e visitante recebem 403 na área de organizador.
- [ ] **CA5** — Cada evento tem uma URL de gestão própria e estável, derivada do seu id.
- [ ] **CA6** — Um visitante cria conta de participante com nome, e-mail e senha, entra, vê a própria sessão e sai; credenciais inválidas são rejeitadas.

---

## 8. Verification Map

| Criterion | Verification | Type | Evidence |
|---|---|---|---|
| CA1 | `tests/f01-core.test.js::CA1` | deterministic | npm test — tests/f01-core.test.js (CA1) |
| CA2 | `tests/f01-core.test.js::CA2` | deterministic | npm test — tests/f01-core.test.js (CA2) |
| CA3 | `tests/f01-core.test.js::CA3` | deterministic | npm test — tests/f01-core.test.js (CA3) |
| CA4 | `tests/f01-core.test.js::CA4` | deterministic | npm test — tests/f01-core.test.js (CA4) |
| CA5 | `tests/f01-core.test.js::CA5` | deterministic | npm test — tests/f01-core.test.js (CA5) |
| CA6 | `tests/f01-core.test.js::CA6` | deterministic | npm test — tests/f01-core.test.js (CA6) |

---

## 9. Implementation Plan (high level)

| Repo | Area | What changes |
|---|---|---|
| catraca | `src/store.js` (create) | Store JSON, escrita atômica, coleções de usuários, eventos, ingressos e sessão de seed |
| catraca | `src/auth.js` (create) | Hash scrypt, cookie assinado e verificação de papel |
| catraca | `src/domain.js` (create) | Funções de evento: criar, editar, publicar, listar, visibilidade e validações R01–R03 |
| catraca | `src/config.js` (create) | Configuração de porta, diretório de dados, chave de parceiro e segredo de sessão |
| catraca | `src/web.js` (create) | Páginas de cadastro/login, vitrine (estado vazio e listagem de publicados), área do organizador e gestão do evento |
| catraca | `src/http.js` (create) | Router mínimo, parsing de corpo, cookies e respostas |
| catraca | `src/server.js` (create) | Composição do servidor e rotas |
| catraca | `src/seed.js` (create) | Seed idempotente de organizadores e participante |
| catraca | `tests/f01-core.test.js` (create) | Verificações CA1–CA5 |

**Where the artifact lives — and which is the gate.** The artifact is the repository itself; there is no out-of-repo prompt or control-plane object. The gate is the verification map above; the record is `CHANGELOG.md` and the evaluation report committed with the feature.

**Commit step**: every task ends in a commit on `feat/TICKET-F01-f01-core-eventos-contas` with `(TICKET-F01)` in the message.

---

## 10. Rollout and Rollback

| Item | Value |
|---|---|
| Rollout | direct — internal/local MVP, no flag |
| Rollback | revert the feature commit; the store is seeded on boot and contains no production data |
| User-visible? | yes, from the feature merge |

---

## 11. Out of Scope

- Compra, gateway, check-in, painel e cancelamento (F02–F05).
- Cadastro de organizador pelo produto; contas vêm da seed.

---

## 12. Open Points

Nenhum ponto em aberto. As decisões técnicas necessárias estão nos ADRs e não bloqueiam a implementação.

---

## Review Output

| Stage | Reviewer | Findings | State |
|---|---|---|---|
| Comprehension | `witness-goldfish-comprehension` (essentials) | consolidado | applied |
| Design critique | `witness-goldfish-design` | — | not run (essentials) |
| Structure | `witness-goldfish-structural` | — | not run (essentials) |
| Verification | `witness-goldfish-verification-coverage` (essentials) | consolidado | applied |
| Readiness | `witness-goldfish-impl-readiness` (essentials) | consolidado | applied / accepted trade-off |
