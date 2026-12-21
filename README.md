# Catraca

**Repositório público:** https://github.com/janainamarchesi/catraca

MVP de venda de ingressos para eventos pequenos, construído em modo agente com **Chain of Custody** (design docs) e **Spec Witness** (spec → revisão Goldfish → plano/contrato → implementação → avaliação independente).

O produto cobre o brief do desafio: vitrine, conta de participante, compra de um ingresso com gateway simulado assíncrono, área de organizador com check-in/painel/cancelamento e API de parceiros com contrato fixo.

---

## Como rodar

### Pré-requisitos

- Docker (com `docker compose`).
- Node.js 18+ (apenas para rodar os gates fora do container).
- Git.
- No Windows, use Docker Desktop ou WSL; os scripts Bash são para o avaliador Linux/macOS.

### Subir (um comando, do clone limpo)

```bash
bash scripts/up.sh
```

O comando constrói a imagem, sobe o container, espera o `/health` e carrega a seed no boot. Não há `npm install`, migração ou passo manual.

Para desenvolvimento local sem Docker:

```bash
DATA_DIR=./data npm start
```

### Derrubar

```bash
bash scripts/down.sh
```

Remove o container, a rede e o volume de dados do projeto. Depois do down, nenhuma porta do produto responde e nenhum container do projeto continua rodando.

### Gates

```bash
npm run gates
```

Roda `npm run lint` (checagem sintática de todos os módulos) e `npm test` (`node:test`). Não instala nada. A main integrada tem **34 testes** (6 F01 + 7 F02 + 7 F03 + 6 F04 + 8 F05, incluindo os cross-feature). No Windows com execution policy restrita, use `npm.cmd run gates`.

---

## Endereços

| Serviço | Endereço |
|---|---|
| Produto (`$WEB`) | `http://localhost:3000` |
| API de parceiros (`$API`) | `http://localhost:3000/api/partner` |
| Health | `http://localhost:3000/health` |

`$WEB` e `$API` compartilham o mesmo processo e a mesma porta; o caminho `/api/partner/*` é a API.

---

## Credenciais da seed

A seed roda no boot e é idempotente: rodar de novo não duplica contas nem falha.

| Papel | E-mail | Senha |
|---|---|---|
| Organizador A | `orga@catraca.test` | `catraca123` |
| Organizador B | `orgb@catraca.test` | `catraca123` |
| Participante | `ana@catraca.test` | `catraca123` |

**Chave de parceiro:** `catraca-partner-key` (cabeçalho `X-Api-Key`).

A chave e o segredo de sessão podem ser trocados por `PARTNER_API_KEY` e `SESSION_SECRET`; o modo padrão não usa nenhuma chave real de pagamento.

---

## Mapa dos artefatos

| Artefato | Caminho |
|---|---|
| PRD (features, dependências, waves, critérios cross-feature) | [`docs/PRD.md`](docs/PRD.md) |
| Estado do PRD (features e status) | [`docs/prd_progress.json`](docs/prd_progress.json) |
| Estado do projeto (feature → relatório mais recente) | [`state.json`](state.json) |
| Base de evidências do Chain of Custody | [`docs/design/EVIDENCE.md`](docs/design/EVIDENCE.md) |
| Fonte normalizada do brief | [`docs/design/SOURCE.md`](docs/design/SOURCE.md) |
| Rastreabilidade (source + código) | [`docs/TRACKER.md`](docs/TRACKER.md) |
| ADRs | [`docs/adrs/`](docs/adrs/) |
| F01 — spec, plano, contrato, review, avaliação | [`specs/f01-core-eventos-contas/`](specs/f01-core-eventos-contas/) |
| F02 — spec, plano, contrato, review, avaliação | [`specs/f02-compra-assincrona/`](specs/f02-compra-assincrona/) |
| F03 — spec, plano, contrato, review, avaliação | [`specs/f03-api-parceiros/`](specs/f03-api-parceiros/) |
| F04 — spec, plano, contrato, review, avaliação | [`specs/f04-checkin-painel/`](specs/f04-checkin-painel/) |
| F05 — spec, plano, contrato, review, avaliação | [`specs/f05-cancelamento-cascata/`](specs/f05-cancelamento-cascata/) |
| Porta de entrada dos agentes | [`AGENTS.md`](AGENTS.md) |
| Código | [`src/`](src/) |
| Testes | [`tests/`](tests/) |
| Harness | [`scripts/`](scripts/), [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml) |

Cada pasta de feature contém:

