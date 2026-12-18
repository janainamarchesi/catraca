# Evidence Base — Catraca MVP

> Artefato de trabalho do método Chain of Custody. **Não é o deliverable**; é a entrada de todos os documentos.
> Fonte integral: [`SOURCE.md`](SOURCE.md) (transcrição fiel do brief `challenge_briefing_agente.docx`).
> Sistema existente: **greenfield** — o brief diz explicitamente que o código da primeira tentativa foi descartado (`[INTRO] Brief`). Não há símbolo de código pré-existente a mapear.
> Data da extração: 2026-12-17.

---

## 1. Tabela de evidências

| # | Localizador | Tipo | Fato (uma linha) | Vai para |
|---|---|---|---|---|
| E01 | `[INTRO] Brief` | Constraint | O desafio parte de um código descartado; o MVP começa do zero, só com o brief. | PRD §1, ADR-001 |
| E02 | `[OBJ] Brief` | Requirement | Entregar produto funcionando com um comando, PRD, specs/planos/contratos, relatórios independentes, estado, harness e wave paralela. | PRD §4, §11 |
| E03 | `[BRIEF] Brief` | Constraint | As regras R01–R13 são a fonte de verdade do comportamento; stack, telas e modelagem ficam a critério do time. | PRD §5, ADR-001 |
| E04 | `[R01] Fundadora` | Requirement | Evento tem nome, data/hora futura, local, lotação ≥ 1 e preço > 0; validade na criação e na edição. | RF-01 |
| E05 | `[R02] Fundadora` | Requirement | Todo evento nasce rascunho; só publicado e não cancelado aparece na vitrine/API e aceita compra. | RF-02 |
| E06 | `[R03] Fundadora` | Requirement | Lotação nunca abaixo das vagas ocupadas; mudança de preço só vale para compras posteriores. | RF-03 |
| E07 | `[R04] Fundadora` | Requirement | Cada evento tem URL própria de gestão com editar, publicar, cancelar, check-in e painel. | RF-04 |
| E08 | `[R05] Fundadora` | Requirement | Ocupadas = pendentes + confirmados; disponíveis = lotação − ocupadas; evento cancelado tem 0 disponíveis. | RF-05 |
| E09 | `[R06] Fundadora` | Requirement | Compra é de um ingresso, nasce pendente, ocupa vaga e responde sem esperar o gateway. | RF-06 |
| E10 | `[R07] Fundadora` | Requirement | Sem vaga: vitrine mostra "Ingressos esgotados" e API responde `sold_out`; ocupadas nunca passam da lotação sob concorrência. | RF-07, ADR-002 |
| E11 | `[R08] Fundadora` | Requirement | Aprovação do gateway → confirmado; recusa → recusado e vaga liberada. | RF-08 |
| E12 | `[R09] Fundadora` | Requirement | Código único por ingresso; "Meus ingressos" mostra evento, status e código. | RF-09 |
| E13 | `[R10] Fundadora` | Requirement | Check-in segue a ordem de mensagens: inválido, evento cancelado, não confirmado, já utilizado, entrada liberada. | RF-10 |
| E14 | `[R11] Fundadora` | Requirement | Cancelamento de publicado é irreversível; em ≤10 s confirmados→estornados e pendentes→cancelados; resposta tardia do gateway não muda status. | RF-11, ADR-003 |
| E15 | `[R12] Fundadora` | Requirement | Painel conta confirmados (inclui check-in), pendentes, check-ins, disponíveis, receita pelo preço da compra e estornados. | RF-12 |
| E16 | `[R13] Fundadora` | Requirement | Organizador só vê/opera os próprios eventos, inclusive por URL direta; participante/visitante não acessam a área. | RF-13 |
| E17 | `[GATEWAY] Brief` | Constraint | Gateway simulado responde pelo final do cartão: 0001 aprova 2–5 s, 0002 recusa 2–5 s, 0003 aprova 30–40 s, 0004 recusa 30–40 s, outros recusam 2–5 s. | RF-06, RF-08, ADR-003 |
| E18 | `[GATEWAY] Brief` | Constraint | Cartão tem 16 dígitos; fora disso a compra é rejeitada antes de criar o ingresso. | RF-06 |
| E19 | `[API] Brief` | Requirement | API de parceiros com contrato fixo; `X-Api-Key` obrigatória; ausência/chave inválida → 401 `unauthorized`. | RF-14, ADR-005 |
| E20 | `[API] Brief` | Requirement | Ordem dos erros de compra: corpo inválido 422, evento indisponível 404, sem vaga 409. | RF-14 |
| E21 | `[API] Brief` | Requirement | Consulta de ingresso por id, de qualquer canal; inexistente → 404 `ticket_not_found`; compra API não vincula conta mas conta para lotação/painel/check-in/cancelamento. | RF-14 |
| E22 | `[REQ-1] Avaliador` | Requirement | PRD com ≥5 features, provê/consome, grafo, waves (uma com ≥2 features), critérios por feature e cross-feature, R01–R13 citadas, fora de escopo. | PRD §6–§8 |
| E23 | `[REQ-2] Avaliador` | Requirement | Cada feature tem spec, plano e contrato; cada critério do PRD mapeia para ≥1 item verificável. | SPEC/PLAN/CONTRACT de cada feature |
| E24 | `[REQ-3] Avaliador` | Requirement | Harness: subir do clone limpo, derrubar, gates, seed idempotente com 2 organizadores + 1 participante, gateway simulado sem chave, AGENTS.md. | PRD NFR, README, AGENTS.md |
| E25 | `[REQ-4] Avaliador` | Requirement | Uma wave com ≥2 features em branches simultâneas, integradas por PRs; primeiro commit de cada PR anterior ao último dos outros. | PRD §7, README |
| E26 | `[REQ-5] Avaliador` | Requirement | Avaliador separado do implementador; relatório por feature com data, commit, ferramenta/modelo, veredito e evidência; não é alterado após commit. | PRD §12, `specs/*/evaluation/` |
| E27 | `[REQ-6] Avaliador` | Requirement | Arquivo de estado com status e caminho do relatório mais recente por feature; caminhos existem. | `state.json` |
| E28 | `[TEC] Brief` | Constraint | Avaliador tem Linux/macOS, Docker, Git e Node LTS; runtime além de Node roda em container; no Windows, WSL. | ADR-001, README |
| E29 | `[ESCOPO] Brief` | Discard | Deploy, gateway real, e-mail/notificações, app mobile/design, cadastro de organizador, múltiplos ingressos/mapa, cancelamento/transferência pelo participante, tempo real e fuso ficam fora. | PRD §5.2 |
| E30 | `[CRITERIOS] Brief` | Requirement | Critérios de aceite são obrigatórios e verificados pelo Fluxo do avaliador, incluindo 30 compras concorrentes → 5×202 + 25×409. | PRD §11, SPECs |
| E31 | `[FLUXO] Brief` | Requirement | Fluxo público de 18 passos define a cobrança ponta a ponta na main, a partir de clone limpo. | PRD §12, README |
| E32 | `[ENTREGA] Brief` | Requirement | README deve ter como rodar, endereços, credenciais, mapa de artefatos, decisões e links dos PRs. | README |
| E33 | `[DICAS] Brief` | Constraint | O atraso do gateway pode ser configurável em testes, mas o modo padrão segue a lista; concorrência deve ser repetida em eventos novos. | ADR-003, testes |
| E34 | `[REQ] Brief` | Constraint | Requisitos dizem "como chegar lá"; o brief diz o que o produto faz. | PRD §4 |
| E35 | `[EVENTOS] Brief` | Requirement | Seção de regras de eventos (contexto de R01–R04). | RF-01–RF-04 |
| E36 | `[VAGAS] Brief` | Requirement | Seção de vagas e compra (contexto de R05–R09). | RF-05–RF-09 |
| E37 | `[CHECKIN] Brief` | Requirement | Seção de check-in (contexto de R10). | RF-10 |
| E38 | `[PAINEL] Brief` | Requirement | Seção de painel (contexto de R12). | RF-12 |
| E39 | `[ACESSO] Brief` | Requirement | Seção de acesso (contexto de R13). | RF-13 |

