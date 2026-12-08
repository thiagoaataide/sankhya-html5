# PCFI — contagem anterior — Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user — do not proceed without it.**

---

**Design**: decisões em `.specs/features/pcfi-contagem-anterior/spec.md`. Não há `design.md`.
**Status**: Draft

A importação `link/metadados/Metadados_AD_PCFICONT.zip` já está no projeto (CONT-01). Nenhuma tarefa abaixo altera o gadget antes deste arquivo ser aprovado.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec — confirm before Execute. Guidelines found: `AGENTS.md` (JavaScript do gadget validado com `node --check`; UI Sankhya revisada por `web-design-guidelines`). Não há `package.json` nem CI. O domínio da PCFI usa `node --test` em `link/javascript/pcfi-regras.test.js`. A tela não tem teste de DOM.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio / regras da correção | unit | Todos os ramos; 1:1 com CONT-02 a CONT-10 e os edge cases da spec | `link/javascript/pcfi-regras.test.js` | `node --test link/javascript/pcfi-regras.test.js` |
| Tela do gadget | none | `node --check` no JS alterado. UI revisada por `web-design-guidelines` quando o botão entrar. | `link/javascript/script.js`, `link/dados.jsp` | `node --check link/javascript/script.js` |
| Metadado | none | Arquivo já gerado. Sem build. | `link/metadados/Metadados_AD_PCFICONT.zip` | nenhum |

## Parallelism Assessment

> Generated from codebase — confirm before Execute.

| Test Type | Parallel-Safe? | Isolation Model | Evidence |
| --- | --- | --- | --- |
| unit (`node --test`) | Yes | Processo local, sem banco e sem DOM | `link/javascript/pcfi-regras.test.js` |
| `node --check` | Yes | Só leitura de sintaxe | JS do gadget |

## Gate Check Commands

> Generated from codebase — confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Tarefa de regra ou de `script.js` | `node --test link/javascript/pcfi-regras.test.js`; `node --check link/javascript/pcfi-regras.js`; `node --check link/javascript/script.js` |
| Full | Igual ao quick. Não há e2e. | O mesmo comando do quick |
| Build | Pacote de deploy | Recolocar no `link/link.zip` os membros alterados, na raiz do zip, sem incluir `pcfi-regras.test.js` |

---

## Execution Plan

### Phase 1: Regra (Sequential)

```
T1 → T2
```

### Phase 2: Tela (Sequential)

```
T2 → T3 → T4
T2 → T4
```

Duas fases. Execute inline, sem subagente.

---

## Task Breakdown

### T1: Regra de quem pode corrigir

**What**: Função pura que libera a correção só com status `AI` e usuário logado igual ao `CODUSUQTDE`.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: `link/javascript/pcfi-regras.js`
**Requirement**: CONT-02, CONT-03, CONT-04

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] `AI` com o mesmo usuário retorna verdadeiro.
- [ ] Status diferente de `AI` retorna falso, inclusive `C`, `AT`, `N` e `CA`.
- [ ] Usuário diferente do `CODUSUQTDE` retorna falso.
- [ ] Gate: `node --test link/javascript/pcfi-regras.test.js` e `node --check link/javascript/pcfi-regras.js`.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): limita a correcao da contagem a quem contou em AI`

---

### T2: Cópia da contagem

**What**: Função pura que monta as linhas de `AD_PCFICONT` a partir da contagem atual e calcula o próximo `NUCONTAGEM`.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: T1
**Reuses**: campos da contagem já gravados em `AD_PCFIITE` (`NUNOTAOC`, `SEQITEMOC`, `CODPROD`, `CONTROLE`, `QTDRECEBIDA`)
**Requirement**: CONT-05, CONT-08, CONT-09, CONT-10

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Cada item da contagem vira uma linha, também quando a quantidade não muda.
- [ ] Todas as linhas de uma correção saem com o mesmo `NUCONTAGEM`.
- [ ] Tabela vazia produz `NUCONTAGEM` 1. Uma correção seguinte produz o próximo inteiro.
- [ ] `CODUSU` sai do `CODUSUQTDE` e `DHCONT` sai do `DHCONCQTDE`. Controle vazio permanece vazio.
- [ ] A primeira conferência não passa por essa função.
- [ ] Gate: `node --test link/javascript/pcfi-regras.test.js` e `node --check link/javascript/pcfi-regras.js`.

**Tests**: unit
**Gate**: quick

**Commit**: `test(pcfi): copia a contagem inteira para o historico`

---

### T3: Botão Corrigir contagem

**What**: Mostrar Corrigir contagem na PCFI em `AI` apenas para o `CODUSUQTDE`, e abrir a mesma tela de recebimento com as quantidades já gravadas.
**Where**: `link/dados.jsp`, `link/pcfi.jsp`, `link/javascript/script.js`
**Depends on**: T2
**Reuses**: tela de recebimento e a trava de conferência
**Requirement**: CONT-02, CONT-03, CONT-04

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`, `frontend-design`, `web-design-guidelines`

