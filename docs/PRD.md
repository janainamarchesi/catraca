# PRD — Catraca MVP

> **Pergunta que este documento responde:** por quê e o quê?
> As decisões técnicas estão nos [ADRs](adrs/); a rastreabilidade, em [TRACKER.md](TRACKER.md); a base de evidências, em [design/EVIDENCE.md](design/EVIDENCE.md).

| Campo | Valor |
|---|---|
| Versão | 1.0 |
| Data | 2026-12-17 (brief do desafio, sem data própria — `[OBJ] Brief`) |
| Owner | Time do desafio (produto + engenharia) |
| Status | Approved |
| Fonte | `challenge_briefing_agente.docx` → [`design/SOURCE.md`](design/SOURCE.md) |
| Features | F01–F05 |

---

## 1. Resumo e contexto

A Catraca vende ingressos para eventos pequenos: shows em bar, workshops e meetups. O produto tem uma vitrine pública, compra de um ingresso por vez pelo participante, uma área de organizador com página de gestão por evento e uma API de parceiros com contrato fixo. O pagamento passa por um gateway externo simulado, com resposta assíncrona.

A primeira tentativa do MVP foi construída feature a feature e falhou quando as features se encontraram: evento cancelado continuava liberando entrada, o painel somava estorno como receita e um evento de 100 lugares vendeu 112 ingressos (`[INTRO] Brief`). Este PRD parte do brief, não daquele código, e trata a integração entre features como requisito de primeira classe: dependências explícitas, critérios cross-feature e uma wave paralela integrada por PRs.

O MVP é local, sobe com um comando a partir de um clone limpo e não depende de chave real de pagamento (`[REQ-3] Avaliador`).

---

## 2. Problema e motivação

### 2.1 Features corretas isoladamente, incorretas em conjunto

O produto é um sistema de estados compartilhados: vaga, status do ingresso, evento e painel. Quando cada feature lê e escreve o próprio recorte sem um contrato comum, os totais divergem e regras de negócio vazam entre fluxos.

**Impacto:** um evento de 100 lugares vendeu 112 ingressos; ingresso estornado foi contado como receita; evento cancelado continuou aceitando entrada (`[INTRO] Brief`). A falha não aparece no teste de cada feature — aparece no fluxo do avaliador.

### 2.2 Concorrência não é opcional

A compra nasce pendente e já ocupa vaga, sem esperar o gateway (`[R06] Fundadora`). Se a checagem de vaga e a criação do ingresso não forem atômicas, duas compras simultâneas leem a mesma vaga livre.

**Impacto:** o critério exige 30 compras simultâneas em lotação 5 → exatamente 5 respostas `202` e 25 `409`, em duas rodadas (`[CRITERIOS] Brief`, `[FLUXO] Brief` passo 15).

### 2.3 A resposta do gateway chega depois

O gateway simulado pode levar 30–40 s (`[GATEWAY] Brief`). Nesse intervalo o evento pode ser cancelado, e os ingressos precisam mudar de status; uma resposta tardia não pode ressuscitá-los (`[R11] Fundadora`).

**Impacto:** um ingresso estornado que volta a confirmado contamina receita, check-in e painel.

### 2.4 Avaliação e estado não são anexos

O desafio exige que cada feature seja avaliada por um agente separado do implementador e que o estado do projeto bata com a realidade na entrega (`[REQ-5] Avaliador`, `[REQ-6] Avaliador`).

**Impacto:** sem relatório e estado, "pronto" é uma promessa; o avaliador não consegue auditar o commit entregue.

---

## 3. Público e cenários

**Públicos:**

- **Visitante** — sem login, vê a vitrine de eventos (`[BRIEF] Brief`).
- **Participante** — cria conta com nome, e-mail e senha, entra, sai, compra ingressos e vê os próprios ingressos.
- **Organizador** — não se cadastra pelo produto; as contas vêm da seed. Cria e opera os próprios eventos.
- **Parceiro** — sistema externo que vende pela API, autenticado por `X-Api-Key`.
- **Avaliador** — pessoa/agente que executa o fluxo público de 18 passos e os gates.

**Cenários-chave:**

1. **Compra na vitrine:** participante compra com cartão `4000000000000001`, vê o ingresso pendente e, ao recarregar em até 5 s, confirmado com código.
2. **Compra de parceiro:** parceiro lista eventos, compra um ingresso e consulta o status; a compra conta na lotação e no painel como qualquer outra.
3. **Pico de vendas:** 30 compras simultâneas em lotação 5 resultam em 5 vendas e 25 recusas, sem exceder a lotação.
4. **Cancelamento:** organizador cancela um evento publicado; confirmados viram estornados, pendentes viram cancelados e a resposta tardia do gateway não muda nada.
5. **Check-in:** organizador digita códigos e recebe a mensagem exata da primeira condição verdadeira de R10.
6. **Isolamento:** organizador B abre a URL de gestão do evento de A e não vê nenhum dado.