### Tipos

`Decision` · `Requirement` · `Constraint` · `Discard` · `Defer` · `Open` · `Code hook` · `Noise`

> Nenhum item desta tabela é `Open`: o brief fecha o comportamento do produto. As decisões de stack e implementação são **derivações** (Apêndice A do tracker) porque o brief delega explicitamente (`[BRIEF] Brief`).

---

## 2. Mapa da superfície de integração

O repositório é greenfield (`[INTRO] Brief`: "Você começa do zero, só com o brief"). Não há arquivo, classe ou assinatura pré-existente. A superfície que a implementação **cria** e que precisa permanecer estável é:

### 2.1 Contrato HTTP da API de parceiros

**Símbolo real (a criar):** `createPartnerApi(deps)` em `src/partner-api.js` — rotas `GET /api/partner/events`, `POST /api/partner/events/:eventId/purchases`, `GET /api/partner/tickets/:ticketId`.

**Hoje:** não existe.

**Como a feature acopla:** implementa o contrato fixo consumido pelo avaliador via `curl`.

**O que isso força:** os nomes de campo, status HTTP e códigos de erro são imutáveis (`[API] Brief`); a API é um adaptador fino sobre o mesmo motor de compra da vitrine.

**Origem:** `[API] Brief`.

### 2.2 Motor de compra e ocupação de vagas

**Símbolo real (a criar):** `createPurchase({ eventId, buyerEmail, cardNumber, channel })` em `src/domain.js`.

**Hoje:** não existe.

**Como a feature acopla:** vitrine, API de parceiros, check-in, painel e cancelamento leem e escrevem o mesmo estado de ingressos.

**O que isso força:** a checagem de vaga e a criação do ingresso precisam ser atômicas dentro do processo; nenhum canal pode ter caminho próprio que ignore a ocupação (`[R05]`, `[R06]`, `[R07]`).

