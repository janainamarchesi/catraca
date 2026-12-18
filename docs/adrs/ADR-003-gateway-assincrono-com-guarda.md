# ADR-003 — Gateway assíncrono por timer com guarda de status

## Status

`Accepted`

**Data:** 2026-12-17 · **Fonte:** `[R06] Fundadora`, `[R08] Fundadora`, `[R11] Fundadora`, `[GATEWAY] Brief`

---

## Contexto

A compra nasce pendente e é respondida sem esperar o gateway (`[R06] Fundadora`). O gateway simulado responde conforme o final do cartão, com atrasos de 2–5 s ou 30–40 s (`[GATEWAY] Brief`). Quando aprova, o ingresso fica confirmado; quando recusa, fica recusado e a vaga é liberada (`[R08] Fundadora`).

O cancelamento do evento é irreversível e, em até 10 s, converte confirmados em estornados e pendentes em cancelados; **resposta do gateway que chegue depois não muda o status de nenhum deles** (`[R11] Fundadora`). Há, portanto, uma corrida real entre a resposta do gateway e o cancelamento.

O brief permite atraso configurável no ambiente de testes, desde que o modo padrão siga a lista (`[DICAS] Brief`).

---

## Decisão

O gateway é uma função que agenda um callback com `setTimeout`, escolhendo resultado e atraso pelo final do cartão. O motor de compra registra o ingresso como `pending` e agenda a resposta.

Quando o callback chega, ele **relê o ingresso e só aplica a transição se o status ainda for `pending`**:

- `pending` + aprovado → `confirmed`;
- `pending` + recusado → `declined` (a vaga é liberada pela mudança de status);
- qualquer outro status (`cancelled`, `refunded`, `confirmed`, `declined`) → ignora a resposta e registra o evento como tardio.

O atraso é configurável por `GATEWAY_TIME_SCALE` (padrão `1`), usado apenas em testes; o modo padrão mantém 2–5 s / 30–40 s.

---

## Alternativas consideradas

### Espera bloqueante do gateway na requisição

**O que era:** segurar a resposta HTTP até o gateway responder, retornando `confirmed`/`declined` diretamente.

**Por que foi descartado:** viola `[R06] Fundadora` (a compra é respondida sem esperar o gateway) e faria o cartão 0003 prender a requisição por 30–40 s, impedindo a rajada concorrente e a experiência da vitrine.

**Trade-off:** ganharíamos um fluxo síncrono simples de testar, ao custo de violar o contrato e travar o servidor por dezenas de segundos.

### Fila de jobs persistida (ex.: BullMQ/Redis)

**O que era:** enfileirar a consulta ao gateway e processar em worker separado, com retry e persistência.

**Por que foi descartado:** adiciona Redis e um worker a um MVP local; o brief não exige durabilidade de jobs, só a transição de status e a guarda contra resposta tardia.

**Trade-off:** ganharíamos durabilidade e retry automático, ao custo de infraestrutura e de mais um componente no clone limpo.

### Polling do estado do gateway

**O que era:** o frontend consulta o status do ingresso até a mudança.

**Por que foi descartado:** não é necessário: a página é recarregada e o status já está no estado. Polling adicionaria carga e complexidade sem requisito (`[ESCOPO] Brief`: tempo real fora de escopo).

**Trade-off:** ganharíamos atualização mais fluida, ao custo de complexidade e de um requisito que não existe.

---

## Consequências

### Positivas

- A compra responde em milissegundos, como R06 exige.
- O cancelamento pode vencer a corrida: o status `cancelled`/`refunded` é terminal para a resposta do gateway.
- O atraso é testável em milissegundos sem mudar o modo padrão do avaliador.

### Negativas

- **Timers vivem no processo**: reiniciar o servidor perde respostas agendadas, deixando ingressos `pending` órfãos. O MVP não exige retomada; um reinício no meio do fluxo exige nova compra.
- A guarda de status é uma regra de aplicação; um novo caminho de escrita que altere status sem passar por ela pode reabrir a corrida.
- `GATEWAY_TIME_SCALE` é uma porta de teste que, se usada em produção, distorce o comportamento; o README precisa deixar claro que o padrão é `1`.
- Sem retry: uma resposta perdida por erro de processo não é reenviada.

### Trade-off explícito

> Aceitamos **perder respostas agendadas em um reinício e não ter retry** em troca de **uma implementação local, determinística e testável da resposta assíncrona, com a guarda que R11 exige**.

---

## Referências

- Fonte: `[R06] Fundadora`, `[R08] Fundadora`, `[R11] Fundadora`, `[GATEWAY] Brief`, `[DICAS] Brief`
- Código: `src/gateway.js`, `src/domain.js` — `resolveGateway`
- Relacionadas: ADR-002