---

## 4. Objetivo e métricas de sucesso

**Objetivo:** entregar o MVP Catraca funcionando conforme R01–R13, com PRD, specs, planos, contratos, relatórios independentes, estado e harness, em um repositório público.

| Objetivo | Métrica | Meta |
|---|---|---|
| Vender sem exceder a lotação | Respostas a 30 compras simultâneas em evento de lotação 5, em duas rodadas | **5 × 202 + 25 × 409 por rodada; 0 excedentes** (`[FLUXO] Brief` passo 15) |
| Responder a compra sem esperar o gateway | Tempo entre `POST` de compra e resposta `202` | **imediato; status confirmado em até 5 s** para o cartão 0001 (`[CRITERIOS] Brief`) |
| Cancelar em cascata | Tempo entre cancelamento e status finais | **≤ 10 s**, e estável após 45 s da compra pendente (`[R11] Fundadora`) |
| Fechar o fluxo ponta a ponta | Passos 1–18 do Fluxo do avaliador na main, de clone limpo | **18/18 aprovados** (a falha de qualquer passo reprova a entrega) |
| Não vazar dados entre organizadores | Acessos cruzados na lista e por URL direta | **0 dados exibidos** (`[R13] Fundadora`) |

**Guardrail metrics — o que não pode piorar:**

| Métrica | Definição / limite |
|---|---|
| Receita indevida | Soma da receita de ingressos não confirmados (recusados, cancelados, estornados) = **R$ 0,00** |
| Ocupação acima da lotação | `pendentes + confirmados ≤ lotação` em **toda** leitura |
| Regressão de feature anterior | O Fluxo do avaliador na main, após o último merge, **passa inteiro** |
| Gate quebrado | `npm run gates` na main = **exit 0** |

> Todos os números vêm do brief; nenhum alvo foi inventado (`[CRITERIOS] Brief`, `[FLUXO] Brief`, `[R11] Fundadora`).

---

## 5. Escopo

### 5.1 Incluído

- Vitrine pública, contas de participante, compra de um ingresso, "Meus ingressos".
- Área de organizador com página de gestão por evento: criar, editar, publicar, cancelar, check-in e painel.
- API de parceiros com três rotas e contrato fixo.
- Gateway simulado por final de cartão, com resposta assíncrona.
- Seed com dois organizadores e um participante; harness de subir, derrubar e gates; AGENTS.md.
- PRD, spec/plano/contrato por feature, relatórios de avaliação independentes, estado do projeto.
- Uma wave com duas ou mais features em branches simultâneas, integrada por PRs.

### 5.2 Fora de escopo

**Três categorias distintas; nenhum item abaixo pode reaparecer como requisito.**

1. **Deploy e qualquer ambiente além do local** — **descartado**. `[ESCOPO] Brief`
2. **Gateway de pagamento real, e-mail e notificações** — **descartado**. `[ESCOPO] Brief`
3. **App mobile e qualidade visual; nenhum critério avalia design** — **descartado**. `[ESCOPO] Brief`
4. **Cadastro de organizador pelo produto** — **descartado**; organizadores vêm da seed. `[ESCOPO] Brief`
5. **Mais de um ingresso por compra, mapa de assentos, cancelamento ou transferência pelo participante** — **descartado**. `[ESCOPO] Brief`
6. **Atualização em tempo real; recarregar a página basta** — **descartado**. `[ESCOPO] Brief`
7. **Fuso horário; o fluxo usa datas com pelo menos um dia de folga** — **descartado**. `[ESCOPO] Brief`

**Adiados:** nenhum item foi adiado neste MVP.
**Em aberto:** nenhum item de escopo ficou em aberto; as decisões de stack e implementação foram fechadas nos ADRs (Apêndice A do tracker).

---

## 6. Requisitos funcionais

### RF-01 — Cadastro e gestão de evento
- **Fluxo principal:** organizador informa nome, data/hora de início futura, local, lotação inteira ≥ 1 e preço > 0; evento nasce rascunho.
- **Exceções:** data no passado, lotação < 1, preço ≤ 0 ou campo vazio são rejeitados na criação e na edição.
- **Erros esperados:** mensagem de validação na página de gestão; nenhum evento é criado/alterado.
- **Regras:** R01, R02 · **Prioridade:** alta

