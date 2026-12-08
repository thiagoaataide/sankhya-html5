# PCFI — refatoração Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user — do not proceed without it.**

---

**Design**: `.specs/features/pcfi-refatoracao/design.md`
**Status**: Done

Phase 1: T1 concluída em `ce4ffdf`. 23 testes passaram.
Phase 2: T2 `249aea6`, T3 `67e063a`. Suíte não foi reexecutada. `STATUSCOR` de `AT` e `AI` reutiliza a faixa `QTDE`. Os commits desses dois arquivos também levaram o diff de `CONTROLE` que já estava na cópia de trabalho.
Phase 3: T4 `0375877`, T5 `3fac794`, T6 `8242301`, T7 `06ec9bb`. 23 testes passaram. O commit T4 também levou o `script.js` que já estava na cópia de trabalho.
Phase 3: T4 `0375877`, T5 `3fac794`, T6 `8242301`, T7 `06ec9bb`. 23 testes passaram. O commit T4 também levou o `script.js` que já estava na cópia de trabalho.

Há 4 fases. Antes de executar, o orquestrador oferece um worker por fase, em
sequência. Nenhum worker começa sem o aceite de Thiago.

Pré-requisito de dicionário, antes de T4 e T8: opção `EMBALAGEM = NA` (Não
Aplica); `STATUSPCFI` sem `AC`; `STATUSITEM` só `L` e `P`; tabela
`AD_PCFILOCK` como em `design.md`. Se `STATUSITEM` divergir, parar.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec — confirm before Execute. Guidelines found: `AGENTS.md` (JavaScript do gadget validado com `node --check`; UI Sankhya revisada por `web-design-guidelines`), `.specs/STATE.md` (validação manual no Sankhya Om). Não há `package.json`, runner, `pom.xml` nem workflow de CI. A camada de domínio usa o padrão forte: um teste por critério, com `node --test` (Node v26 neste ambiente).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Domínio / regras da PCFI | unit | Todos os ramos; 1:1 com os critérios de status, item, saldo, escolha da inspeção, rótulo, payload e trava | `link/javascript/pcfi-regras.test.js` | `node --test link/javascript/pcfi-regras.test.js` |
| JavaScript de tela | none | Fluxos da spec no Om: feliz, vazio, erro, saída sem concluir | `link/javascript/script.js` | `node --check link/javascript/script.js` + manual no Om |
| JSP / consulta | none | Colunas, domínio e dataset conferidos na revisão da SQL e no Om | `link/dados.jsp`, `link/pcfi.jsp` | Revisão estática + manual no Om |
| CSS | none | Marca, colunas e lista usáveis no foco e no teclado | `link/css/style.css` | `web-design-guidelines` + manual no Om |
| Pacote de deploy | none | O zip da raiz contém os arquivos alterados | `link/link.zip` | Conferir os membros do zip |

## Parallelism Assessment

> Generated from codebase — confirm before Execute.

| Test Type | Parallel-Safe? | Isolation Model | Evidence |
| --------- | -------------- | --------------- | -------- |
| unit (`node --test`) | Yes | Processo local, sem banco e sem DOM | Arquivo novo `pcfi-regras.test.js`; o repositório não tem suíte compartilhada |
| JavaScript de tela | No | Um `script.js` e uma sessão do gadget | `link/javascript/script.js` |
| Manual no Om | No | Uma base Sankhya e uma sessão | `link/pcfi.jsp`, `link/dados.jsp` |

Nenhuma tarefa de tela leva `[P]`. A suíte unitária é paralela-segura, mas T1 é a única tarefa dessa camada e não tem irmã na mesma fase.

## Gate Check Commands

> Generated from codebase — confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Tarefa com teste unitário ou com `script.js` | `node --test link/javascript/pcfi-regras.test.js`; `node --check link/javascript/script.js`; `node --check link/javascript/pcfi-regras.js` |
| Full | Fim de fase com tela | Quick + roteiro manual no Om descrito na tarefa |
| Build | JSP, CSS ou zip, sem regra nova | Quick nos JS já existentes; conferir o membro do zip quando a tarefa for o pacote |

---

## Execution Plan

### Phase 1: Regras (Sequential)

```text
T1
```

### Phase 2: Consulta e dataset (Sequential)

```text
T1 → T2 → T3
```

### Phase 3: Tela e gravação (Sequential)

```text
T3 → T4 → T5 → T6 → T7
```

T4 também depende de T1.

### Phase 4: Trava e entrega (Sequential)

```text
T7 → T8 → T9 → T10
```

---

## Task Breakdown

### T1: Regras puras da PCFI