**Origem:** `[R05] Fundadora`, `[R06] Fundadora`, `[R07] Fundadora`.

### 2.3 Gateway simulado

**Símbolo real (a criar):** `scheduleGateway(cardNumber, callback)` em `src/gateway.js`.

**Hoje:** não existe.

**Como a feature acopla:** o motor de compra agenda a resposta e altera o ingresso quando ela chega.

**O que isso força:** a resposta assíncrona não pode reverter um status já decidido por cancelamento (`[R11] Fundadora`); o atraso padrão segue a lista (`[GATEWAY] Brief`).

**Origem:** `[GATEWAY] Brief`, `[R11] Fundadora`.

### 2.4 Harness e seed

**Símbolo real (a criar):** `seed(store)` em `src/seed.js`; comandos `docker compose up/down` e `npm run gates`.

**Hoje:** não existe.

**Como a feature acopla:** o avaliador sobe o produto a partir de um clone limpo e usa as credenciais da seed.

**O que isso força:** seed idempotente; nenhuma chave real de pagamento; portas e containers encerrados no down.

**Origem:** `[REQ-3] Avaliador`, `[ENTREGA] Brief`.

---

## 3. Candidatos a decisão

Critério: alternativa real · consequência duradoura · alguém vai querer reabrir.

| # | Decisão | Alternativa real | Consequência duradoura? | Vira ADR? |
|---|---|---|---|---|
| D1 | Node.js sem dependências externas, um processo, persistência JSON | Express + SQLite; Postgres em container | Sim: define deploy e operação | Sim — ADR-001 |
| D2 | Seção crítica síncrona no event loop para reservar vaga | Transação de banco com row lock; fila externa | Sim: é a garantia de R07 | Sim — ADR-002 |
| D3 | Gateway assíncrono por timers com guarda de status | Espera bloqueante; fila de jobs; polling | Sim: define semântica de R08/R11 | Sim — ADR-003 |
| D4 | HTML renderizado no servidor + cookie assinado, sem SPA | React/Vue SPA; template engine | Sim: define o frontend e a sessão | Sim — ADR-004 |
| D5 | API de parceiros como adaptador fino do motor de compra | Serviço separado; duplicar lógica | Sim: evita divergência entre canais | Sim — ADR-005 |
| D6 | Seed no boot, idempotente, credenciais fixas de desenvolvimento | Comando de seed separado; fixtures por teste | Sim: o avaliador depende disso | Não — detalhe de harness (README/FDD) |
| D7 | Zero dependências também no teste (`node:test`) | Jest/Vitest | Sim, mas consequência menor | Não — detalhe de plano |

---

## 4. O que NÃO entra

| Item | Categoria | Localizador | Por quê |
|---|---|---|---|
| Deploy e qualquer ambiente além do local | discarded | `[ESCOPO] Brief` | Fora de escopo explícito |
| Gateway de pagamento real, e-mail e notificações | discarded | `[ESCOPO] Brief` | Fora de escopo explícito |
| App mobile e qualidade visual | discarded | `[ESCOPO] Brief` | Nenhum critério avalia design |
| Cadastro de organizador pelo produto | discarded | `[ESCOPO] Brief` | Organizadores vêm da seed |
| Mais de um ingresso por compra, mapa de assentos, cancelamento/transferência pelo participante | discarded | `[ESCOPO] Brief` | Fora de escopo explícito |
| Atualização em tempo real | discarded | `[ESCOPO] Brief` | Recarregar a página basta |
| Fuso horário | discarded | `[ESCOPO] Brief` | Fluxo usa datas com folga |

> Nenhum item desta seção pode reaparecer como requisito.

---

## 5. Lacunas da fonte

| Lacuna | Impacto | Onde registrar |
|---|---|---|
| O brief não fixa stack, banco, framework de UI nem formato de persistência | Decisão do time | ADR-001, ADR-004 |
| O brief não define a técnica de garantia de R07 sob concorrência | Decisão do time, com prova | ADR-002 |
| O brief não define como implementar a resposta assíncrona do gateway | Decisão do time | ADR-003 |
| O brief não define os IDs de evento/ingresso além de "strings no formato que você escolher" | Decisão do time | RF-01, RF-09, README |
| O brief não define a divisão em features nem as waves | Decisão do time | PRD §6–§7 |
| O brief não define o formato do arquivo de estado | Decisão do time | `state.json`, README |

> Nenhuma lacuna foi preenchida com valor inventado: cada uma virou uma decisão explícita ou um item de escopo.

---

## Critério de saída

- [x] Todo item tem localizador válido, conferido contra `SOURCE.md`.
- [x] Todo item tem tipo.
- [x] Todo code hook tem caminho (a criar) declarado como derivado; não há símbolo pré-existente.
- [x] Todo candidato a decisão foi avaliado pelos três critérios.
- [x] Lacunas listadas; nenhuma preenchida por invenção.