### RF-02 — Publicação e visibilidade
- **Fluxo principal:** organizador publica um rascunho; o evento passa a aparecer na vitrine, na listagem da API e a aceitar compras.
- **Exceções:** rascunho, cancelado ou inexistente não aparece e não aceita compra.
- **Regras:** R02 · **Prioridade:** alta

### RF-03 — Edição com invariantes
- **Fluxo principal:** organizador edita nome, data futura, local, lotação e preço.
- **Exceções:** lotação menor que vagas ocupadas é rejeitada; aumentar é aceito; mudança de preço não altera ingressos já comprados.
- **Regras:** R01, R03, R05 · **Prioridade:** alta

### RF-04 — Página de gestão por evento
- **Fluxo principal:** cada evento tem URL própria com edição, publicação, cancelamento, check-in e painel; só o organizador dono acessa.
- **Exceções:** outro organizador, participante ou visitante recebe negação/inexistência.
- **Regras:** R04, R13 · **Prioridade:** alta

### RF-05 — Vagas e disponibilidade
- **Fluxo principal:** vagas ocupadas = pendentes + confirmados; disponíveis = lotação − ocupadas.
- **Exceções:** evento cancelado tem 0 disponíveis; nunca há disponível negativo.
- **Regras:** R05 · **Prioridade:** alta

### RF-06 — Compra de um ingresso
- **Fluxo principal:** participante na vitrine ou parceiro na API compra um ingresso; a compra nasce pendente, ocupa vaga e é respondida sem esperar o gateway.
- **Exceções:** cartão sem 16 dígitos é rejeitado antes de criar o ingresso; sem vaga, a compra é recusada.
- **Regras:** R05, R06, R07 · **Prioridade:** alta

### RF-07 — Esgotado e concorrência
- **Fluxo principal:** sem vaga, a vitrine exibe "Ingressos esgotados" e a API responde 409 `sold_out`.
- **Exceções:** compras simultâneas nunca fazem as ocupadas passarem da lotação.
- **Regras:** R07 · **Prioridade:** alta

### RF-08 — Resposta do gateway
- **Fluxo principal:** aprovação → confirmado; recusa → recusado e vaga liberada.
- **Exceções:** resposta tardia após cancelamento não altera o status.
- **Regras:** R08, R11 · **Prioridade:** alta

### RF-09 — Código e "Meus ingressos"
- **Fluxo principal:** cada ingresso recebe código único; o participante vê evento, status e código dos próprios ingressos.
- **Exceções:** ingresso de outro participante não aparece.
- **Regras:** R09 · **Prioridade:** alta

### RF-10 — Check-in
- **Fluxo principal:** organizador informa código na página de gestão e recebe a mensagem da primeira condição verdadeira, na ordem de R10.
- **Exceções:** código inexistente/de outro evento, evento cancelado, ingresso não confirmado, já utilizado.
- **Regras:** R10 · **Prioridade:** alta

### RF-11 — Cancelamento em cascata
- **Fluxo principal:** organizador cancela evento publicado; evento sai da vitrine/API, não vende nem edita; confirmados → estornados e pendentes → cancelados em ≤ 10 s.
- **Exceções:** cancelamento é irreversível; resposta tardia do gateway não muda status.
- **Regras:** R11 · **Prioridade:** alta

### RF-12 — Painel do evento
- **Fluxo principal:** painel mostra Confirmados (inclui check-in), Pendentes, Check-ins, Vagas disponíveis, Receita pelo preço vigente na compra e Estornados.
- **Exceções:** após cancelamento, confirmados/pendentes/check-ins/vagas/receita zeram e estornados refletem a cascata.
- **Regras:** R12 · **Prioridade:** alta

### RF-13 — Isolamento do organizador
- **Fluxo principal:** cada organizador vê e opera apenas os próprios eventos, inclusive por URL direta; participante/visitante não acessam a área.
- **Regras:** R13 · **Prioridade:** alta

### RF-14 — API de parceiros (contrato fixo)
- **Fluxo principal:** `GET /api/partner/events`, `POST /api/partner/events/{eventId}/purchases`, `GET /api/partner/tickets/{ticketId}`; toda rota exige `X-Api-Key`.
- **Exceções:** sem chave/chave inválida → 401 `unauthorized`; corpo inválido → 422 `invalid_request`; evento indisponível → 404 `event_not_available`; sem vaga → 409 `sold_out`; ingresso inexistente → 404 `ticket_not_found`.
- **Regras:** R02, R05–R09, R11 · **Prioridade:** alta