**What**: Criar `pcfi-regras.js` com as funções do design e a suíte que fixa o resultado de cada uma.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: códigos confirmados em `spec.md`
**Requirement**: PCFI-ST-01, PCFI-ST-02, PCFI-ST-03, PCFI-ST-05, PCFI-ST-06, PCFI-ST-07, PCFI-ST-09, PCFI-ST-12, PCFI-ST-13

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] `statusAposInspecao` devolve `AT` com um item recebido em divergência e `C` quando todos os recebidos estão em Nenhuma. Mistura também devolve `AT`.
- [ ] `statusItem` devolve `L` para `N` e `P` para `E`, `Q` e `A`.
- [ ] `gravaStatusItem` é falso com quantidade 0 e verdadeiro acima de zero.
- [ ] `pendenteLinha(10, 4)` é 6 e `pendenteLinha(10, 12)` é -2.
- [ ] `entraNoSaldo` é falso só para `CA`. `N`, `AI`, `AT` e `C` entram.
- [ ] `pcfiAtiva` é verdadeiro para qualquer status salvo exceto `CA`.
- [ ] `escolhaInspecao` com uma `AI` pede abertura direta; com duas, devolve as duas; com zero, não abre.
- [ ] `divergenciaExigeObservacao` é verdadeiro para divergência diferente de `N` com observação vazia, e falso para `N` ou observação preenchida.
- [ ] `embalagemInicial` devolve `NA`.
- [ ] `rotuloItem` inclui `| Controle: valor` só quando há controle.
- [ ] `payloadSemCamposDescartados` tira `STATUSQUAL`, `STATUSFISCAL` e `RESULTADOPCFI` e mantém `STATUSPCFI`.
- [ ] `travaVigente` devolve livre sem trava, minha para o mesmo usuário e ocupada para outro usuário. Sem prazo.
- [ ] Gate: `node --test link/javascript/pcfi-regras.test.js` e `node --check link/javascript/pcfi-regras.js`.
- [ ] Test count: 23 testes passam. Nenhum teste é apagado para chegar nesse número.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): fixa as regras de status, saldo e trava`

---

### T2: Consulta no domínio novo

**What**: Ajustar `dados.jsp` para o domínio `AI`/`AT`/`C`/`N`/`CA`, o pendente sem piso e as colunas da grade.
**Where**: `link/dados.jsp`
**Depends on**: T1
**Reuses**: `OUTER APPLY` de `pcfiPedidos`, `pcfiItens`, `pcfiRegistros`, `pcfiItensRegistrados`
**Requirement**: PCFI-ST-01, PCFI-ST-03, PCFI-ST-05, PCFI-ST-11, PCFI-ST-12

**Tools**:

- MCP: NONE
- Skill: `jsp`

**Done when**:

- [ ] Nenhuma query seleciona `STATUSQUAL`, `STATUSFISCAL` ou `RESULTADOPCFI`.
- [ ] Filtro de PCFI cancelada usa `CA` no lugar de `X`.
- [ ] A soma que abate o pedido ignora só `CA`. `N` continua na soma.
- [ ] O pendente da linha é `QTDNEG` menos essa soma, sem `CASE` que corta em zero e sem descontar `QTDENTREGUE`.
- [ ] A grade recebe `QTD_ITENS` (linhas pendentes) e `QTD_TOTAL` (soma de `QTDNEG` dessas linhas).
- [ ] Os flags da OC reconhecem `AI` e `AT`. Códigos `L`, `Q`, `F`, `A` e `X` saem dos `CASE`.
- [ ] Prioridade ativa ignora `C`, `N` e `CA`.
- [ ] `pcfiItensRegistrados` traz `STATUSITEM`.
- [ ] Nova query lê `AD_PCFILOCK` (OC, etapa, PCFI, usuário).
- [ ] Gate: build. Não há runner de SQL. A revisão compara cada conta com os casos de T1.

**Tests**: none
**Gate**: build

**Commit**: `fix(pcfi): consulta lê um status e o pendente do pedido`

---

### T3: Dataset e colunas da página

**What**: Publicar os campos novos no HTML e reservar o lugar da lista de inspeção.
**Where**: `link/pcfi.jsp`
**Depends on**: T2
**Reuses**: spans `data-pedido`, `data-pcfi`, `data-item-pcfi`
**Requirement**: PCFI-ST-03, PCFI-ST-08, PCFI-ST-11

**Tools**:

- MCP: NONE
- Skill: `jsp`

**Done when**:

- [ ] O pedido expõe `data-qtd-itens` e `data-qtd-total`.
- [ ] O cabeçalho da grade tem **Qtd. Itens** e **Qtd.**, e mantém **Qtd. pendente**.
- [ ] O span da PCFI não tem `data-statusqual` nem `data-statusfiscal`. Série e observação continuam.
- [ ] O span do item expõe `data-statusitem`.
- [ ] A trava vem em spans próprios.
- [ ] Existe um recipiente para a lista só de PCFIs em inspeção, distinto do caminho de Conferir.
- [ ] Gate: build. Revisão estática do JSP.

**Tests**: none
**Gate**: build

**Commit**: `fix(pcfi): dataset publica quantidades, item e trava`

---

### T4: Gravação no domínio novo

**What**: Fazer `salvar` gravar `AI`, `AT`, `C`, `N` e `STATUSITEM`, sem os três campos descartados e sem bloquear quantidade acima do pedido.
**Where**: `link/javascript/script.js`
**Depends on**: T1, T3
**Reuses**: `apiSave`, `validarContextual`, `anexarHistorico`, `pcfi-regras.js`
**Requirement**: PCFI-ST-01, PCFI-ST-02, PCFI-ST-03, PCFI-ST-05, PCFI-ST-06, PCFI-ST-07

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [ ] Recebimento finalizado grava `STATUSPCFI = AI` e não envia `STATUSQUAL`, `STATUSFISCAL` nem `RESULTADOPCFI`.
- [ ] Inspeção concluída grava `AT` ou `C` via `statusAposInspecao`.
- [ ] Negar grava `STATUSPCFI = N` com motivo. Item recebido fica `L` ou `P`.
- [ ] Item com quantidade grava `STATUSITEM`. Item sem quantidade não envia o campo.
- [ ] Divergência diferente de `N` com observação vazia impede concluir.
- [ ] `prepararItens` na inspeção começa embalagem em `NA`.
- [ ] A validação de quantidade recebida maior que a pendente sai. O valor é gravado.
- [ ] `decidirFiscal` não é chamado. A etapa `APROV` não grava.
- [ ] O script carrega `pcfi-regras.js`.
- [ ] Gate quick passa. Test count de T1 permanece 23.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): grava um status no cabeçalho e L ou P no item`

