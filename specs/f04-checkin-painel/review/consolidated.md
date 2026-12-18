# Consolidated review — f04-checkin-painel

## Summary

🔴 1 · 🟡 7 · 🟢 8 (achados do revisor Essentials, deduplicados)

Reviewer: subagente de contexto limpo cobrindo comprehension, verification-coverage e impl-readiness.
Not run: `witness-goldfish-design` e `witness-goldfish-structural` (escopo Essentials).
Input: SPEC.md, PLAN.md, CONTRACT.md; repositório para checar caminhos e testes.

## 🔴 Blockers

### B1 — CA1/CA2 dependiam de estados cancelado/estornado produzidos por F05, declarada fora do escopo
- **Origem:** verification-coverage + contract.
- **Decisão:** PROPOSE FIX — a spec declara que `cancelled`/`refunded` são produzidos por F05 e que essas partes são verificadas na main depois da wave 4 ou com fixtures diretos no store; o teste usa `addTicket` e o cancelamento de F05 na main.
- **Estado:** aplicado com dependência cross-feature explícita.

## 🟡 Majors

- **Ordem de mensagens de R10 não definida no pacote** → aplicado: CA1 agora enumera a ordem completa, incluindo código de outro evento.
- **Receita não dizia qual preço** → aplicado: `ticket.priceCents`, gravado na compra.
- **Códigos de status para B/participante não normativos** → aplicado: 404 para outro organizador; 403 para participante/visitante.
- **Teste de CA1 só usava código inexistente** → aplicado: teste cross-event (código de outro evento) e invalid-vs-cancelled.
- **CA2 só via painel zerado** → aplicado: fixtures com pendente e estornado não-zero; confirmado com check-in.
- **CA4 inferia `checkedIn` do painel** → aplicado: o teste verifica o campo no store e o painel.
- **CA5 não era autocontido** → aplicado: o teste faz check-in do dono e check-in do outro organizador (404).
- **File Structure/PLAN com Create em arquivos existentes e rota no arquivo errado** → aplicado: `Modify`; a rota `POST /organizer/events/:id/checkin` está em `src/web.js`; o plano cita as assinaturas reais.
- **Sem task de CHANGELOG** → aplicado: gate task adicionada.
- **CA3 atribuído a duas tasks** → aplicado: a divisão atual é check-in (CA1/CA3/CA4), painel (CA2/CA6), integração (CA3/CA5).

## 🟢 Nits

- **UI-F04-01 dizia "pendente" mas o fixture 0004 fica recusado** → aplicado: o contrato diz "recusado".
- **UI-F04-02 com Estornados 0** → aplicado: fixture estornado e pendente.
- **BE-F04-01 não verificava o ingresso inalterado** → aplicado: o teste confere `checkedIn = false` depois do POST de B.
- **Consumes genérico** → aplicado: `getOwnedEvent`, `availableSeats`, `panel`.
- **Status Review vs PLAN Approved** → pendente de gate humano: a revisão foi consolidada, mas o status da spec permanece `Review` até a aprovação explícita do dono; o PLAN registra a revisão.
- **Node mínimo** → contestado: os gates usam `node --test tests/`; `engines` declara 18+.
- **Prerequisites "serviço em localhost" vs testes in-process** → aceito: o contrato é declarativo; os testes sobem um equivalente in-process em porta efêmera.

## Traceability

| Finding | Reviewer |
|---|---|
| Dependência de F05 | verification-coverage, contract |
| Ordem de R10 | comprehension |
| Testes fracos de CA1/CA2/CA4 | verification-coverage |
| Create vs Modify / rota no arquivo errado | impl-readiness |
| Fixtures do contrato errados | contract |

## Resolution

- Applied: B1 (com dependência explícita), majors de R10, receita, status, fixtures, testes e planos.
- Contested: Node mínimo para flags não usados.
- Accepted trade-off: a verificação de estados pós-cancelamento depende de F05 na main; F04 prova o painel com fixtures e a integração é repetida em F05.
- Residual: design e structural não rodaram (Essentials); registrado como `not run`.