### RF-15 — Harness e seed
- **Fluxo principal:** um comando sobe do clone limpo com seed; um comando derruba tudo; um comando roda os gates; seed idempotente com dois organizadores e um participante; modo padrão sem chave real.
- **Exceções:** subir de novo após derrubar funciona; credenciais continuam válidas.
- **Regras:** `[REQ-3] Avaliador`, `[ENTREGA] Brief` · **Prioridade:** alta

### RF-16 — Avaliação independente e estado
- **Fluxo principal:** cada feature tem relatório de avaliação produzido por agente separado, com data, commit, ferramenta/modelo, veredito por item e evidência; relatório não é alterado após o commit; `state.json` aponta o relatório mais recente.
- **Exceções:** item reprovado volta para correção e nova avaliação, até o relatório mais recente aprovar tudo.
- **Regras:** `[REQ-5] Avaliador`, `[REQ-6] Avaliador` · **Prioridade:** alta

---

## 7. Requisitos não funcionais

**Desempenho**
- Compra responde sem esperar o gateway (`[R06] Fundadora`); a resposta HTTP não deve depender do atraso de 2–40 s.
- 30 compras simultâneas devem ser processadas sem perder vaga nem travar o servidor (`[CRITERIOS] Brief`).

**Segurança**
- Senhas armazenadas com hash scrypt e salt; nunca em texto puro.
- Sessão em cookie `HttpOnly`, assinado; segredo por ambiente.
- `X-Api-Key` comparada em tempo constante; ausência/chave inválida → 401.
- Todo valor dinâmico em HTML é escapado; nenhuma credencial real no repositório.
- Isolamento de organizador verificado no servidor, não na UI (`[R13] Fundadora`).

**Confiabilidade**
- Seed idempotente: rodar de novo não duplica contas e não falha.
- Escrita de estado atômica (arquivo temporário + rename) para não corromper o JSON.
- Subir após derrubar funciona sem passo manual (`[REQ-3] Avaliador`).

**Observabilidade**
- Logs de linha única (JSON) para compra criada, resposta do gateway, cancelamento e check-in, com `ticketId`/`eventId` e resultado.
- `GET /health` responde 200 quando o processo está pronto; usado pelo harness.

**Compatibilidade**
- Node.js 18+ (LTS do avaliador) e Docker; nenhum runtime além de Node (`[TEC] Brief`).
- Windows: scripts Bash são para o avaliador Linux/macOS; no Windows, usar Docker/WSL.

**Limitações conhecidas e aceitas**
- Processo único: R07 não vale entre processos (ADR-001/002).
- Timers do gateway não sobrevivem a restart (ADR-003).
- Sem atualização em tempo real; recarregar a página basta (`[ESCOPO] Brief`).

---

## 8. Decisões e trade-offs

| Decisão | Trade-off aceito | ADR |
|---|---|---|
| Node.js sem dependências, processo único, JSON | Sem transações de banco nem escala entre processos | [ADR-001](adrs/ADR-001-node-sem-dependencias.md) |
| Seção crítica síncrona para reservar vaga | Garantia restrita a um processo e frágil a `await` acidental | [ADR-002](adrs/ADR-002-secao-critica-sincrona.md) |
| Gateway assíncrono por timer com guarda de status | Timers perdidos em restart; sem retry | [ADR-003](adrs/ADR-003-gateway-assincrono-com-guarda.md) |
| HTML no servidor e cookie assinado | UI sem interatividade; sessão não revogável individualmente | [ADR-004](adrs/ADR-004-html-servidor-cookie-assinado.md) |
| API de parceiros como adaptador fino | Acoplamento entre canais; chave compartilhada | [ADR-005](adrs/ADR-005-api-parceiros-adaptador-fino.md) |

---

## 9. Dependências

- **Técnicas:** Node.js LTS, Docker, Git/GitHub. A máquina do avaliador não tem outro runtime (`[TEC] Brief`).
- **De produto:** gateway simulado responde pela lista de finais de cartão (`[GATEWAY] Brief`); seed fornece dois organizadores, um participante e a chave de parceiro (`[REQ-3] Avaliador`).
- **De processo:** PRs da wave paralela permanecem visíveis; relatórios de avaliação não são reescritos (`[REQ-4] Avaliador`, `[REQ-5] Avaliador`).
- **Organizacionais:** nenhuma conta externa de pagamento ou e-mail é necessária (`[ESCOPO] Brief`).