---

### T5: Grade com quantidades, status e marca

**What**: Mostrar Qtd. Itens, Qtd., o rótulo certo e a marca de PCFI ativa.
**Where**: `link/javascript/script.js`, `link/css/style.css`
**Depends on**: T4
**Reuses**: `renderPedidos`, `opcaoStatus`, `pcfiAtiva`
**Requirement**: PCFI-ST-01, PCFI-ST-11, PCFI-ST-12

**Tools**:

- MCP: NONE
- Skill: `frontend-design`

**Done when**:

- [ ] A linha mostra **Qtd. Itens** e **Qtd.** com os valores do dataset.
- [ ] OC sem PCFI ativa mostra Aguardando Conferência, texto do dashboard.
- [ ] OC com PCFI salva usa o rótulo de `TDDOPC`. Vários status: `AT` antes de `AI`, depois `N` se não houver `C`, senão `C`.
- [ ] A marca **PCFI ativa** aparece quando existe PCFI salva diferente de `CA`.
- [ ] Filtros de fase contam conferência, inspeção (`AI`) e aprovação (`AT`) sem usar `Q` ou `A`.
- [ ] Prioridade deixa de tratar `X`.
- [ ] Gate quick passa. Test count de T1 permanece 23.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): grade mostra quantidades e PCFI ativa`

---

### T6: Conferir direto e escolher a inspeção

**What**: Abrir o recebimento direto e a inspeção direto, ou a lista só das `AI`.
**Where**: `link/javascript/script.js`
**Depends on**: T5
**Reuses**: `escolhaInspecao`, `mostrarConferencia`, `abrirNovaPcfi`, `abrirPcfi`
**Requirement**: PCFI-ST-05

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [ ] Conferir na grade abre o recebimento e não passa pela lista “PCFIs da OC”.
- [ ] A linha mostra Conferir e Inspecionar quando os dois cabem.
- [ ] Uma PCFI `AI` abre a inspeção direto.
- [ ] Duas ou mais `AI` abrem a lista só dessas. Conferir não está nessa lista.
- [ ] Inspecionar sem `AI` não abre a lista antiga.
- [ ] Gate quick passa. Test count de T1 permanece 23.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): conferir e inspecionar abrem direto`

---

### T7: Campos da inspeção

**What**: Mostrar série, observação, controle, status do item, embalagem e o rótulo de matéria-prima.
**Where**: `link/javascript/script.js`, `link/css/style.css`
**Depends on**: T6
**Reuses**: `mostrarConferencia`, `renderItens` vivo (a segunda declaração), `rotuloItem`, `usaControle`
**Requirement**: PCFI-ST-02, PCFI-ST-06, PCFI-ST-08, PCFI-ST-09, PCFI-ST-10, PCFI-ST-12

**Tools**:

- MCP: NONE
- Skill: `frontend-design`

**Done when**:

- [ ] Série e observação da conferência aparecem na inspeção e não aceitam edição.
- [ ] Embalagem lista Íntegra, Avariada e Não Aplica. Não Aplica vem selecionada.
- [ ] Item com controle usa `código — descrição | Controle: valor`. Sem controle, só código e descrição.
- [ ] O item recebido mostra Liberado ou Pendente a partir de `STATUSITEM` quando o valor já existe. Na abertura de uma `AI` ainda sem status, o texto acompanha a divergência atual (`N` → Liberado, outro → Pendente).
- [ ] O checkbox diz Matéria-prima com Lote. O campo gravado continua `MATERIAPRIMA`.
- [ ] A marca **PCFI ativa** aparece no recebimento e na inspeção quando a regra de T1 pede.
- [ ] Foco visível e rótulos dos controles novos seguem o padrão já usado no formulário.
- [ ] Gate quick passa. Test count de T1 permanece 23.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): inspeção mostra série, controle e embalagem`

---

### T8: Trava da etapa aberta

**What**: Ocupar e soltar a trava ao entrar e ao sair da conferência ou da inspeção.
**Where**: `link/javascript/script.js`
**Depends on**: T7
**Reuses**: `apiSave`, `travaVigente`, dataset de T3
**Requirement**: PCFI-ST-13

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [ ] Abrir conferência ocupa `ETAPA = CONF` da OC. Outro usuário com trava vigente recebe aviso e não entra.
- [ ] Abrir inspeção ocupa `ETAPA = INSP` daquela PCFI. Outra PCFI da mesma OC não é bloqueada por essa linha.
- [ ] O mesmo usuário reentra na própria trava.
- [ ] Voltar, cancelar, salvar com sucesso e `beforeunload` apagam a trava.
- [ ] Fechar a conferência sem concluir não cria `AD_PCFI`.
- [ ] Fechar a inspeção sem concluir não muda `STATUSPCFI`.
- [ ] Não há renovação nem prazo de vencimento.
- [ ] Gate quick passa. Test count de T1 permanece 23.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): trava a etapa enquanto a tela está aberta`

