# Consolidated review — f03-api-parceiros

## Summary

🔴 2 · 🟡 6 · 🟢 8 (achados do revisor Essentials, deduplicados)

Reviewer: subagente de contexto limpo cobrindo comprehension, verification-coverage e impl-readiness.
Not run: `witness-goldfish-design` e `witness-goldfish-structural` (escopo Essentials).
Input: SPEC.md, PLAN.md, CONTRACT.md; repositório para checar caminhos e testes.

## 🔴 Blockers

### B1 — Corpo da requisição e payloads de erro não estavam definidos
- **Origem:** comprehension + contract.
- **Decisão:** PROPOSE FIX — CA2 e o contrato agora trazem `buyerEmail`/`cardNumber`, os quatro erros e seus corpos exatos; o contrato ganhou `BE-F03-03` com a ordem 422/404/409.
- **Estado:** aplicado.

### B2 — Tasks 1–3 não podiam ficar verdes antes da montagem das rotas
- **Origem:** impl-readiness.
- **Decisão:** PARCIAL — as tasks foram mantidas como registro histórico, com `Modify` correto e nota de dependência real; a prova é `tests/f03-partner.test.js`.
- **Estado:** residual aceito (plano retrospectivo).

## 🟡 Majors

- **Envelope da resposta não declarado** → aplicado: CA1 fixa 200 e array JSON; CA2 fixa o objeto 202; CA3 fixa os campos.
- **CA4/CA7 exigiam F04/F05, sem prerequisito declarado** → aplicado: a spec declara a dependência cross-feature e que a verificação roda na main depois da wave 4; o contrato repete a nota.
- **Símbolo `createPartnerApi` não existia** → aplicado: `handlePartnerApi(req, res, ctx)` é o símbolo real.
- **Teste de CA3 não verificava `status`** → aplicado: o teste agora verifica `status`, `code` e `eventId`.
- **Teste de CA7 parava no painel** → aplicado: agora faz check-in e cancelamento.
- **Verificação de 401 sem efeito de estado** → aplicado: o teste compara a contagem de ingressos antes/depois.

## 🟢 Nits

- **Fórmula de R05 não repetida** → aplicado: `availableSeats = max(0, lotação − (pendentes + confirmados))`, zero se cancelado.
- **CA6 só verificava presença** → aplicado: `availableSeats` é confrontado com o valor esperado.
- **Consumes genérico** → aplicado: `handlePartnerApi`, `createPurchase`, `safeEqual`, `readBody`/`sendJson`.
- **Create em `src/http.js`/`src/server.js`** → aplicado: `Modify`.
- **File Structure sem `CHANGELOG.md`** → aceito com ressalva: o gate task do PLAN cria a evidência; o changelog é global do repositório.
- **Node mínimo para `--test-name-pattern`** → contestado: os gates usam `node --test tests/`, sem esse flag; `engines` declara Node 18+.
- **SPEC §12 sem ponto aberto vs. contrato incompleto** → aplicado: o contrato passou a fechar request/error; §12 continua sem ponto bloqueante.

## Traceability

| Finding | Reviewer |
|---|---|
| Request/error body ausente | comprehension, contract |
| CA4/CA7 sem prerequisito | verification-coverage, contract |
| Símbolo inexistente | impl-readiness |
| CA3 sem status | verification-coverage |
| CA7 sem check-in/cancel | verification-coverage |
| Create vs Modify | impl-readiness |

## Resolution

- Applied: B1, envelope, símbolo real, request/error, testes de status/integração, R05 e interfaces.
- Contested: `--test-name-pattern` (não é usado nos gates).
- Accepted trade-off: B2 — o plan é retrospectivo; a ordem real está registrada e os testes determinísticos são a prova.
- Residual: design e structural não rodaram (Essentials); registrado como `not run`.