---

## 10. Riscos e mitigação

### Risco 1 — Oversell sob concorrência

- **Probabilidade:** média se houver `await` entre checagem e reserva.
- **Impacto:** alto — viola R07 e o critério de 30 compras; reprova a entrega.
- **Mitigação:** seção crítica síncrona (ADR-002) e teste de rajada em duas rodadas, em eventos novos.
- **Contingência:** serializar compras em fila única e repetir a rajada; se ainda falhar, reabrir a decisão de persistência.

### Risco 2 — Resposta tardia do gateway sobrescrever cancelamento

- **Probabilidade:** alta sem guarda, pois 0003/0004 levam 30–40 s.
- **Impacto:** alto — receita, painel e check-in ficam inconsistentes (R11).
- **Mitigação:** guarda `status === pending` no callback (ADR-003) e teste que espera 45 s após o cancelamento.
- **Contingência:** tornar o status terminal no domínio e rejeitar qualquer transição fora da máquina de estados.

### Risco 3 — Conflito de merge na wave paralela

- **Probabilidade:** média — F03 e F04 tocam pontos de composição do servidor.
- **Impacto:** médio — atrasa a integração e pode esconder regressão.
- **Mitigação:** mapa de arquivos separado por feature; F03 adiciona o adaptador da API, F04 adiciona check-in/painel; conflitos resolvidos com o fluxo completo rodado depois.
- **Contingência:** resolver manualmente e rodar o Fluxo do avaliador na main antes de fechar a entrega.

### Risco 4 — Avaliação verde sobre commit antigo

- **Probabilidade:** média — features posteriores podem mudar comportamento de anteriores.
- **Impacto:** alto — relatório não representa a entrega.
- **Mitigação:** avaliar no commit da feature e rodar o Fluxo do avaliador inteiro na main ao final; relatório novo para qualquer correção.
- **Contingência:** reavaliar a feature afetada e atualizar o `state.json` para o relatório mais recente.

### Risco 5 — Ambiente do avaliador sem Docker funcional

- **Probabilidade:** baixa/média — Docker é pré-requisito declarado.
- **Impacto:** alto — o produto não sobe pelo comando documentado.
- **Mitigação:** imagem sem dependências, healthcheck e `scripts/up.sh` com espera; `npm start` documentado como alternativa de desenvolvimento.
- **Contingência:** subir direto com Node (mesmo código) e registrar a divergência no README.

---

## 11. Critérios de aceite

Todos os critérios do brief são obrigatórios e verificados pelo Fluxo do avaliador (`[CRITERIOS] Brief`). A rastreabilidade por feature está na §14.

### Ambiente e harness

- [ ] Em clone limpo, o comando de subida do README deixa o produto acessível, com a seed carregada, sem outro passo.
- [ ] Depois de derrubar, subir de novo funciona sem erro, inclusive na seed.
- [ ] O comando de derrubar encerra tudo que a subida iniciou: nenhuma porta do produto responde e nenhum container do projeto continua rodando.
- [ ] O comando de gates passa na main e roda testes automatizados.
- [ ] O produto sobe e vende no modo simulado sem chave de pagamento.
- [ ] O AGENTS.md da raiz tem os comandos de subir, derrubar e gates e o mapa dos artefatos; o arquivo específico da ferramenta aponta para ele.

### Produto

- [ ] Rascunho fica fora da vitrine e da listagem da API; publicado aparece (R02).
- [ ] Data de início no passado é rejeitada (R01).
- [ ] Reduzir a lotação abaixo das vagas ocupadas é rejeitado, e aumentar é aceito (R03).
- [ ] A compra pela vitrine nasce pendente, fica confirmada em até 5 s com o cartão 0001 e aparece em "Meus ingressos" com evento, status e código (R06, R08, R09).
- [ ] Compra pendente ocupa vaga até a resposta do gateway, e a recusa libera a vaga (R05, R06, R08).
- [ ] Sem vaga, a vitrine exibe "Ingressos esgotados" e a API responde 409 `sold_out` (R07).
- [ ] Em duas rodadas, cada uma em evento novo com lotação 5, 30 compras simultâneas pela API resultam em exatamente 5 respostas 202 e 25 respostas 409 (R07).
- [ ] A receita usa o preço vigente em cada compra (R03, R12).
- [ ] O check-in exibe a mensagem exata de cada situação da lista de R10.
- [ ] O evento cancelado sai da vitrine e da API, recusa compras pela API (404 `event_not_available`) e não pode ser editado (R11).
- [ ] Após o cancelamento, confirmados ficam estornados e pendentes ficam cancelados em até 10 s, e continuam assim depois que o gateway responde (R11).
- [ ] Cada número do painel conferido no Fluxo do avaliador bate com o estado dos ingressos (R12).
- [ ] Na área de organizador, um organizador não vê dados de evento de outro, nem pela lista nem pelo endereço direto; participante e visitante não acessam essa área (R13).