---

### T9: Pacote do gadget

**What**: Recolocar no `link.zip` os arquivos alterados, na raiz do zip.
**Where**: `link/link.zip`
**Depends on**: T8
**Reuses**: o zip atual, membros na raiz
**Requirement**: PCFI-ST-01

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] O zip contém, na raiz, as versões novas de `javascript/script.js`, `javascript/pcfi-regras.js`, `dados.jsp`, `pcfi.jsp` e `css/style.css`.
- [ ] Membros que esta feature não mexeu permanecem.
- [ ] Gate quick ainda passa nos JS embalados. Test count de T1 permanece 23.

**Tests**: none
**Gate**: build

**Commit**: `chore(pcfi): atualiza o zip do gadget`

---

### T10: Revisão da interface

**What**: Revisar o JSP, o CSS e o JavaScript tocados com `web-design-guidelines` e corrigir o que for aplicável.
**Where**: `link/pcfi.jsp`, `link/css/style.css`, `link/javascript/script.js`
**Depends on**: T9
**Reuses**: `web-design-guidelines/references/guideline.md`
**Requirement**: PCFI-ST-08, PCFI-ST-10, PCFI-ST-11, PCFI-ST-12

**Tools**:

- MCP: NONE
- Skill: `web-design-guidelines`

**Done when**:

- [ ] A checklist da skill foi aplicada nos três arquivos.
- [ ] Achados aplicáveis foram corrigidos e o gate quick foi refeito.
- [ ] Achados restantes estão registrados como `arquivo:linha` mais uma frase.
- [ ] O zip de T9 é refeito se algum arquivo embalado mudar.
- [ ] Test count de T1 permanece 23.

**Tests**: none
**Gate**: full

**Commit**: `fix(pcfi): corrige foco, rótulo e estado da inspeção`

O commit só existe se a revisão alterar arquivo. Sem alteração, não há commit vazio.

---

## Parallel Execution Map

```text
Phase 1 (Sequential):
  T1

Phase 2 (Sequential):
  T1 ──→ T2 ──→ T3

Phase 3 (Sequential):
  T1 ──→ T4
  T3 ──→ T4 ──→ T5 ──→ T6 ──→ T7

Phase 4 (Sequential):
  T7 ──→ T8 ──→ T9 ──→ T10
```

Nenhuma tarefa é `[P]`. O teste de tela não é paralelo-seguro e quase todas as tarefas de comportamento editam `script.js`.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: Regras puras da PCFI | 1 módulo + a suíte desse módulo | ✅ Granular |
| T2: Consulta no domínio novo | 1 arquivo de consulta | ✅ Granular |
| T3: Dataset e colunas da página | 1 JSP | ✅ Granular |
| T4: Gravação no domínio novo | 1 fluxo, `salvar` | ✅ Granular |
| T5: Grade com quantidades, status e marca | 1 render da grade + o CSS dessa marca | ✅ Granular |
| T6: Conferir direto e escolher a inspeção | 1 navegação | ✅ Granular |
| T7: Campos da inspeção | 1 vista de inspeção | ⚠️ Vários campos, uma vista só. Permanece junto. |
| T8: Trava da etapa aberta | 1 fluxo de trava | ✅ Granular |
| T9: Pacote do gadget | 1 zip | ✅ Granular |
| T10: Revisão da interface | 1 revisão | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | T1 sem seta de entrada | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T1, T3 | T1 → T4 e T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T6 | T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T9 | T9 → T10 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1: Regras puras da PCFI | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T2: Consulta no domínio novo | JSP / consulta | none | none | ✅ OK |
| T3: Dataset e colunas da página | JSP / consulta | none | none | ✅ OK |
| T4: Gravação no domínio novo | JavaScript de tela | none | none | ✅ OK |
| T5: Grade com quantidades, status e marca | JavaScript de tela, CSS | none | none | ✅ OK |
| T6: Conferir direto e escolher a inspeção | JavaScript de tela | none | none | ✅ OK |
| T7: Campos da inspeção | JavaScript de tela, CSS | none | none | ✅ OK |
| T8: Trava da etapa aberta | JavaScript de tela | none | none | ✅ OK |
| T9: Pacote do gadget | Pacote de deploy | none | none | ✅ OK |
| T10: Revisão da interface | JSP, CSS, JavaScript de tela | none | none | ✅ OK |

---

## Mapa requisito → tarefa

| Requirement | Tasks |
| --- | --- |
| PCFI-ST-01 | T1, T2, T4, T5 |
| PCFI-ST-02 | T1, T4, T7 |
| PCFI-ST-03 | T1, T2, T3, T4 |
| PCFI-ST-04 | Fora. Sem tarefa. |
| PCFI-ST-05 | T1, T2, T4, T6 |
| PCFI-ST-06 | T1, T4, T7 |
| PCFI-ST-07 | T1, T4 |
| PCFI-ST-08 | T3, T7, T10 |
| PCFI-ST-09 | T1, T7 |
| PCFI-ST-10 | T7, T10 |
| PCFI-ST-11 | T2, T3, T5, T10 |
| PCFI-ST-12 | T1, T2, T5, T7, T10 |
| PCFI-ST-13 | T1, T8 |
| PCFI-ST-14 | T12 |
| PCFI-ST-15 | T13 |
| PCFI-ST-16 | T11, T14 |
| PCFI-ST-17 | T11, T15 |
| PCFI-ST-18 | T17, T21 |
| PCFI-ST-19 | T19, T24, T25 |
| PCFI-ST-20 | T18, T22, T23 |
| PCFI-ST-21 | T20, T26 |