- `SPEC.md` — problema, hipótese, alternativas, critérios CA1..CAn e mapa de verificação;
- `PLAN.md` — arquivos, tasks, passos verificáveis e commits;
- `CONTRACT.md` — pré-requisitos, gates G0–G5, Coverage Manifesto verbatim e superfícies observáveis;
- `review/consolidated.md` — revisão Goldfish de contexto limpo;
- `evaluation/<data>-<commit>.md` — relatório do avaliador independente, imutável depois do commit.

### Avaliações independentes

| Feature | Commit avaliado | Relatório |
|---|---|---|
| F01 | `f4f23f7` | [`evaluation/2026-12-18-f4f23f7.md`](specs/f01-core-eventos-contas/evaluation/2026-12-18-f4f23f7.md) |
| F02 | `f4f23f7` | [`evaluation/2026-12-18-f4f23f7.md`](specs/f02-compra-assincrona/evaluation/2026-12-18-f4f23f7.md) |
| F03 | `b1cb26d` | [`evaluation/2026-12-18-b1cb26d.md`](specs/f03-api-parceiros/evaluation/2026-12-18-b1cb26d.md) |
| F04 | `a5d9e92` | [`evaluation/2026-12-18-a5d9e92.md`](specs/f04-checkin-painel/evaluation/2026-12-18-a5d9e92.md) |
| F05 | `7c79d1c` | [`evaluation/2026-12-21-7c79d1c.md`](specs/f05-cancelamento-cascata/evaluation/2026-12-21-7c79d1c.md) |

A primeira avaliação de F05 (`2026-12-18-ad89580.md`) reprovou CA4 na leitura de que qualquer POST deveria responder "Evento cancelado". O critério foi esclarecido para **código válido** — o caso do Fluxo do avaliador (C6) e compatível com a precedência de R10, em que código inexistente é a primeira condição. As auditorias seguintes fecharam lacunas de teste (check-in no estorno, código inválido, contagem no 404, ausência do formulário de edição e isolamento); o relatório mais recente aprova todos os itens de contrato e é o que o `state.json` aponta. G4 (code review separado) e G5 (MR) ficam como ressalvas de processo; G5 depende da publicação no GitHub.

---

## Decisões

| Tema | Decisão | Onde está registrado |
|---|---|---|
| Stack | Node.js sem dependências externas, um processo, persistência JSON com escrita atômica | [ADR-001](docs/adrs/ADR-001-node-sem-dependencias.md) |
| R07 sob concorrência | Checagem de vaga e criação do ingresso na **mesma seção síncrona**, sem `await` entre ler e gravar; teste de 30 compras simultâneas em duas rodadas | [ADR-002](docs/adrs/ADR-002-secao-critica-sincrona.md) |
| Gateway assíncrono | Timer por final de cartão; o callback só altera ingresso ainda `pending`, então cancelamento/estorno vencem a corrida | [ADR-003](docs/adrs/ADR-003-gateway-assincrono-com-guarda.md) |
| UI e sessão | HTML renderizado no servidor, formulários, cookie `HttpOnly` assinado; sem SPA | [ADR-004](docs/adrs/ADR-004-html-servidor-cookie-assinado.md) |
| API de parceiros | Adaptador fino sobre o mesmo motor de compra da vitrine; uma fonte de verdade para vaga, status e receita | [ADR-005](docs/adrs/ADR-005-api-parceiros-adaptador-fino.md) |
| Avaliação isolada | Quem implementa não avalia: relatório produzido por subagente de contexto vazio, com data, commit, ferramenta/modelo e evidência; o arquivo não é alterado depois do commit | [`specs/*/evaluation/`](specs/) |
| Atraso do gateway em teste | `GATEWAY_TIME_SCALE` só para testes; o modo padrão é `1` e segue 2–5 s / 30–40 s | [ADR-003](docs/adrs/ADR-003-gateway-assincrono-com-guarda.md) |

### Como R07 é garantida

`createPurchase` em [`src/domain.js`](src/domain.js) lê as vagas ocupadas, decide e grava o ingresso pendente **sem suspender o event loop**. Como o processo é único, duas requisições simultâneas não se intercalam nessa janela. A prova está em [`tests/f02-purchase.test.js`](tests/f02-purchase.test.js) (`CA4`): 30 requisições concorrentes em evento de lotação 5, duas rodadas, exatamente 5 × `202` e 25 × `409`.

### Como a avaliação é isolada