### API de parceiros

- [ ] As três rotas seguem o contrato fixo: campos, status HTTP e códigos de erro.
- [ ] Sem chave ou com chave inválida, as três rotas respondem 401 `unauthorized`.
- [ ] Compras pela API contam na lotação, no painel, no check-in e no cancelamento como as da vitrine.

### Especificação, avaliação e paralelismo

- [ ] O PRD tem ≥5 features com ID, provê/consome, grafo, waves (uma com ≥2 features) e fora de escopo.
- [ ] Cada dependência do grafo tem ≥1 critério cross-feature no PRD.
- [ ] Cada regra R01–R13 é citada em ≥1 critério do PRD.
- [ ] Cada feature tem spec, plano e contrato; cada critério da feature mapeia para ≥1 item verificável.
- [ ] Cada critério cross-feature aparece no mapeamento de ≥1 contrato.
- [ ] Cada feature tem ≥1 relatório de avaliação com data, commit, ferramenta/modelo e veredito por item com evidência.
- [ ] O relatório mais recente de cada feature aprova todos os itens do contrato.
- [ ] Nenhum relatório foi alterado depois do commit que o criou.
- [ ] O `state.json` lista todas as features como concluídas, com o caminho do relatório mais recente, e todos os caminhos existem.
- [ ] Uma wave com ≥2 features foi implementada em branches separadas ao mesmo tempo; os PRs estão mergeados e listados no README; o primeiro commit de cada PR é anterior ao último commit dos outros.
- [ ] O README tem todas as seções de Entregável.

---

## 12. Estratégia de testes e validação

**Automatizado**
- `node:test` para domínio, HTTP, contrato da API, check-in, painel, cancelamento e concorrência.
- Teste de rajada com 30 requisições concorrentes, repetido em dois eventos novos.
- Teste de atraso do gateway com `GATEWAY_TIME_SCALE` pequeno; um teste com o atraso padrão para o cartão 0001.
- Teste de contrato das três rotas com `fetch`, incluindo a ordem dos erros.
- Teste de isolamento por organizador, lista e URL direta.

**Manual / avaliador**
- Fluxo do avaliador (18 passos) na main, a partir de clone limpo, com Docker.
- Conferência do painel após cada transição.
- Conferência dos relatórios, do `state.json` e dos PRs.

**Critério de saída**
- `npm run gates` exit 0 na main.
- Fluxo do avaliador 18/18.
- Relatório mais recente de cada feature aprovando todos os itens do contrato.
- `state.json` consistente com os caminhos reais.

---

## 13. Features e ordem de execução

| # | Feature | Provê | Consome | Prioridade | Dependências | Wave |
|---|---|---|---|---|---|---|
| F01 | Núcleo de eventos, contas e isolamento | CRUD de evento, rascunho/publicação, validações R01–R04, contas de participante, sessão, área e isolamento R13 | — | 1 | None | 1 |
| F02 | Compra assíncrona, lotação e "Meus ingressos" | Motor de compra, reserva de vaga R05–R07, gateway R08, código e ingressos R09, vitrine | Eventos publicados e sessão de F01 | 1 | F01 | 2 |
| F03 | API de parceiros | Três rotas do contrato, autenticação por chave, compra e consulta por API | Eventos de F01; motor de compra de F02 | 1 | F01, F02 | 3 |
| F04 | Check-in e painel | Mensagens de check-in R10, painel R12 | Página de gestão de F01; ingressos de F02 | 1 | F01, F02 | 3 |
| F05 | Cancelamento em cascata | Cancelamento R11, cascata de status, guarda contra resposta tardia, painel pós-cancelamento | Eventos de F01; ingressos/gateway de F02; painel de F04 | 1 | F02, F04 | 4 |

**Prioridade:** `1` essencial (o produto não funciona sem) · `2` importante · `3` desejável.
**Dependência real:** B não funciona sem A implementado — não é preferência de ordem.

### Grafo de dependências

```mermaid
graph TD
  F01[F01 Núcleo de eventos, contas e isolamento] --> F02[F02 Compra assíncrona, lotação e Meus ingressos]
  F01 --> F03[F03 API de parceiros]
  F01 --> F04[F04 Check-in e painel]
  F02 --> F03
  F02 --> F04
  F02 --> F05[F05 Cancelamento em cascata]
  F04 --> F05
```

