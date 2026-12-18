# AGENTS.md — porta de entrada dos agentes

Este arquivo é o primeiro que um agente deve ler neste repositório. O `CLAUDE.md` aponta para cá.

## Comandos

| Ação | Comando |
|---|---|
| Subir tudo (clone limpo, com seed) | `bash scripts/up.sh` |
| Derrubar tudo | `bash scripts/down.sh` |
| Rodar os gates | `npm run gates` |
| Rodar só os testes | `npm test` |
| Subir em desenvolvimento | `DATA_DIR=./data npm start` |
| Rodar a seed manualmente | `npm run seed` |

Endereços: produto em `http://localhost:3000`, API em `http://localhost:3000/api/partner`, health em `/health`.
Credenciais da seed e chave de parceiro: [`README.md`](README.md#credenciais-da-seed).

## Regras do projeto

1. **A fonte de verdade é o brief.** As regras R01–R13 estão no PRD e na spec de cada feature. Não invente requisito; se não está no PRD/spec, pergunte.
2. **Spec antes de código.** Toda mudança começa na spec da feature (`specs/<slug>/SPEC.md`), passa pelo plano e contrato, e só então é implementada. Bug ou dívida contida pode ir direto para uma spec nova.
3. **Evidência antes de afirmação.** "Deve passar" não é resultado. Rode `npm run gates` e cole a saída.
4. **Quem implementa não avalia.** A avaliação é feita por um subagente novo, de contexto vazio, contra o contrato; o relatório em `specs/<slug>/evaluation/` não é alterado depois do commit.
5. **R07 é uma seção crítica síncrona.** Não introduza `await` entre a leitura das vagas ocupadas e a gravação do ingresso em `src/domain.js` (ADR-002).
6. **A resposta do gateway só vale para ingresso `pending`.** Cancelamento e estorno são terminais (ADR-003).
7. **Um caminho de compra.** Vitrine e API de parceiros usam `createPurchase`; não duplique regra de vaga/status (ADR-005).
8. **Isolamento no servidor.** Toda rota de organizador resolve `(eventId, organizerId)`; a UI não é a barreira (R13).
9. **O agente não faz merge.** Commits são permitidos; a decisão de merge é humana.
10. **Sem segredo real.** O modo padrão usa gateway simulado e nenhuma chave de pagamento.

## Mapa dos artefatos

- PRD, features, waves e critérios cross-feature: [`docs/PRD.md`](docs/PRD.md)
- Estado das features: [`docs/prd_progress.json`](docs/prd_progress.json) e [`state.json`](state.json)
- Spec/plano/contrato/review/avaliação: [`specs/`](specs/)
- Decisões arquiteturais: [`docs/adrs/`](docs/adrs/)
- Design docs do Chain of Custody: [`docs/design/`](docs/design/) e [`docs/TRACKER.md`](docs/TRACKER.md)
- Código: [`src/`](src/); testes: [`tests/`](tests/)
- Harness: [`scripts/`](scripts/), [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml)

## Fluxo de uma mudança

```
PRD feature → tickets/TICKET-F0N → specs/<slug>/SPEC.md
  → review Goldfish (contexto limpo)
  → specs/<slug>/PLAN.md + CONTRACT.md
  → implementação com TDD e commit por task
  → npm run gates
  → avaliação independente em specs/<slug>/evaluation/
  → state.json e README atualizados
```

Leia também [`README.md`](README.md), que tem o fluxo do avaliador e as decisões.