Cada feature tem um relatório em `specs/<slug>/evaluation/`, gerado por um subagente novo, sem o histórico da implementação, com o contrato como entrada. O relatório registra a data, o commit avaliado, a ferramenta/modelo e o veredito de cada item com a evidência (saída de comando ou resposta HTTP). Uma correção exige um **novo** relatório; o anterior não é editado.

---

## Wave paralela e PRs

A decomposição está no [PRD §13](docs/PRD.md#13-features-e-ordem-de-execução):

```
Wave 1: F01
Wave 2: F02
Wave 3: F03 + F04   ← implementadas em branches separadas, ao mesmo tempo
Wave 4: F05
```

A wave 3 é a wave paralela exigida. As duas branches foram criadas a partir do mesmo commit (`f574fc0`) e os commits se intercalam:

| Feature | Branch | Primeiro commit | Último commit |
|---|---|---|---|
| F03 | `feat/TICKET-F03-f03-api-parceiros` | `2fc48ea` · 2026-12-18 08:27:54 -0300 | `b1cb26d` · 08:33:24 |
| F04 | `feat/TICKET-F04-f04-checkin-painel` | `c57c721` · 2026-12-18 08:27:55 -0300 | `a5d9e92` · 08:33:00 |

Prova: o primeiro commit de F03 (`08:27:54`) é anterior ao último de F04 (`08:33:00`), e o primeiro de F04 (`08:27:55`) é anterior ao último de F03 (`08:33:24`).

PRs mergeados:

- F03 — [#1 feat(F03): API de parceiros](https://github.com/janainamarchesi/catraca/pull/1) — merge `d9ecd43`
- F04 — [#2 feat(F04): check-in e painel](https://github.com/janainamarchesi/catraca/pull/2) — merge `e12f7ed`

---

## Fluxo do avaliador (resumo)

1. Clone em pasta vazia e `bash scripts/up.sh`.
2. Entre como organizador A, crie um evento no futuro sem publicar; confirme que ele não aparece na vitrine nem em `GET /api/partner/events`.
3. Publique; confirme `availableSeats` e `priceCents` na API.
4. Crie uma conta de participante e compre com `4000000000000001`; recarregue “Meus ingressos” e veja o status virar confirmado em até 5 s.
5. Compre pela API com `4000000000000004`; confirme pendente e, após 45 s, recusado com a vaga liberada.
6. Rode a rajada de 30 compras simultâneas em evento novo de lotação 5: exatamente 5 × `202` e 25 × `409`.
7. Cancele um evento publicado: confirmados → estornados, pendentes → cancelados, compras novas → 404 `event_not_available`.
8. Confira check-in (mensagens exatas de R10), painel (R12) e isolamento entre organizadores (R13).
9. `bash scripts/down.sh`; `docker ps` não mostra container do projeto; `bash scripts/up.sh` sobe de novo com a seed.

Exemplo de rajada (Linux/macOS):

```bash
seq 30 | xargs -P 30 -I{} curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST "$API/api/partner/events/$EVENT/purchases" \
  -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"carga{}@example.com","cardNumber":"4000000000000001"}' | sort | uniq -c
```

Saída esperada: `5 202` e `25 409`.

---

## Estrutura do repositório

```
AGENTS.md                 porta de entrada dos agentes
CLAUDE.md                 aponta para AGENTS.md
docs/
  PRD.md                  produto + features + waves + critérios
  prd_progress.json       estado das features
  TRACKER.md              rastreabilidade
  adrs/                   cinco ADRs
  design/                 fonte normalizada, evidências, config do Chain of Custody
specs/
  f01..f05/               SPEC.md, PLAN.md, CONTRACT.md, review/, evaluation/
src/
  server.js               composição HTTP
  domain.js               eventos, compra, gateway, check-in, painel, cancelamento
  web.js                  UI renderizada no servidor
  partner-api.js          contrato fixo
  gateway.js              gateway simulado
  store.js                persistência JSON atômica
  auth.js                 scrypt + cookie assinado
  seed.js                 seed idempotente
tests/                    node:test
scripts/                  up.sh, down.sh, gates.sh, lint.mjs, seed-cli.mjs
```

---

## Limitações conhecidas

- Processo único: a garantia de R07 não vale entre processos (ADR-001/002).
- Timers do gateway não sobrevivem a um restart; um ingresso pendente pode ficar órfão (ADR-003).
- Sem atualização em tempo real: recarregar a página mostra o status novo.
- UI mínima, sem JavaScript; design não é avaliado pelo desafio.
- A chave de parceiro é compartilhada e de desenvolvimento; não há rotação.
