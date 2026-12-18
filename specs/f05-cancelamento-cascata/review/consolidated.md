# Consolidated review — f05-cancelamento-cascata

## Summary

🔴 2 · 🟡 4 · 🟢 8 (achados do revisor Essentials, deduplicados)

Reviewer: subagente de contexto limpo cobrindo comprehension, verification-coverage e impl-readiness.
Not run: `witness-goldfish-design` e `witness-goldfish-structural` (escopo Essentials).
Input: SPEC.md, PLAN.md, CONTRACT.md; repositório para checar caminhos e testes.

## 🔴 Blockers

### B1 — PLAN dizia "Create" para arquivos existentes e não reproduzia o passo vermelho
- **Origem:** impl-readiness.
- **Decisão:** PROPOSE FIX — `src/domain.js`, `src/web.js` e `src/server.js` viraram `Modify`; o gate task e a nota de ordem real foram adicionados.
- **Estado:** aplicado com residual aceito (plano retrospectivo).

### B2 — Task 1 cobria CA1/CA2/CA5, mas os testes exigiam rotas/UI de outra task
- **Origem:** impl-readiness.
- **Decisão:** PARCIAL — a task 1 ficou com a cascata de domínio; a nota de execução registra que a prova ponta a ponta é o teste de integração. A spec continua sendo a fonte de verdade.
- **Estado:** residual aceito e justificado abaixo.

## 🟡 Majors

- **Relógio de 10 s/45 s indefinido** → aplicado: CA2 define o instante de referência, o polling e a escala de teste (`0.02`).
- **CA4 com "ou" entre duas mensagens** → aplicado: a página exibe a mensagem no lugar do campo e o POST responde a mesma mensagem; o teste mira `data-testid="checkin-message"`.
- **Teste de CA4 casava o texto da página inteira** → aplicado: o teste agora exige o testid da mensagem, e a página cancelada tem `data-testid="event-cancelled"`.
- **Teste de CA2 lia o status imediatamente** → aplicado: polling de até 10 s; uma implementação assíncrona conforme passa.
- **Assinatura de `cancelEvent` divergente** → aplicado: `cancelEvent(store, organizerId, eventId)`.
- **Escala de teste não documentada** → aplicado: `GATEWAY_TIME_SCALE=0.02`, 30–40 s → 600–800 ms.

## 🟢 Nits

- **"Estornados anterior" e check-ins** → aplicado: inclui confirmados que já passaram pelo check-in.
- **Só resposta tardia aprovada** → aplicado: CA2 adiciona o cenário 0004 (recusa tardia).
- **CA5/CA6 repetem CA2/CA3** → aceito: são cross-feature (F02→F05 e F04→F05) e a repetição é intencional.
- **Consumes genérico** → aplicado.
- **G4/G5 citam `witness-verify`/`witness-mr`** → mantidos como comandos do framework; o gate executável é `npm run gates`.
- **Prerequisites apontam serviço em localhost** → aceito: contrato declarativo; testes usam app in-process.
- **G0 com review pendente** → aplicado em parte: este consolidado existe; a aprovação formal da spec é gate humano e o status permanece `Review`.
- **PATH do relatório de avaliação** → aplicado: `specs/f05-cancelamento-cascata/evaluation/`.

## Traceability

| Finding | Reviewer |
|---|---|
| Relógio de 10 s/45 s | comprehension |
| CA4 either/or | comprehension |
| Teste de CA4 fraco | verification-coverage |
| CA2 sem polling | verification-coverage |
| Create vs Modify / task ordering | impl-readiness |
| Assinatura de cancelEvent | impl-readiness |

## Resolution

- Applied: relógio, mensagem normativa, polling, testids, cenário 0004, assinatura e escala.
- Contested: repetição de CA5/CA6 não é redundância acidental; é a cobertura cross-feature exigida pelo PRD.
- Accepted trade-off: o PLAN é retrospectivo; a ordem real de execução e os testes determinísticos são a prova. O cancelamento é síncrono no MVP e o teste aceita qualquer implementação que conclua em até 10 s.
- Residual: design e structural não rodaram (Essentials); registrado como `not run`, não como "sem achados".
