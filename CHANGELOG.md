# Changelog

Formato inspirado em Keep a Changelog; cada entrada cita o ticket da feature e o commit quando aplicável.

## [1.0.0] — 2026-12-17

### Adicionado

- **TICKET-F01** — núcleo de eventos, contas de participante, sessão assinada, área de organizador e isolamento R13; validações R01–R04.
- **TICKET-F02** — compra de um ingresso, reserva atômica de vaga (R05–R07), gateway simulado assíncrono (R08), código único e “Meus ingressos” (R09), vitrine.
- **TICKET-F03** — API de parceiros com contrato fixo, autenticação `X-Api-Key`, três rotas e erros 401/422/404/409.
- **TICKET-F04** — check-in com a precedência de R10 e painel de R12, restritos ao organizador dono.
- **TICKET-F05** — cancelamento de evento publicado, cascata confirmado→estornado e pendente→cancelado, guarda contra resposta tardia do gateway.
- Harness Docker: `scripts/up.sh`, `scripts/down.sh`, `scripts/gates.sh`, healthcheck, seed idempotente.
- Documentação Chain of Custody: PRD, evidências, cinco ADRs, tracker e fonte normalizada.
- Spec Witness: spec, plano, contrato, review Goldfish e avaliação independente por feature.

### Wave paralela

- F03 e F04 implementadas em branches separadas e integradas por PRs:
  - [#1 feat(F03): API de parceiros](https://github.com/janainamarchesi/catraca/pull/1) — merge `d9ecd43`
  - [#2 feat(F04): check-in e painel](https://github.com/janainamarchesi/catraca/pull/2) — merge `e12f7ed`

### Notas de operação

- `GATEWAY_TIME_SCALE=1` é o modo do avaliador; valores menores são apenas para testes automatizados.
- `scripts/down.sh` remove o volume de dados; o próximo `up` recria a seed.
- No Windows com execution policy restrita, use `npm.cmd run gates` em vez de `npm run gates`.