**Done when**:

- [ ] A consulta da PCFI traz `CODUSUQTDE` e `DHCONCQTDE` até o JavaScript.
- [ ] O botão aparece só no caso permitido pela regra de T1.
- [ ] O clique abre o recebimento daquela PCFI, com a quantidade atual editável, sem criar outra PCFI.
- [ ] `node --check link/javascript/script.js` passa.
- [ ] Revisão de `web-design-guidelines` no botão e no estado em que ele não aparece.

**Tests**: none
**Gate**: quick

**Commit**: `feat(pcfi): abre a correcao da contagem so para quem contou`

---

### T4: Gravar a correção

**What**: No salvamento da correção, inserir as linhas de T2 em `AD_PCFICONT`, atualizar a quantidade dos itens e o `DHCONCQTDE`, e manter `AI` e `CODUSUQTDE`.
**Where**: `link/javascript/script.js`, `link/link.zip`
**Depends on**: T2, T3
**Reuses**: `apiSave` e o salvamento da conferência
**Requirement**: CONT-05, CONT-06, CONT-07, CONT-08, CONT-09

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [ ] A primeira conferência continua sem gravar `AD_PCFICONT`.
- [ ] A correção copia a contagem antes de alterar o item. Se uma cópia falha, a quantidade nova não é gravada.
- [ ] O item fica com a quantidade nova, o status permanece `AI` e o `CODUSUQTDE` permanece.
- [ ] `DHCONCQTDE` passa a ser o momento da correção.
- [ ] Uma segunda correção usa outro `NUCONTAGEM`.
- [ ] `node --check link/javascript/script.js` passa.
- [ ] `link/link.zip` recebe os membros alterados, sem `pcfi-regras.test.js`.

**Tests**: none
**Gate**: build

**Commit**: `feat(pcfi): guarda a contagem anterior ao corrigir a quantidade`

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2

Phase 2 (Sequential):
  T2 complete, then:
    T2 ──→ T3 ──→ T4
    T2 ──→ T4
```

Nenhuma tarefa `[P]`. T1 e T2 escrevem o mesmo arquivo de regra. T3 e T4 escrevem `script.js`.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1: Regra de quem pode corrigir | 1 função | ✅ Granular |
| T2: Cópia da contagem | 1 função | ✅ Granular |
| T3: Botão Corrigir contagem | 1 botão e a origem dos dois campos | ✅ Granular |
| T4: Gravar a correção | 1 caminho de salvamento | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| --- | --- | --- | --- |
| T1 | None | Início da fase 1 | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T2, T3 | T2 → T4 e T3 → T4 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1: Regra de quem pode corrigir | Domínio | unit | unit | ✅ OK |
| T2: Cópia da contagem | Domínio | unit | unit | ✅ OK |
| T3: Botão Corrigir contagem | Tela do gadget | none | none | ✅ OK |
| T4: Gravar a correção | Tela do gadget | none | none | ✅ OK |

---

## Tools

Execute ainda não foi pedido. Quando for, as tarefas usam as skills já citadas em cada uma. Nenhum MCP é necessário para o gadget.