### Waves

```
Wave 1:  F01
Wave 2:  F02
Wave 3:  F03, F04        ← podem rodar em paralelo (branches separadas + PRs)
Wave 4:  F05
```

**Cálculo:** `wave(f) = max(wave(dep)) + 1`; wave 1 = sem dependência.
**Regra:** uma wave só começa quando a anterior termina; dentro da wave, prioridade e ID ordenam, e features da mesma wave podem ser feitas em paralelo. A wave 3 é a wave paralela exigida (`[REQ-4] Avaliador`).

---

## 14. Critérios de aceite por feature

Cada critério abaixo vira, depois, uma entrada de verificação na spec da feature. Critério sem verificação é promessa sem prova.

### F01 — Núcleo de eventos, contas e isolamento

- [ ] **CA-F01-01** — criar evento com nome, data futura, local, lotação ≥ 1 e preço > 0 resulta em rascunho; data no passado, lotação < 1 ou preço ≤ 0 é rejeitado. (R01, R02)
- [ ] **CA-F01-02** — rascunho não aparece na vitrine nem na listagem da API; após publicar, aparece e aceita compra. (R02)
- [ ] **CA-F01-03** — reduzir a lotação abaixo das vagas ocupadas é rejeitado; aumentar é aceito; mudar o preço não altera ingressos existentes. (R03)
- [ ] **CA-F01-04** — organizador B não vê o evento de A na lista e, ao abrir a URL direta, não vê nenhum dado do evento; participante e visitante não acessam a área de organizador. (R04, R13)
- [ ] **CA-F01-05** — cada evento tem URL de gestão própria e estável. (R04)

### F02 — Compra assíncrona, lotação e "Meus ingressos"

- [ ] **CA-F02-01** — compra na vitrine com cartão 0001 nasce pendente, fica confirmada em ≤ 5 s e aparece em "Meus ingressos" com evento, status e código. (R06, R08, R09)
- [ ] **CA-F02-02** — compra pendente ocupa vaga até a resposta do gateway; recusa libera a vaga. (R05, R06, R08)
- [ ] **CA-F02-03** — sem vaga, a vitrine exibe "Ingressos esgotados" e a API responde 409 `sold_out`. (R07)
- [ ] **CA-F02-04** — em duas rodadas, 30 compras simultâneas em evento novo de lotação 5 resultam em exatamente 5 respostas 202 e 25 respostas 409, sem exceder a lotação. (R07)
- [ ] **CA-F02-05** — cada ingresso tem código único; a receita usa o preço vigente no momento da compra. (R03, R09, R12)
- [ ] **CA-F02-06** — cartão sem 16 dígitos é rejeitado antes de criar ingresso. (R06, `[GATEWAY] Brief`)

### F03 — API de parceiros

- [ ] **CA-F03-01** — `GET /api/partner/events` retorna apenas eventos publicados e não cancelados, com `id`, `name`, `startsAt`, `priceCents` e `availableSeats` conforme R05. (R02, R05)
- [ ] **CA-F03-02** — `POST /api/partner/events/{eventId}/purchases` retorna 202 com `ticketId`, `code` e `status: pending`; a ordem dos erros é 401 → 422 → 404 → 409. (R06, R07)
- [ ] **CA-F03-03** — `GET /api/partner/tickets/{ticketId}` retorna status e `checkedIn`; id inexistente responde 404 `ticket_not_found`. (R09)
- [ ] **CA-F03-04** — compras pela API contam na lotação, no painel, no check-in e no cancelamento como as da vitrine. (R05–R09, R11)
- [ ] **CA-F03-05** — sem `X-Api-Key` ou com chave inválida, as três rotas respondem 401 `unauthorized`. (`[API] Brief`)

### F04 — Check-in e painel

- [ ] **CA-F04-01** — o check-in exibe a mensagem exata da primeira condição verdadeira de R10: inválido para o evento, evento cancelado, não confirmado, já utilizado, entrada liberada. (R10)
- [ ] **CA-F04-02** — o painel mostra Confirmados (incluindo check-in), Pendentes, Check-ins, Vagas disponíveis, Receita pelo preço da compra e Estornados, batendo com o estado dos ingressos. (R12)
- [ ] **CA-F04-03** — o check-in e o painel só estão disponíveis ao organizador dono do evento. (R04, R13)
- [ ] **CA-F04-04** — um check-in bem-sucedido incrementa Check-ins e mantém Confirmados incluindo o ingresso. (R10, R12)

