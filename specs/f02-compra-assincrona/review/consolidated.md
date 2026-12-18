# Consolidated review — f02-compra-assincrona

## Summary

🔴 6 · 🟡 9 · 🟢 7 (achados do revisor Essentials, deduplicados)

Reviewer: subagente de contexto limpo cobrindo comprehension, verification-coverage e impl-readiness.
Not run: `witness-goldfish-design` e `witness-goldfish-structural` (escopo Essentials).
Input: SPEC.md, PLAN.md, CONTRACT.md; repositório para checar caminhos e testes.

## 🔴 Blockers

### B1 — Tabela cartão → resultado/atraso não estava na spec
- **Origem:** comprehension.
- **Decisão:** PROPOSE FIX — a spec agora enumera 0001/0002/0003/0004/outros, atraso e resultado, e o cartão de 16 dígitos.
- **Estado:** aplicado.

### B2 — CA3/CA4 verificavam pela API de parceiros, declarada fora do escopo
- **Origem:** verification-coverage + contract.
- **Decisão:** PROPOSE FIX — CA3/CA4 passaram a descrever o motor de compra e a vitrine; a metade HTTP é coberta por F03 (CA2/CA7). O contrato ganhou uma nota cross-feature.
- **Estado:** aplicado.

### B3 — CA5 exigia a receita do painel (F04)
- **Origem:** verification-coverage.
- **Decisão:** PROPOSE FIX — CA5 passou a exigir o snapshot de preço no ingresso; o painel que soma esse preço é F04.
- **Estado:** aplicado.

### B4 — PLAN dizia "Create" para arquivos que já existiam e criava `domain.js` do zero
- **Origem:** impl-readiness.
- **Decisão:** PROPOSE FIX — `src/domain.js`, `src/web.js` e `src/server.js` viraram `Modify`; o plano declara que as funções de F01 são preservadas.
- **Estado:** aplicado.

### B5 — Nenhuma task criava o adaptador da API, usado por CA3/CA4
- **Origem:** impl-readiness.
- **Decisão:** PROPOSE FIX — a API é declarada como F03; CA3/CA4 do motor não dependem dela no pacote de F02. A integração HTTP é uma gate/feature de F03.
- **Estado:** aplicado.

### B6 — Task 1 só produzia o gateway, mas reivindicava CA1/CA2 ponta a ponta
- **Origem:** impl-readiness.
- **Decisão:** PROPOSE FIX — a task 1 agora declara "gateway unitário (habilita CA1/CA2)"; a ponta a ponta é provada na task 3.
- **Estado:** aplicado com residual aceito (plano retrospectivo).

## 🟡 Majors

- **Valores de status e rótulos não enumerados** → aplicado: `pending/confirmed/declined/cancelled/refunded` e rótulos PT-BR.
- **"30 compras simultâneas pela API" ambíguo** → aplicado: 30 chamadas concorrentes ao mesmo motor; a variante HTTP é F03.
- **Identidade do comprador não declarada** → aplicado: vitrine exige participante logado; API usa `buyerEmail` sem conta.
- **Códigos de rejeição 422/404 não normativos** → aplicado: 422 `invalid_request`, 404 `event_not_available`, 409 `sold_out` na ordem do contrato.
- **Mitigação de resposta tardia sem entrada de verificação** → aplicado: a spec/contrato de F05 cobre a resposta tardia; F02 declara a dependência.
- **CA4 só verificava ocupação final, não "nunca"** → aceito com justificativa: a seção síncrona torna a leitura e a gravação indivisíveis no processo único; o teste prova 5/25 em duas rodadas e `occupied = 5`.
- **Interfaces genéricas no PLAN** → aplicado: `scheduleGateway`, `createPurchase` e `availableSeats` citados com arquivo.
- **Tasks 2/3/4 reivindicavam os mesmos critérios** → aplicado: a task 4 cobre só CA4; a task 3 cobre a UI.

## 🟢 Nits

- **R13 não estava na spec** → aplicado: nota de que o isolamento é herdado de F01.
- **Ingresso pendente órfão sem artefato** → aplicado: documentado no README e no ADR-003.
- **CA5 com apenas dois códigos** → aceito: a unicidade é garantida por geração e checagem; o teste cobre dois códigos e a rajada cobre cinco ingressos.
- **5 s verificado com escala** → aceito: o modo padrão usa 2–5 s; a escala é documentada em ADR-003 e no README.
- **Corrida do pendente** → aceito: o teste usa 0004 com janela comprimida e polling; o estado é determinístico.
- **Create repetido nos testes** → aplicado: primeiro Create, demais Modify.
- **Relatório de avaliação sem task** → aplicado: gate task adicionada.

## Traceability

| Finding | Reviewer |
|---|---|
| Tabela de cartões ausente | comprehension |
| API fora do escopo em CA3/CA4 | verification-coverage, contract |
| Painel em CA5 | verification-coverage |
| Create vs Modify | impl-readiness |
| Task 1 sem rota | impl-readiness |
| Status/labels ausentes | comprehension |

## Resolution

- Applied: B1–B6; tabela de cartões, status, ordem de erros, escopo cross-feature, planos e gate task.
- Contested: nenhum.
- Accepted trade-offs: CA4 prova o "nunca" pela atomicidade da seção crítica + duas rajadas, não por amostragem em voo; a escala de teste é uma decisão documentada.
- Residual: design e structural não rodaram (Essentials); registrado como `not run`.