PCFI-ST-04 não tem tarefa. Os dados de teste foram removidos.

---

# Complemento — PCFI-ST-14 a PCFI-ST-17

**Design**: `.specs/features/pcfi-refatoracao/design.md` (seção Complemento)
**Status**: Done

T1 a T10 estão feitas. T11 a T16 foram executadas nesta janela, sem worker por fase. O pacote está em `d58c84e`.

O que a spec não nomeou permanece. Foto, lote, patrimônio, prioridade, série, quantidade inteira, histórico e a inspeção não mudam. A suíte que já passa continua passando. Nenhum teste antigo é apagado ou enfraquecido.

## Execution Plan

### Phase 5: Regras da quantidade (Sequential)

```text
T11
```

### Phase 6: Tela (Sequential)

```text
T11 → T12 → T13 → T14 → T15
```

T14 e T15 também dependem de T11.

### Phase 7: Pacote (Sequential)

```text
T15 → T16
```

---

## Task Breakdown

### T11: Regras de cobertura e excesso

**What**: Acrescentar em `pcfi-regras.js` a decisão de abrir outra conferência e a lista de linhas acima da ordem, com testes novos.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: `pendenteLinha`, `entraNoSaldo`
**Requirement**: PCFI-ST-16, PCFI-ST-17

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `podeAbrirConferencia` devolve verdadeiro quando uma linha de 16 tem soma não cancelada 10.
- [x] `podeAbrirConferencia` devolve falso quando a única linha de 16 já tem soma não cancelada 16. É o caso da OC 391023.
- [x] `podeAbrirConferencia` devolve falso quando a soma não cancelada é 20 numa linha de 16.
- [x] Uma quantidade com status `CA` não entra na soma. A mesma linha com 16 cancelados e nada mais devolve verdadeiro.
- [x] `podeAbrirConferencia` devolve verdadeiro se uma de duas linhas ainda está descoberta.
- [x] `itensAcimaDaOrdem` devolve a linha quando 0 já salvo mais 20 digitados passa de 16.
- [x] `itensAcimaDaOrdem` devolve a linha quando 10 já salvos mais 10 digitados passa de 16, e não devolve a linha em que 10 mais 6 não passa de 16.
- [x] `itensAcimaDaOrdem` devolve lista vazia quando a soma não passa da quantidade do pedido.
- [x] Os 26 testes já existentes continuam passando.
- [x] Gate: `node --test link/javascript/pcfi-regras.test.js` e `node --check link/javascript/pcfi-regras.js`.
- [x] Test count: 35 testes passam. Nenhum teste antigo é apagado.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): fixa cobertura da ordem e excesso na conferencia`

---

### T12: Controle somente leitura na conferência

**What**: Trocar o input de controle do recebimento por texto e gravar o valor da linha da ordem.
**Where**: `link/javascript/script.js`
**Depends on**: T11
**Reuses**: `celulaControle` da função viva, `textoControle`
**Requirement**: PCFI-ST-14

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] Na tabela viva do recebimento, o controle é texto, não `input`.
- [x] Produto sem controle continua com travessão.
- [x] A validação que obriga digitar o controle na conferência sai.
- [x] O insert do item continua enviando `CONTROLE` com o valor da linha da ordem.
- [x] A inspeção não muda.
- [x] A cópia morta de `renderItens` não é apagada.
- [x] Gate quick passa. Test count permanece 35.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): controle da conferencia fica somente leitura`

---

### T13: Filtro preservado no recarregamento

**What**: Guardar e restaurar o filtro da aba para o retorno da conferência e da inspeção.
**Where**: `link/javascript/script.js`
**Depends on**: T12
**Reuses**: `prepararFiltros`, `aplicarFiltrosTela`
**Requirement**: PCFI-ST-15

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Empresa, data inicial, data final, fornecedor e número da OC são gravados em `sessionStorage` quando o usuário altera o filtro.
- [x] No recarregamento, esses valores voltam para os campos antes do padrão do mês.
- [x] Sem filtro guardado, a data inicial continua o primeiro dia do mês e a data final continua hoje.
- [x] Busca livre e fase não são gravadas.
- [x] Gate quick passa. Test count permanece 35.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): preserva o filtro ao voltar da conferencia`

---

### T14: Conferir só com quantidade descoberta

**What**: Impedir outra conferência quando as PCFIs não canceladas já cobrem todas as linhas.
**Where**: `link/javascript/script.js`
**Depends on**: T11, T13
**Reuses**: `podeAbrirConferencia`, o botão Conferir da grade
**Requirement**: PCFI-ST-16

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] A soma usa a linha da ordem e ignora `CA`.
- [x] Com alguma linha descoberta, Conferir abre a conferência direto, como hoje.
- [x] Com todas as linhas cobertas, Conferir não abre a tela. A grade informa que a quantidade da ordem já foi atendida.
- [x] Inspecionar permanece quando há PCFI em `AI`.
- [x] Dentro da conferência aberta, a validação não volta a bloquear quantidade maior que a linha.
- [x] Gate quick passa. Test count permanece 35.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): nova conferencia so com quantidade descoberta`

