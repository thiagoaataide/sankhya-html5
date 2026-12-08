# Ocorrências da PCFI — Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user — do not proceed without it.**

---

**Design**: `.specs/features/pcfi-ocorrencias/design.md`
**Status**: Done in code. UAT no Om ainda não foi feito.

Aprovado em 2026-12-02: gravação no gadget, sem evento Java; negativa também no recebimento, letra `N`; olho Avaliar só leitura. Metadados `AD_PCFIOCO` já importados.

Três fases. Execução inline, sem subagente.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec. Guidelines found: `AGENTS.md` (`node --check` no JavaScript do gadget; UI revisada por `web-design-guidelines`). Não há `package.json` nem CI. O domínio da PCFI usa `node --test` em `link/javascript/pcfi-regras.test.js`. A tela não tem teste de DOM.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio / regras da ocorrência | unit | Todos os ramos; 1:1 com os critérios de atraso, parcial, negativa, divergência, impróprio, embalagem e correção | `link/javascript/pcfi-regras.test.js` | `node --test link/javascript/pcfi-regras.test.js` |
| Tela do gadget | none | `node --check` no JS alterado. UI revisada por `web-design-guidelines` | `link/javascript/script.js`, `link/pcfi.jsp`, `link/css/style.css` | `node --check link/javascript/script.js` |
| Metadado | none | Já importado. Sem build | `link/metadados/AD_PCFIOCO/metadata.xml` | nenhum |

## Parallelism Assessment

> Generated from codebase.

| Test Type | Parallel-Safe? | Isolation Model | Evidence |
| --- | --- | --- | --- |
| unit (`node --test`) | Yes | Processo local, sem banco e sem DOM | `link/javascript/pcfi-regras.test.js` |
| `node --check` | Yes | Só leitura de sintaxe | JS do gadget |

## Gate Check Commands

> Generated from codebase.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Tarefa de regra ou de `script.js` | `node --test link/javascript/pcfi-regras.test.js`; `node --check link/javascript/pcfi-regras.js`; `node --check link/javascript/script.js` |
| Full | Igual ao quick. Não há e2e | O mesmo comando do quick |
| Build | Pacote de deploy | Recolocar no `link/link.zip` os membros alterados, na raiz do zip, sem incluir `pcfi-regras.test.js` |

---

## Execution Plan

### Phase 1: Regras (Sequential)

```
T1 → T2 → T3
```

### Phase 2: Gravação (Sequential)

```
T3 → T4 → T5 → T6
```

### Phase 3: Leitura (Sequential)

```
T6 → T7 → T8
```

---

## Task Breakdown

### T1: Ocorrências da quantidade

**What**: Função pura com atraso `A`, entrega parcial `B` e negativa do recebimento `N`.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: `link/javascript/pcfi-regras.js`
**Requirement**: spec, critérios 1, 2, 6, 7

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Dia da conferência posterior a `DTPREVENT` gera uma linha `A`, `SEQITEMOC` 0, sem produto.
- [x] O mesmo dia não gera atraso.
- [x] Item abaixo da pendente, inclusive quantidade zero, gera `B` com a sequência do pedido e o produto. Item na quantidade pendente não gera.
- [x] Negativa do recebimento gera `N` com o motivo, no máximo 400 caracteres, e não apaga atraso nem parcial.
- [x] Recebimento no prazo, completo e sem negativa, não gera linha.
- [x] Gate: 67 testes, 0 falhas.

**Tests**: unit
**Gate**: quick
**Resultado**: feito

---

### T2: Ocorrências da qualidade

**What**: Função pura com divergência `D`, impróprio `I`, embalagem `E` e negativa `N`.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T1
**Reuses**: `ocorrenciasDaQuantidade`
**Requirement**: spec, critérios 3, 4, 5, 6, 8

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Item recebido com divergência `E`, `Q` ou `A` gera `D` com o código. `N` e quantidade zero não geram.
- [x] `IMPROPRIO = S` em item recebido gera `I`. Embalagem `A` gera `E`. `I` e `NA` não geram.
- [x] Um item pode gerar `D`, `I` e `E` juntos.
- [x] Resultado `N` gera uma linha da PCFI com o motivo. Resultado `C` não gera negativa.
- [x] Gate: 67 testes, 0 falhas.

**Tests**: unit
**Gate**: quick
**Resultado**: feito

---

### T3: Conciliação da entrega parcial

**What**: Função pura que cria a parcial que falta e remove só a parcial do item que chegou na pendente.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T2
**Reuses**: identidade `NUPCFI` + `TIPO` + `SEQITEMOC`
**Requirement**: spec, critérios 2a e 2b

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Item que chega na pendente entra em `remover` pelo `NUOCORRENCIA`. Item que continua curto não entra.
- [x] Atraso e divergência não entram em `remover`.
- [x] Item curto sem linha entra em `criar` como `B`.
- [x] Gate: 67 testes, 0 falhas.

**Tests**: unit
**Gate**: quick
**Resultado**: feito

---

### T4: Gravar a quantidade e a negativa do recebimento

**What**: Depois da PCFI nova, gravar as ocorrências da quantidade. Negativa nasce com `STATUSPCFI = N`.
**Where**: `link/javascript/script.js`
**Depends on**: T1
**Reuses**: `apiSave`, `gravarOcorrenciasNovas`
**Requirement**: spec, critérios 1, 2, 6, 7

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] O cabeçalho negado no recebimento grava `N`, não `AI`.
- [x] A confirmação da negativa diz que a PCFI não segue para inspeção.
- [x] A lista de `ocorrenciasDaQuantidade` é inserida em `AD_PCFIOCO` depois dos itens, sem repetir a mesma PCFI, tipo e item.
- [x] Falha da ocorrência avisa que a PCFI foi gravada e a ocorrência não.
- [x] Gate: `node --check link/javascript/script.js`.

