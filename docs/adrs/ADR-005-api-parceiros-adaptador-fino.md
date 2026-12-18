# ADR-005 — API de parceiros como adaptador fino do motor de compra

## Status

`Accepted`

**Data:** 2026-12-17 · **Fonte:** `[API] Brief`, `[R05] Fundadora`, `[R06] Fundadora`, `[R07] Fundadora`

---

## Contexto

A API de parceiros tem contrato fixo porque o avaliador conversa com ela pela linha de comando (`[API] Brief`): três rotas, autenticação por `X-Api-Key`, formato de campos, status HTTP e códigos de erro definidos. Compras pela API não ficam vinculadas a contas de participante, mas valem para lotação, painel, check-in e cancelamento exatamente como as da vitrine (`[API] Brief`, `[R05] Fundadora`).

A primeira tentativa do produto falhou justamente quando as features se encontraram: cada parte funcionava sozinha e os totais divergiam (`[INTRO] Brief`). Duplicar a lógica de compra em dois canais recriaria essa falha.

---

## Decisão

A API de parceiros é um **adaptador fino** sobre o mesmo motor de compra da vitrine. `src/partner-api.js` cuida apenas de:

1. autenticar `X-Api-Key`;
2. validar o corpo (e-mail e cartão de 16 dígitos) na ordem do contrato;
3. resolver o evento e traduzir indisponibilidade/sem vaga para os erros fixos;
4. chamar `createPurchase` com `channel = 'partner'` e `userId = null`;
5. serializar a resposta no formato fixo.

Nenhuma regra de vaga, status ou preço é reimplementada no adaptador. A consulta de ingresso lê o mesmo store.

---

## Alternativas consideradas

### Serviço separado para parceiros

**O que era:** um segundo processo/container com seu próprio store, sincronizado com o produto.

**Por que foi descartado:** exigiria sincronização de estado e um segundo ponto de falha; o contrato é o mesmo domínio, não um bounded context diferente.

**Trade-off:** ganharíamos isolamento de deploy e escalabilidade independente, ao custo de consistência entre canais — exatamente a falha que o desafio pede para evitar.

### Duplicar a lógica no handler da API

**O que era:** cada rota com sua própria checagem de vaga e criação de ingresso.

**Por que foi descartado:** duas implementações divergem; a contagem de vagas e a receita passariam a ter duas fontes de verdade. A API é um canal de venda, não um domínio separado.

**Trade-off:** ganharíamos liberdade para otimizar a API isoladamente, ao custo de risco de dupla contagem e de correções em dois lugares.

### API como fachada sobre chamadas HTTP à vitrine

**O que era:** a API chama endpoints internos da vitrine.

**Por que foi descartado:** adiciona uma chamada de rede interna, autenticação de serviço e latência, sem ganho; o adaptador pode chamar a função diretamente.

**Trade-off:** ganharíamos reuso via HTTP, ao custo de complexidade de rede e de acoplamento a rotas de UI.

---

## Consequências

### Positivas

- Um único caminho de compra garante que compras da API contam em lotação, painel, check-in e cancelamento.
- A ordem de erros do contrato fica concentrada no adaptador, fácil de testar.
- Mudanças de regra de venda são feitas uma vez.

### Negativas

- **Acoplamento direto**: uma mudança no motor de compra afeta os dois canais ao mesmo tempo; não há versão independente.
- O adaptador é o único lugar que traduz erros de domínio para HTTP; um novo erro precisa ser mapeado explicitamente.
- A API não tem autenticação por usuário, só por chave compartilhada; rotação de chave afeta todos os parceiros.

### Trade-off explícito

> Aceitamos **acoplamento entre os canais e uma chave compartilhada** em troca de **uma única fonte de verdade para vaga, status e receita, provada pelos mesmos testes**.

---

## Referências

- Fonte: `[API] Brief`, `[R05] Fundadora`, `[R06] Fundadora`, `[R07] Fundadora`, `[INTRO] Brief`
- Código: `src/partner-api.js`, `src/domain.js` — `createPurchase`
- Relacionadas: ADR-002, ADR-003