---

### T15: Confirmação do excesso

**What**: Antes de gravar a conferência, listar as linhas acima da ordem e só seguir se o usuário confirmar.
**Where**: `link/javascript/script.js`
**Depends on**: T14
**Reuses**: `itensAcimaDaOrdem`, `confirmar`
**Requirement**: PCFI-ST-17

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] A conta soma as PCFIs não canceladas da mesma ordem com a quantidade digitada nesta conferência.
- [x] Se alguma linha passa da quantidade do pedido, o `confirmar` lista esses itens, com a quantidade do pedido e a soma.
- [x] Confirmar segue para a gravação. Não confirmar não grava `AD_PCFI`.
- [x] Sem linha acima, a finalização segue sem esse aviso.
- [x] A inspeção não passa por esse aviso.
- [x] Gate quick passa. Test count permanece 35.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): confirma quantidade acima da ordem antes de gravar`

---

### T16: Pacote das demandas novas

**What**: Recolocar no zip os arquivos alterados por T11 a T15.
**Where**: `link/link.zip`
**Depends on**: T15
**Reuses**: o zip atual, membros na raiz
**Requirement**: PCFI-ST-14

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] O zip contém, na raiz, `javascript/script.js`, `javascript/pcfi-regras.js`, `dados.jsp`, `pcfi.jsp` e `css/style.css` nas versões novas.
- [x] `pcfi-regras.test.js` não entra no zip.
- [x] Os outros membros permanecem.
- [x] Gate quick passa. Test count permanece 35.

**Tests**: none
**Gate**: build

**Commit**: `chore(pcfi): atualiza o zip com quantidade e filtro`

---

## Parallel Execution Map

```text
Phase 5 (Sequential):
  T11

Phase 6 (Sequential):
  T11 ──→ T12 ──→ T13 ──→ T14 ──→ T15
  T11 ──────────────→ T14

Phase 7 (Sequential):
  T15 ──→ T16
```

Nenhuma tarefa é `[P]`. T12 a T15 editam `script.js`.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T11: Regras de cobertura e excesso | 1 módulo e a suíte desse módulo | ✅ Granular |
| T12: Controle somente leitura na conferência | 1 apresentação | ✅ Granular |
| T13: Filtro preservado no recarregamento | 1 persistência de filtro | ✅ Granular |
| T14: Conferir só com quantidade descoberta | 1 navegação | ✅ Granular |
| T15: Confirmação do excesso | 1 confirmação | ✅ Granular |
| T16: Pacote das demandas novas | 1 zip | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T11 | None | T11 sem seta de entrada | ✅ Match |
| T12 | T11 | T11 → T12 | ✅ Match |
| T13 | T12 | T12 → T13 | ✅ Match |
| T14 | T11, T13 | T11 → T14 e T13 → T14 | ✅ Match |
| T15 | T14 | T14 → T15 | ✅ Match |
| T16 | T15 | T15 → T16 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T11: Regras de cobertura e excesso | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T12: Controle somente leitura na conferência | JavaScript de tela | none | none | ✅ OK |
| T13: Filtro preservado no recarregamento | JavaScript de tela | none | none | ✅ OK |
| T14: Conferir só com quantidade descoberta | JavaScript de tela | none | none | ✅ OK |
| T15: Confirmação do excesso | JavaScript de tela | none | none | ✅ OK |
| T16: Pacote das demandas novas | Pacote de deploy | none | none | ✅ OK |

---

# Complemento — PCFI-ST-18 a PCFI-ST-21

**Design**: `.specs/features/pcfi-refatoracao/design.md` (seção Complemento — PCFI-ST-18 a PCFI-ST-21)
**Status**: Done

T1 a T16 estão feitas. T17 a T27 foram executadas nesta janela. O pacote está em `614cb3f`. A matriz, o paralelismo e os gates deste arquivo continuam valendo.

A suíte que já passa continua passando. Nenhum teste antigo é apagado ou enfraquecido. A cópia morta de `renderItens` não é apagada nem editada.

## Execution Plan

### Phase 8: Regras (Sequential)

```text
T17 → T18 → T19 → T20
```

### Phase 9: Tela (Sequential)

```text
T20 → T21 → T22 → T23 → T24 → T25 → T26
```

### Phase 10: Pacote (Sequential)

```text
T26 → T27
```

---

## Task Breakdown

### T17: Conferência concluída cobre a ordem

**What**: Travar em teste que uma PCFI `C` cobre a linha e que outra linha descoberta ainda abre conferência.
**Where**: `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: `podeAbrirConferencia`
**Requirement**: PCFI-ST-18

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `podeAbrirConferencia` devolve falso quando a única linha de 16 tem soma 16 com status `C`.
- [x] `podeAbrirConferencia` devolve verdadeiro quando uma linha está coberta por `C` e a outra não tem recebimento.
- [x] Os 35 testes já existentes continuam passando.
- [x] Gate quick passa. Test count: 37.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): conferencia concluida cobre a quantidade da ordem`

---

### T18: Pendente da PCFI

**What**: Somar, por linha, o pedido menos o recebido não cancelado.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T17
**Reuses**: `pendenteLinha`, `somaNaoCancelada`
**Requirement**: PCFI-ST-20

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `pendentePcfi` devolve 0 quando a linha de 16 tem 16 recebidos em `C`.
- [x] `pendentePcfi` devolve 16 quando esses 16 estão `CA`.
- [x] `pendentePcfi` devolve -4 quando a linha de 16 tem 20 recebidos em `C`.
- [x] `pendentePcfi` soma as linhas: 16 com 10 recebidos e 8 sem recebimento devolve 14.
- [x] A função é exportada para o teste e para `PcfiRegras`.
- [x] Gate quick passa. Test count: 41.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): fixa a quantidade pendente da pcfi`

