# ADR-004 — HTML renderizado no servidor e sessão em cookie assinado

## Status

`Accepted`

**Data:** 2026-12-17 · **Fonte:** `[R04] Fundadora`, `[R09] Fundadora`, `[R13] Fundadora`, `[ESCOPO] Brief`

---

## Contexto

O produto precisa de quatro fluxos de interface: vitrine, cadastro/login do participante, compra e "Meus ingressos"; e uma área de organizador com página de gestão por evento, edição, publicação, cancelamento, check-in e painel (`[R04] Fundadora`, `[R09] Fundadora`).

Nenhum critério avalia design ou comportamento de cliente (`[ESCOPO] Brief`: "app mobile e qualidade visual: nenhum critério avalia design"). A atualização em tempo real está fora de escopo; recarregar a página basta. O avaliador interage pela interface e por `curl`, então as telas precisam ser previsíveis e os formulários convencionais.

A sessão precisa distinguir participante e organizador e impedir que um organizador acesse evento de outro, inclusive por URL direta (`[R13] Fundadora`).

---

## Decisão

Renderizamos **HTML no servidor**, com formulários `POST` e redirects `303`, sem framework de frontend e sem JavaScript obrigatório. A sessão é um cookie `HttpOnly` assinado com HMAC-SHA256 contendo `userId` e `role`; o servidor valida a assinatura e recarrega o usuário a cada requisição.

As páginas são funções puras de template em `src/web.js`, com escape de HTML em todo valor dinâmico. A área de organizador usa `requireRole('organizer')` e toda operação resolves o evento por `(eventId, organizerId)`; evento de outro organizador responde como inexistente.

---

## Alternativas consideradas

### SPA React/Vue com API JSON

**O que era:** um cliente separado consumindo uma API, com estado de sessão via token.

**Por que foi descartado:** adiciona build, bundler, dependências e um segundo servidor (ou etapa de build) ao clone limpo, sem requisito de interatividade. Nenhum critério avalia design (`[ESCOPO] Brief`).

**Trade-off:** ganharíamos uma UI mais rica e separação cliente/servidor, ao custo de complexidade de build e de mais peças para o avaliador subir.

### Template engine (EJS/Handlebars)

**O que era:** templates em arquivo com engine dedicada.

**Por que foi descartado:** uma dependência npm e uma linguagem a mais para um conjunto pequeno de telas; funções de template com escape explícito são suficientes e auditáveis.

**Trade-off:** ganharíamos separação entre markup e código, ao custo de dependência e de mais um conceito no projeto.

### Sessão em memória com id opaco

**O que era:** guardar sessões em um `Map` no processo e enviar apenas um id no cookie.

**Por que foi descartado:** reiniciar o processo deslogaria todos os usuários; o cookie assinado sobrevive ao restart e não exige store. O segredo é estável por ambiente.

**Trade-off:** ganharíamos revogação imediata de sessão no servidor, ao custo de perder login em todo reinício e de manter um store.

---

## Consequências

### Positivas

- Um único processo serve UI e API; o clone limpo não precisa de build de frontend.
- O cookie assinado sobrevive a reinícios e não exige tabela de sessões.
- Formulários e redirects são diretamente exercitáveis pelo avaliador e por testes HTTP.

### Negativas

- **Sem JavaScript, a confirmação de status exige recarregar a página** — aceito, pois tempo real está fora de escopo.
- O escape manual de HTML é uma responsabilidade do código; um valor não escapado vira XSS. Os testes cobrem os pontos dinâmicos principais, mas a garantia é por disciplina.
- O cookie assinado não é revogável individualmente antes de expirar; trocar o segredo invalida todas as sessões.
- A UI é mínima e não tem estados ricos de validação no cliente.

### Trade-off explícito

> Aceitamos **uma UI sem interatividade e sem revogação individual de sessão** em troca de **um produto que sobe com um comando, sem build de frontend, e cobre os fluxos exigidos**.

---

## Referências

- Fonte: `[R04] Fundadora`, `[R09] Fundadora`, `[R13] Fundadora`, `[ESCOPO] Brief`
- Código: `src/web.js`, `src/auth.js`
- Relacionadas: ADR-001
