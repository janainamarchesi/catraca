# ADR-002 — Seção crítica síncrona no event loop para reservar vaga

## Status

`Accepted`

**Data:** 2026-12-17 · **Fonte:** `[R05] Fundadora`, `[R06] Fundadora`, `[R07] Fundadora`

---

## Contexto

R07 exige que as vagas ocupadas nunca passem da lotação, **nem com compras simultâneas**, e o critério de aceite é explícito: 30 compras simultâneas em um evento de lotação 5 produzem exatamente 5 respostas `202` e 25 `409`, em duas rodadas (`[CRITERIOS] Brief`, `[FLUXO] Brief` passo 15). O brief observa que garantir isso não foi abordado no módulo e que pesquisar e provar faz parte do desafio (`[R07] Fundadora`).

A compra nasce pendente e já ocupa vaga, mas a resposta ao comprador não espera o gateway (`[R06] Fundadora`). Ou seja, a decisão de reservar acontece **antes** de qualquer I/O assíncrono do gateway.

O processo é único por decisão de arquitetura (ADR-001). Node executa JavaScript em um único thread, com um event loop: duas funções síncronas não se intercalam.

---

## Decisão

A checagem de disponibilidade e a criação do ingresso pendente acontecem em **uma única seção síncrona**, sem `await` entre a leitura das vagas ocupadas e a gravação do novo ingresso.

Concretamente, `createPurchase`:

1. lê o evento e calcula `occupied = pending + confirmed` de forma síncrona;
2. se `occupied >= capacity`, retorna `sold_out` sem criar ingresso;
3. se há vaga, cria o ingresso `pending` e grava o estado **antes** de retornar;
4. só então agenda a resposta do gateway.

Nenhum handler pode inserir um `await` entre os passos 1–3. A regra é verificada por teste de concorrência com 30 requisições simultâneas em duas rodadas.

---

## Alternativas consideradas

### Transação de banco com `SELECT ... FOR UPDATE` / row lock

**O que era:** persistir em SQLite ou Postgres e delegar a atomicidade ao banco.

**Por que foi descartado:** exigiria um banco com transações e, no caso de Postgres, um serviço adicional (ADR-001). O ganho de correção seria real, mas o custo operacional no clone limpo é maior que o benefício para um MVP de processo único.

**Trade-off:** ganharíamos garantia entre processos e durabilidade transacional, ao custo de dependência nativa/serviço e de um passo a mais no harness.

### Fila serializada de compras (mutex assíncrono)

**O que era:** uma fila em memória que processa uma compra por vez, com `await`.

**Por que foi descartado:** um mutex assíncrono também funciona, mas introduz uma janela entre a checagem e a gravação se o código for refatorado; a seção síncrona é mais simples de provar e não precisa de biblioteca. A fila seria necessária apenas se houvesse I/O entre a checagem e a reserva.

**Trade-off:** ganharíamos extensibilidade para operações assíncronas dentro da seção crítica, ao custo de uma peça de coordenação a mais e de um teste de corrida mais difícil.

### Índice único no banco como rede de segurança

**O que era:** contar vagas e deixar o banco rejeitar a inserção excedente.

**Por que foi descartado:** sem banco relacional, não há índice único; e a contagem ainda precisaria ser atômica.

**Trade-off:** ganharíamos uma segunda barreira, ao custo de uma dependência que o MVP não tem.

---

## Consequências

### Positivas

- R07 é demonstrável com uma rajada real de 30 requisições: 5 `202` e 25 `409`.
- O caminho de compra não bloqueia o event loop esperando o gateway; a resposta é imediata (`[R06] Fundadora`).
- A regra é local e auditável em uma função, não distribuída por middlewares.

### Negativas

- **A garantia vale para um processo.** Dois containers ou um cluster Node quebrariam a atomicidade; a decisão precisa ser reaberta antes de escalar.
- A seção crítica é uma convenção de código: um `await` acidental entre checagem e gravação reabre a corrida. O teste de concorrência é a rede, não o compilador.
- A escrita síncrona do arquivo JSON a cada compra limita throughput; aceitável no volume do MVP, não em carga alta.

### Trade-off explícito

> Aceitamos **uma garantia restrita a um único processo e uma disciplina de código frágil a refatoração** em troca de **R07 provada com complexidade mínima e sem banco externo**.

---

## Referências

- Fonte: `[R05] Fundadora`, `[R06] Fundadora`, `[R07] Fundadora`, `[CRITERIOS] Brief`
- Código: `src/domain.js` — `createPurchase`
- Relacionadas: ADR-001, ADR-003
