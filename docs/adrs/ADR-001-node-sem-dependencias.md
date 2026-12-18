# ADR-001 — Node.js sem dependências externas, processo único e persistência JSON

## Status

`Accepted`

**Data:** 2026-12-17 · **Fonte:** `[TEC] Brief`, `[INTRO] Brief`

---

## Contexto

O avaliador tem Linux ou macOS, Docker, Git e Node.js LTS; qualquer runtime além de Node precisa rodar em container (`[TEC] Brief`). O produto precisa subir a partir de um clone limpo com **um comando, sem nenhum outro passo** (`[REQ-3] Avaliador`, `[ENTREGA] Brief`). O código da primeira tentativa foi descartado (`[INTRO] Brief`), então não há legado a preservar.

O volume é de um MVP local: eventos pequenos, duas dezenas de compras por evento, um avaliador humano/automático exercitando o fluxo por `curl` e pela interface. Não há requisito de deploy, banco externo, multiusuário em escala ou persistência distribuída (`[ESCOPO] Brief`).

A stack é livre (`[BRIEF] Brief`), mas cada dependência externa aumenta o número de passos entre o clone e o produto no ar.

---

## Decisão

Adotamos **Node.js puro, sem dependências npm de runtime**, um único processo HTTP e persistência em um arquivo JSON local (`data/db.json`), com escrita atômica (arquivo temporário + `rename`).

- HTTP: `node:http`.
- Criptografia de senha: `node:crypto` (scrypt).
- Sessão: cookie assinado com HMAC.
- Testes: `node:test` + `assert`, sem framework externo.
- Container: `node:22-alpine`, sem etapa de instalação de dependências.

---

## Alternativas consideradas

### Express + SQLite

**O que era:** um framework HTTP maduro e um banco relacional embutido.

**Por que foi descartado:** `better-sqlite3` é um módulo nativo; o build dentro do container e em máquinas diferentes adiciona falha de instalação exatamente no passo que o avaliador executa. Express adiciona `node_modules`, lockfile e superfície de supply chain sem resolver um requisito do brief.

**Trade-off:** ganharíamos ergonomia de rotas e consultas SQL, ao custo de um passo de instalação e de um risco de build nativo no clone limpo.

### Postgres em container separado

**O que era:** um serviço de banco no `docker compose`, com transações reais.

**Por que foi descartado:** exige orquestração, healthcheck, volume e migração; o avaliador teria mais um ponto de falha e o "um comando" passaria a depender de dois containers saudáveis. O volume do MVP não justifica.

**Trade-off:** ganharíamos transações e concorrência entre processos, ao custo de complexidade operacional desproporcional ao problema.

---

## Consequências

### Positivas

- Clone limpo → `docker compose up --build -d` sobe sem `npm install`.
- Nenhuma dependência de terceiros para auditar; o runtime é o Node do avaliador.
- Estado inspecionável em um arquivo JSON, o que facilita a avaliação e o seed.

### Negativas

- **Não há concorrência entre processos**: a garantia de R07 depende de um único processo (ver ADR-002). Escalar horizontalmente exigiria reabrir esta decisão.
- **Persistência em arquivo** não tem transações, índices nem consultas; toda leitura é em memória e toda escrita reescreve o arquivo.
- **A API HTTP é manual**: roteamento, parsing e respostas são código próprio, com menos proteções prontas que um framework.
- Sem `npm install`, atualizações de segurança do runtime ficam a cargo da imagem base.

### Trade-off explícito

> Aceitamos **não ter transações de banco nem escala entre processos** em troca de **um clone limpo subir com um único comando, sem instalação de dependências e sem serviço externo**.

---

## Referências

- Fonte: `[TEC] Brief`, `[REQ-3] Avaliador`, `[INTRO] Brief`
- Relacionadas: ADR-002 (concorrência), ADR-004 (UI/sessão)