**Tests**: none
**Gate**: quick
**Resultado**: feito. Não exercido no Om.

---

### T5: Gravar a qualidade

**What**: Depois da inspeção, gravar divergência, impróprio, embalagem e negativa.
**Where**: `link/javascript/script.js`
**Depends on**: T2, T4
**Reuses**: `gravarOcorrenciasNovas`
**Requirement**: spec, critérios 3, 4, 5, 6, 8

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] A qualidade chama `ocorrenciasDaQualidade` com o status do cabeçalho, o motivo e a data da inspeção.
- [x] A qualidade não remove ocorrência.
- [x] Gate: `node --check link/javascript/script.js`.

**Tests**: none
**Gate**: quick
**Resultado**: feito. Não exercido no Om.

---

### T6: Corrigir a contagem e a parcial

**What**: Inserir o item esquecido e conciliar só a entrega parcial.
**Where**: `link/javascript/script.js`
**Depends on**: T3, T4
**Reuses**: `parciaisDepoisDaCorrecao`, `apiRemove`
**Requirement**: spec, critérios 1, 2a, 2b

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [x] Item sem `SEQPCFIITEM` e com quantidade maior que zero passa a ser inserido na mesma PCFI.
- [x] A correção chama `conciliarEntregaParcial` e não recria atraso.
- [x] Falha ao remover cita o `NUOCORRENCIA` que permaneceu.
- [x] Gate: `node --check link/javascript/script.js`.

**Tests**: none
**Gate**: quick
**Resultado**: feito. Não exercido no Om.

---

### T7: Olho Avaliar

**What**: Botão de olho na coluna Conferência, só quando a ordem já tem PCFI.
**Where**: `link/javascript/script.js`, `link/css/style.css`
**Depends on**: T6
**Reuses**: grupo que já quebra linha na coluna Conferência
**Requirement**: spec, critérios do Avaliar 1 e 1a

**Tools**:

- MCP: NONE
- Skill: `frontend-design`

**Done when**:

- [x] O botão só aparece com `NUPCFIS` preenchido.
- [x] Nome acessível `Avaliar OC {número}`. Ícone decorativo. Alvo de 32px.
- [x] O clique no botão não seleciona a linha.
- [x] Gate: `node --check link/javascript/script.js`.

**Tests**: none
**Gate**: quick
**Resultado**: feito. Não exercido no navegador do Om.

---

### T8: Diálogo de leitura

**What**: Diálogo com uma seção por PCFI ativa, ocorrências e itens, sem gravação.
**Where**: `link/pcfi.jsp`, `link/javascript/script.js`, `link/css/style.css`, `link/link.zip`
**Depends on**: T7
**Reuses**: `abrirModalAcessivel`
**Requirement**: spec, critérios do Avaliar 1b e 2

**Tools**:

- MCP: NONE
- Skill: `web-design-guidelines`

**Done when**:

- [x] Título com OC e fornecedor. Fecha por Escape e por Fechar. O foco volta ao olho.
- [x] Consulta `AD_PCFIOCO` das PCFIs ativas. PCFI cancelada fica de fora.
- [x] Sem ocorrência, a frase "Sem ocorrência" precede a tabela dos itens. Item só parcial aparece com recebida zero.
- [x] Falha da consulta mostra o erro e não inventa lista.
- [x] Abaixo de 720px o diálogo ocupa a tela e a tabela rola na horizontal.
- [x] `link/link.zip` recebeu `pcfi.jsp`, `css/style.css`, `javascript/script.js` e `javascript/pcfi-regras.js`, sem o teste.
- [x] Gate: `node --check` nos dois JS. Revisão de UI registrada abaixo.

**Tests**: none
**Gate**: build
**Resultado**: feito no código e no zip. UAT no Om não feito.

---

## Registro

| Tarefa | Aprovado | Executado | Resultado |
| --- | --- | --- | --- |
| T1 Quantidade | Sim, desenho de 2026-12-02 | `ocorrenciasDaQuantidade` | Feito. 67 testes passando |
| T2 Qualidade | Sim | `ocorrenciasDaQualidade` | Feito. 67 testes passando |
| T3 Correção da parcial | Sim | `parciaisDepoisDaCorrecao` | Feito. 67 testes passando |
| T4 Recebimento | Sim, inclusive negativa no recebimento | `salvar` da quantidade | Feito no código. Sem UAT |
| T5 Qualidade na tela | Sim | `salvar` da qualidade | Feito no código. Sem UAT |
| T6 Correção na tela | Sim | `gravarCorrecao` | Feito no código. Sem UAT |
| T7 Olho | Sim | coluna Conferência | Feito no código. Sem UAT |
| T8 Diálogo | Sim | `modalAvaliar` e `link.zip` | Feito no código. Sem UAT |

Commit git: não feito. A entrega pediu implementação e registro no estado, sem commit.

## Revisão de UI

Guidelines: `.cursor/skills/web-design-guidelines/references/guideline.md`.

Corrigido nesta entrega: quebra de texto longo no diálogo, área segura no diálogo em tela estreita, status de carregamento com `…`, erro da consulta sem a frase da trava.

Achados restantes:

- `link/pcfi.jsp:144` — o diálogo não entra na URL. O gadget inteiro também não guarda filtro nem modal na URL.
- `link/css/style.css:2505` — o olho mede 32px, como o desenho pediu. O alvo fica menor que uma área de toque de 44px.
- `link/javascript/script.js:242` — a coluna Conferência continua com `style` inline no grupo dos botões. Isso já existia antes do olho.