---

### T19: Combinação do status

**What**: Decidir se a ordem entra no filtro de status.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T18
**Reuses**: o export do módulo
**Requirement**: PCFI-ST-19

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `combinaStatus('', ['C'])` devolve verdadeiro.
- [x] `combinaStatus('SEM', [])` devolve verdadeiro e `combinaStatus('SEM', ['C'])` devolve falso.
- [x] `combinaStatus('C', ['AI', 'C'])` devolve verdadeiro.
- [x] `combinaStatus('AI', ['C'])` devolve falso.
- [x] `CA` não é um valor tratado pela função. A lista recebida já vem sem cancelada.
- [x] Gate quick passa. Test count: 46.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): fixa o filtro de status da ordem`

---

### T20: Frase do recebido na inspeção

**What**: Montar a frase com a quantidade recebida e a quantidade do pedido.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T19
**Reuses**: o export do módulo
**Requirement**: PCFI-ST-21

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `fraseRecebido(220, 320, 'PC')` devolve `Recebido na conferência: 220 PC de 320 PC.`
- [x] `fraseRecebido(10, 16, 'UN')` devolve `Recebido na conferência: 10 UN de 16 UN.`
- [x] A função não recebe quantidade pendente.
- [x] Gate quick passa. Test count: 48.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): fixa a frase da quantidade na inspecao`

---

### T21: Conferir some na ordem já coberta

**What**: Não mostrar Conferir quando a linha está coberta ou a Entrada está Liberada total.
**Where**: `link/javascript/script.js`
**Depends on**: T20
**Reuses**: `podeAbrirConferencia`, `linhasCobertura`, o campo `ENTRADA`
**Requirement**: PCFI-ST-18

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] Com `podeAbrirConferencia` falso, a grade não mostra o botão Conferir e informa que a quantidade da ordem já foi atendida.
- [x] Com `ENTRADA` igual a Liberada total, a grade também não mostra Conferir.
- [x] Qtd. pendente da ordem não entra nessa decisão.
- [x] Inspecionar permanece quando há PCFI em `AI`.
- [x] PCFI `C` com alguma linha descoberta continua podendo mostrar Conferir, desde que a Entrada não seja Liberada total.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): oc coberta nao oferece conferir`

---

### T22: Cabeçalho da Qtd. pendente PCFI

**What**: Abrir a coluna na tabela da grade, sem mudar a Qtd. pendente da ordem.
**Where**: `link/pcfi.jsp`
**Depends on**: T21
**Reuses**: o `thead` e o `colgroup` da grade
**Requirement**: PCFI-ST-20

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] O cabeçalho tem Qtd. pendente PCFI ao lado de Qtd. pendente.
- [x] O `colgroup` tem a coluna correspondente.
- [x] O título Qtd. pendente permanece.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: build

**Commit**: `fix(pcfi): cabecalho da qtd pendente pcfi`

---

### T23: Célula da Qtd. pendente PCFI

**What**: Mostrar na linha o `QTD_SALDO` já calculado pela consulta.
**Where**: `link/javascript/script.js`
**Depends on**: T22
**Reuses**: `QTD_SALDO`, `fmt`
**Requirement**: PCFI-ST-20

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`, `web-design-guidelines`

**Done when**:

- [x] A célula da nova coluna usa `QTD_SALDO`.
- [x] `dados.jsp` não ganha piso nem passa a usar o pedido menos o entregue nessa conta.
- [x] A coluna Qtd. pendente continua com `QTD_PENDENTE`.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): grade mostra a qtd pendente da pcfi`

---

### T24: Campo Status no painel

**What**: Colocar o select de status no formulário de filtros.
**Where**: `link/pcfi.jsp`
**Depends on**: T23
**Reuses**: `filtrosTela`
**Requirement**: PCFI-ST-19

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`, `frontend-design`

**Done when**:

- [x] O campo tem `label` associado e fica no mesmo formulário de empresa, data, fornecedor e número da OC.
- [x] As opções são Todos, Aguardando Conferência, Aguardando Inspeção, Aguardando Aprovação Técnica, Concluído e Negado.
- [x] Não há opção Cancelado.
- [x] Todos é o valor inicial.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: build

**Commit**: `fix(pcfi): campo de status no painel de filtros`

---

### T25: Grade obedece o status escolhido