### F05 — Cancelamento em cascata

- [ ] **CA-F05-01** — cancelar um evento publicado o remove da vitrine e da API, recusa novas compras com 404 `event_not_available` e bloqueia edição/republicação. (R11, R02)
- [ ] **CA-F05-02** — em ≤ 10 s, confirmados viram estornados e pendentes viram cancelados; após 45 s da compra pendente, uma resposta tardia do gateway não muda nenhum status. (R11)
- [ ] **CA-F05-03** — após o cancelamento, o painel mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 0,00 e Estornados igual ao número de confirmados anterior. (R11, R12)
- [ ] **CA-F05-04** — no evento cancelado, o check-in responde "Evento cancelado" (ou a mensagem aparece no lugar do campo). (R10, R11)

### Critérios cross-feature (uma dependência → pelo menos um critério)

- [ ] **CA-XF-01 (F01→F02)** — um evento publicado por F01 aceita compra em F02 e aparece em "Meus ingressos"; um rascunho de F01 não aceita compra. (R02, R05, R06, R09)
- [ ] **CA-XF-02 (F01→F03)** — um evento publicado por F01 aparece em `GET /api/partner/events` com `availableSeats`; rascunho e cancelado não aparecem. (R02, R05)
- [ ] **CA-XF-03 (F01→F04)** — o organizador dono do evento criado em F01 usa check-in e painel; outro organizador recebe negação/inexistência. (R04, R10, R12, R13)
- [ ] **CA-XF-04 (F02→F03)** — uma compra pela API usa o motor de F02: ocupa vaga, respeita `sold_out` e aparece no painel, no check-in e no cancelamento. (R05–R09, R11)
- [ ] **CA-XF-05 (F02→F04)** — um ingresso confirmado em F02 pode ser usado no check-in de F04 e conta em Confirmados e Check-ins. (R09, R10, R12)
- [ ] **CA-XF-06 (F02→F05)** — o cancelamento de F05 converte ingressos de F02 (pendente→cancelado, confirmado→estornado) e ignora resposta tardia do gateway. (R08, R11)
- [ ] **CA-XF-07 (F04→F05)** — o painel de F04, após o cancelamento de F05, mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita 0 e Estornados N. (R11, R12)

---

## 15. Rastreabilidade das regras R01–R13

| Regra | Onde é citada |
|---|---|
| R01 | CA-F01-01, CA-F01-03 |
| R02 | CA-F01-02, CA-F03-01, CA-F05-01, CA-XF-01, CA-XF-02 |
| R03 | CA-F01-03, CA-F02-05, CA-F04-02 |
| R04 | CA-F01-04, CA-F01-05, CA-F04-03, CA-XF-03 |
| R05 | CA-F02-02, CA-F02-03, CA-F03-01, CA-XF-01, CA-XF-02, CA-XF-04 |
| R06 | CA-F02-01, CA-F02-02, CA-F02-06, CA-F03-02, CA-XF-01 |
| R07 | CA-F02-03, CA-F02-04, CA-F03-02 |
| R08 | CA-F02-01, CA-F02-02, CA-XF-06 |
| R09 | CA-F02-01, CA-F02-05, CA-F03-03, CA-XF-01, CA-XF-04, CA-XF-05 |
| R10 | CA-F04-01, CA-F04-04, CA-F05-04, CA-XF-03, CA-XF-05 |
| R11 | CA-F03-04, CA-F05-01, CA-F05-02, CA-F05-03, CA-F05-04, CA-XF-06, CA-XF-07 |
| R12 | CA-F02-05, CA-F04-02, CA-F04-04, CA-F05-03, CA-XF-03, CA-XF-05, CA-XF-07 |
| R13 | CA-F01-04, CA-F04-03, CA-XF-03 |

---

## 16. Glossário

| Termo | Definição |
|---|---|
| Ingresso pendente | Compra criada, aguardando o gateway; ocupa vaga. |
| Ingresso confirmado | Gateway aprovou; ocupa vaga e pode ser usado no check-in. |
| Estornado | Estava confirmado quando o evento foi cancelado. |
| Cancelado (ingresso) | Estava pendente quando o evento foi cancelado. |
| Ocupadas | Pendentes + confirmados. |
| Wave | Conjunto de features cujas dependências já foram entregues; features da mesma wave podem rodar em paralelo. |
| Contrato | Acordo verificável entre implementador e avaliador; mapeia critérios a itens observáveis. |
