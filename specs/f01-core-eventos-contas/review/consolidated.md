# Consolidated review — f01-core-eventos-contas

## Summary

🔴 4 · 🟡 12 · 🟢 6 (achados do revisor Essentials, deduplicados)

Reviewer: subagente de contexto limpo cobrindo comprehension, verification-coverage e impl-readiness.
Not run: `witness-goldfish-design` e `witness-goldfish-structural` (escopo Essentials, por decisão de custo do piloto).
Input: SPEC.md, PLAN.md e CONTRACT.md; repositório apenas para checar caminhos e testes.

## 🔴 Blockers

### B1 — CA2 verificava "aceita compra" sem verificar compra
- **Origem:** verification-coverage + contract.
- **Decisão:** PROPOSE FIX — a cláusula de compra saiu de CA2; ela pertence a F02 (CA7) e F03 (CA6). CA2 agora verifica somente vitrine e página de gestão.
- **Estado:** aplicado na spec, no contrato e no teste.

### B2 — CA2 dependia da listagem da API de parceiros (F03), que F01 não cria
- **Origem:** verification-coverage + impl-readiness.
- **Decisão:** PROPOSE FIX — CA2 passou a verificar a vitrine; a listagem da API é coberta por F03.
- **Estado:** aplicado.

### B3 — A ordem das tasks impedia CA1 antes das rotas de login/criação
- **Origem:** impl-readiness.
- **Decisão:** PARCIAL — a task 1 virou infraestrutura explícita (sem critério isolado), a task 2 cobre CA6 e a task 3 cobre CA1–CA5. O plano ganhou uma nota de dependência real.
- **Estado:** aplicado com residual aceito: o histórico de execução foi registrado depois da implementação; a prova é o teste nomeado no §8.

### B4 — Contrato declarava dependência de feature fora do escopo
- **Origem:** contract.
- **Decisão:** PROPOSE FIX — a mesma correção de B1/B2 removeu a dependência do manifesto de F01.
- **Estado:** aplicado.

## 🟡 Majors

- **R01–R04/R13 não estavam definidas no pacote** → aplicado: o §2 agora cita a definição de vagas ocupadas e a fonte (PRD); as regras completas continuam no PRD, que é o documento de altitude superior.
- **Unidade de preço não declarada** → aplicado: formulário em reais, persistência em centavos.
- **"Vagas ocupadas" sem definição** → aplicado: pendentes + confirmados (R05).
- **Conta de participante sem critério de aceite** → aplicado: CA6 e teste de signup/login/logout.
- **Estado atual dizia que evento/conta/área não existiam, mas o repositório já existia** → aplicado: a tabela agora diz "antes desta feature"; o repositório é a implementação avaliada.
- **CA3 usava ingressos de F02 via `addTicket` sem declarar** → aplicado: a spec declara fixtures diretos no store.
- **UI-F01-01 citava a página de gestão sem evidência** → aplicado: CA2 passou a buscar a página de gestão.
- **BE-F01-01 aceitava 404 ou 403, teste só aceitava 404** → aplicado: o contrato fixa 404.
- **DB-F01-01 dizia "store vazio" mas a criação exige organizador da seed** → aplicado: "store com a seed e sem eventos".
- **File Structure omitia `src/config.js`** → aplicado.
- **Spec citava `requireOwnedEvent`, plano produzia `getOwnedEvent`** → aplicado: `getOwnedEvent(store, eventId, organizerId)` é o único gate.
- **G5/CHANGELOG sem task** → aplicado: gate task adicionada ao PLAN.
- **Sem caso negativo de lotação/preço** → aplicado: teste CA1 com valores negativos.

## 🟢 Nits

- **"data futura" sem fronteira** → aplicado: comparação com o relógio do servidor.
- **"vitrine vazia" no file map** → aplicado: "vitrine (estado vazio e listagem de publicados)".
- **Consumes genérico no PLAN** → aplicado: assinaturas e arquivos citados.
- **Create em arquivos pré-existentes** → aplicado: `Modify` nas tasks seguintes.
- **Comandos `witness-verify`/`witness-mr`** → mantidos: são os comandos do framework Spec Witness; o gate executável equivalente é `npm run gates`.
- **IDs de CA no Coverage Manifesto** → contestado: o manifesto precisa copiar o texto verbatim; prefixar o ID quebraria a checagem do validador.
- **Fronteira de data/fuso** → aceito: o brief usa datas com folga; a normalização é UTC no servidor.

## Traceability

| Finding | Reviewer |
|---|---|
| CA2 sem compra/API | verification-coverage, contract |
| Tasks fora de ordem | impl-readiness |
| Preço/lotação sem unidade | comprehension |
| Conta sem CA | comprehension |
| Create vs Modify | impl-readiness |
| Assinaturas divergentes | impl-readiness |

## Resolution

- Applied: blockers B1, B2, B4; majors de contrato, unidade, conta, fixtures e plano.
- Contested: prefixo de IDs no manifesto (quebraria a regra verbatim).
- Accepted trade-off: o PLAN é retrospectivo; a ordem real foi store → auth/contas → eventos/gestão, e a prova é o teste determinístico, não a arqueologia do commit.
- Residual: design e structural não rodaram por escopo Essentials; registrado como `not run`, não como "sem achados".