**What**: Filtrar a ordem pelo status e guardar a escolha com o restante do painel.
**Where**: `link/javascript/script.js`
**Depends on**: T24
**Reuses**: `combinaStatus`, `guardarFiltro`, `lerFiltroGuardado`, `opcaoStatus`
**Requirement**: PCFI-ST-19

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`, `web-design-guidelines`

**Done when**:

- [x] Todos não restringe por status.
- [x] Aguardando Conferência mostra só ordem sem PCFI não cancelada.
- [x] `AI`, `AT`, `C` e `N` mostram a ordem que tem alguma PCFI naquele status.
- [x] Empresa, data, fornecedor, número da OC e o botão de fase continuam valendo juntos.
- [x] A busca livre não é gravada.
- [x] O campo `status` entra em `pcfi-filtro-tela`. Objeto guardado sem esse campo restaura Todos.
- [x] Os rótulos `AI`, `AT`, `C` e `N` saem de `opcaoStatus` quando o dicionário já trouxe a opção.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): filtra a grade pelo status da pcfi`

---

### T26: Inspeção compara com o pedido

**What**: Trocar a frase viva para a quantidade recebida contra a quantidade do pedido.
**Where**: `link/javascript/script.js`
**Depends on**: T25
**Reuses**: `fraseRecebido`, a função viva que escreve `recebido-linha`
**Requirement**: PCFI-ST-21

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] A frase viva chama `fraseRecebido` com `QTDRECEBIDA`, `QTDNEG` e `CODVOL`.
- [x] O cabeçalho do item continua mostrando Pedido com `QTDNEG` e Pendente com `QTDPENDENTE`.
- [x] A cópia morta de `renderItens` não é alterada.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: quick

**Commit**: `fix(pcfi): inspecao compara o recebido com o pedido`

---

### T27: Pacote do status e do pendente

**What**: Recolocar no zip os arquivos alterados por T17 a T26.
**Where**: `link/link.zip`
**Depends on**: T26
**Reuses**: o zip atual, membros na raiz
**Requirement**: PCFI-ST-18

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] O zip contém, na raiz, `javascript/script.js`, `javascript/pcfi-regras.js`, `dados.jsp`, `pcfi.jsp` e `css/style.css` nas versões novas.
- [x] `pcfi-regras.test.js` não entra no zip.
- [x] Os outros membros permanecem.
- [x] Gate quick passa. Test count permanece 48.

**Tests**: none
**Gate**: build

**Commit**: `chore(pcfi): atualiza o zip com status e pendente`

---

## Parallel Execution Map

```text
Phase 8 (Sequential):
  T17 ──→ T18 ──→ T19 ──→ T20

Phase 9 (Sequential):
  T20 ──→ T21 ──→ T22 ──→ T23 ──→ T24 ──→ T25 ──→ T26

Phase 10 (Sequential):
  T26 ──→ T27
```

Nenhuma tarefa é `[P]`. T21, T23, T25 e T26 editam `script.js`. T22 e T24 editam `pcfi.jsp`.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T17: Conferência concluída cobre a ordem | 1 suíte da regra já existente | ✅ Granular |
| T18: Pendente da PCFI | 1 função | ✅ Granular |
| T19: Combinação do status | 1 função | ✅ Granular |
| T20: Frase do recebido na inspeção | 1 função | ✅ Granular |
| T21: Conferir some na ordem já coberta | 1 condição do botão | ✅ Granular |
| T22: Cabeçalho da Qtd. pendente PCFI | 1 cabeçalho | ✅ Granular |
| T23: Célula da Qtd. pendente PCFI | 1 célula | ✅ Granular |
| T24: Campo Status no painel | 1 campo | ✅ Granular |
| T25: Grade obedece o status escolhido | 1 filtro | ✅ Granular |
| T26: Inspeção compara com o pedido | 1 frase | ✅ Granular |
| T27: Pacote do status e do pendente | 1 zip | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T17 | None | T17 sem seta de entrada | ✅ Match |
| T18 | T17 | T17 → T18 | ✅ Match |
| T19 | T18 | T18 → T19 | ✅ Match |
| T20 | T19 | T19 → T20 | ✅ Match |
| T21 | T20 | T20 → T21 | ✅ Match |
| T22 | T21 | T21 → T22 | ✅ Match |
| T23 | T22 | T22 → T23 | ✅ Match |
| T24 | T23 | T23 → T24 | ✅ Match |
| T25 | T24 | T24 → T25 | ✅ Match |
| T26 | T25 | T25 → T26 | ✅ Match |
| T27 | T26 | T26 → T27 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T17: Conferência concluída cobre a ordem | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T18: Pendente da PCFI | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T19: Combinação do status | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T20: Frase do recebido na inspeção | Domínio / regras da PCFI | unit | unit | ✅ OK |
| T21: Conferir some na ordem já coberta | JavaScript de tela | none | none | ✅ OK |
| T22: Cabeçalho da Qtd. pendente PCFI | JSP / consulta | none | none | ✅ OK |
| T23: Célula da Qtd. pendente PCFI | JavaScript de tela | none | none | ✅ OK |
| T24: Campo Status no painel | JSP / consulta | none | none | ✅ OK |
| T25: Grade obedece o status escolhido | JavaScript de tela | none | none | ✅ OK |
| T26: Inspeção compara com o pedido | JavaScript de tela | none | none | ✅ OK |
| T27: Pacote do status e do pendente | Pacote de deploy | none | none | ✅ OK |
