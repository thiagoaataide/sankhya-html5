# PCFI refatoração — ST-18 a ST-21 Validation

**Date**: 2026-12-02
**Spec**: `.specs/features/pcfi-refatoracao/spec.md`
**Diff range**: `d72a7c3..614cb3f` (inclusive)
**Verifier**: independent sub-agent (author ≠ verifier)

Scope is PCFI-ST-18, PCFI-ST-19, PCFI-ST-20 and PCFI-ST-21. UI has no DOM suite in the approved matrix. A criterion whose live code matches the spec is PASS even without a DOM assertion. `spec.md` was not edited.

---

## Task Completion

| Task | Status | Notes |
| ---- | ------ | ----- |
| T17 | ✅ Done | `d72a7c3` — `podeAbrirConferencia` with status `C` |
| T18 | ✅ Done | `73baef6` — `pendentePcfi` |
| T19 | ✅ Done | `1c20c00` — `combinaStatus` |
| T20 | ✅ Done | `52c7eca` — `fraseRecebido` |
| T21 | ✅ Done | `ce6861c` — Conferir hidden on the grid |
| T22 | ✅ Done | `4e9cd17` — header Qtd. pendente PCFI |
| T23 | ✅ Done | `2bd6182` — cell prints `QTD_SALDO` |
| T24 | ✅ Done | `47acda0` — Status select |
| T25 | ✅ Done | `65ed46d` — grade filter and `pcfi-filtro-tela` |
| T26 | ✅ Done | `4e5f542` — live `recebido-linha` |
| T27 | ✅ Done | `614cb3f` — zip sizes match the working tree |

The complement section in `tasks.md` is Status Done. The Done-when boxes under T17–T27 are still `[ ]`. The commits above match the task commit subjects. That bookkeeping does not change the verdict.

---

## Spec-Anchored Acceptance Criteria

### P1: PCFI concluída não abre outra conferência (PCFI-ST-18)

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| WHEN a PCFI está `C` e a quantidade recebida nas PCFIs não canceladas cobre cada linha THEN o sistema SHALL NOT mostrar Conferir | `podeAbrirConferencia` is false for one line of 16 with 16 received in `C`. The grid omits the Conferir button when `podeConferirGrade` is false. | `link/javascript/pcfi-regras.test.js:175` — `assert.equal(regras.podeAbrirConferencia([{ qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] }]), false)`. Button: `link/javascript/script.js:218` — `podeConferirGrade(r)?'<button ...>Conferir</button>':'<span>Quantidade da ordem já atendida</span>'`. Decision: `link/javascript/script.js:235`. | ✅ PASS |
| WHEN a coluna Entrada está Liberada total THEN o sistema SHALL NOT mostrar Conferir. Qtd. pendente SHALL NOT ser o motivo | `podeConferirGrade` returns false when `ENTRADA === 'Liberada total'` and does not read `QTD_PENDENTE`. | `link/javascript/script.js:235` — `if(pedido.ENTRADA==='Liberada total')return false;return window.PcfiRegras.podeAbrirConferencia(...)`. No DOM assertion; approved matrix. | ✅ PASS |
| WHEN a PCFI que cobriu a quantidade passa a `CA` THEN o sistema SHALL voltar a mostrar Conferir, se ainda houver linha descoberta | A line of 16 whose 16 are `CA` stays openable. | `link/javascript/pcfi-regras.test.js:169` — `assert.equal(regras.podeAbrirConferencia([{ qtdPedido: 16, recebidos: [{ qtd: 16, status: 'CA' }] }]), true)` | ✅ PASS |
| WHEN a PCFI está `C` e ainda existe linha descoberta THEN o sistema SHALL continuar mostrando Conferir só para o que falta | True when one line is covered by `C` and another has no receipt. Entrada Liberada total still blocks the button first. | `link/javascript/pcfi-regras.test.js:181` — `assert.equal(..., true)` for `[{ qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] }, { qtdPedido: 8, recebidos: [] }]`. `link/javascript/script.js:235` still calls `podeAbrirConferencia` after the Entrada check. | ✅ PASS |

### P1: Filtro de status da PCFI no painel (PCFI-ST-19)

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| WHEN o painel abre THEN o sistema SHALL mostrar Status no mesmo grupo, com Todos selecionado | Select inside `filtrosTela`, first option value `""` labelled Todos. | `link/pcfi.jsp:54` form `filtrosTela`; `link/pcfi.jsp:60` — `<label for="filtroStatus">` with `<option value="">Todos</option>`. No DOM assertion; approved matrix. | ✅ PASS |
| WHEN o usuário escolhe Aguardando Inspeção, Aguardando Aprovação Técnica, Concluído ou Negado THEN o sistema SHALL listar a ordem que tem alguma PCFI não cancelada nesse status | Membership: filter matches when that status is in the order's non-`CA` list. `AI` does not match an order that is only `C`. | `link/javascript/pcfi-regras.test.js:207` — `assert.equal(regras.combinaStatus('C', ['AI', 'C']), true)`. `link/javascript/pcfi-regras.test.js:211` — `assert.equal(regras.combinaStatus('AI', ['C']), false)`. Wiring: `link/javascript/script.js:195` — `PcfiRegras.combinaStatus(status, statusPcfiDaOrdem(r.NUNOTA))`. `link/javascript/script.js:183` drops `CA`. Options: `link/pcfi.jsp:60` values `AI`, `AT`, `C`, `N`. | ✅ PASS |
| WHEN o usuário escolhe Aguardando Conferência THEN o sistema SHALL listar só a ordem que não tem PCFI salva | `SEM` matches an empty status list and rejects `['C']`. The list passed in excludes `CA`, so a cancelled-only order is treated as without an active PCFI. | `link/javascript/pcfi-regras.test.js:199` — `assert.equal(regras.combinaStatus('SEM', []), true)`. `link/javascript/pcfi-regras.test.js:203` — `assert.equal(regras.combinaStatus('SEM', ['C']), false)`. `link/pcfi.jsp:60` — `<option value="SEM">Aguardando Conferência</option>`. | ✅ PASS |
| WHEN o usuário deixa Todos THEN o sistema SHALL NOT restringir a grade por status | Empty filter matches an order that is `C`. | `link/javascript/pcfi-regras.test.js:195` — `assert.equal(regras.combinaStatus('', ['C']), true)`. `link/javascript/pcfi-regras.js:108` — `if (!filtro) return true`. | ✅ PASS |
| WHEN a ordem tem PCFIs em status diferentes THEN o sistema SHALL mostrá-la em cada status escolhido. O rótulo único da coluna Status permanece o de hoje | `C` matches `['AI', 'C']`. The Status cell still uses `STATUSOC` via `opcaoStatus`, not the filter value. | `link/javascript/pcfi-regras.test.js:207` — `assert.equal(regras.combinaStatus('C', ['AI', 'C']), true)`. `link/javascript/script.js:218` — `rotuloStatus=pcfi?opcaoStatus(status):'Aguardando Conferência'`. | ✅ PASS |
| WHEN o usuário volta da conferência ou da inspeção THEN o sistema SHALL restaurar o Status junto com empresa, datas, fornecedor e número da OC. Busca livre e os botões de fase SHALL continuar de fora | Stored object is `empresa`, `inicio`, `fim`, `fornecedor`, `nu`, `status` under `pcfi-filtro-tela`. Missing `status` restores `""` (Todos). Search and phase are not keys. | `link/javascript/script.js:193` — `sessionStorage.setItem('pcfi-filtro-tela', JSON.stringify({empresa, inicio, fim, fornecedor, nu, status}))`. `link/javascript/script.js:194` — `status.value=guardado.status\|\|''`. Phase stays in `state.faseFiltro` (`link/javascript/script.js:315`). Search is `buscaPedidos` input only (`link/javascript/script.js:315`). | ✅ PASS |
| WHEN o filtro de status está ativo THEN o sistema SHALL continuar aplicando empresa, data, fornecedor, número da OC e, se marcado, o botão de fase | `aplicarFiltrosTela` keeps those predicates and adds `combinaStatus`. `renderPedidos` then applies `faseFiltro`. | `link/javascript/script.js:195` — empresa, `inicio`/`fim` on `DTNEG`, fornecedor, `nu`, then `combinaStatus`. `link/javascript/script.js:215` — `rows.filter(faseDoPedido(r)===state.faseFiltro)`. | ✅ PASS |

### P1: Qtd. pendente da PCFI (PCFI-ST-20)

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| WHEN a grade lista uma ordem THEN o sistema SHALL manter Qtd. pendente e SHALL mostrar Qtd. pendente PCFI ao lado | Header has both titles in that order. Cells print `QTD_PENDENTE` then `QTD_SALDO`. `colgroup` has the extra column. | `link/pcfi.jsp:65` — `Qtd. pendente` then `Qtd. pendente PCFI`. `link/pcfi.jsp:64` — 15 `<col>`. `link/javascript/script.js:218` — `fmt(r.QTD_PENDENTE)` then `fmt(r.QTD_SALDO)`. | ✅ PASS |
| WHEN a conferência já foi gravada THEN Qtd. pendente PCFI é a quantidade da OC menos o registrado nas PCFIs. `AI`, `AT`, `C` e `N` abatem. `CA` não abate | 16 received in `C` yields 0. 16 received in `CA` yields 16. SQL sums `QTDNEG - QTDRECEBIDA` only where `STATUSPCFI <> 'CA'`. | `link/javascript/pcfi-regras.test.js:223` — `assert.equal(regras.pendentePcfi([{ qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] }]), 0)`. `link/javascript/pcfi-regras.test.js:229` — `assert.equal(..., 16)` for status `CA`. `link/javascript/pcfi-regras.test.js:241` subtracts 10 in `AI` (result 14). `link/dados.jsp:138` and `link/dados.jsp:144` — `H.STATUSPCFI <> 'CA'`. `AT` and `N` use that same non-`CA` predicate (`link/javascript/pcfi-regras.js:91`). | ✅ PASS |
| WHEN a quantidade ainda está só na tela, sem PCFI gravada THEN o sistema SHALL NOT abater essa quantidade | The grid cell is the SQL column. The query reads `AD_PCFIITE` only. `pendentePcfi` only sums `recebidos` it is given. | `link/javascript/script.js:218` — `fmt(r.QTD_SALDO)`. `link/dados.jsp:142` — `SUM(PI.QTDRECEBIDA)` from `AD_PCFIITE`. Empty receipts stay in the line: `link/javascript/pcfi-regras.test.js:241` — second line `{ qtdPedido: 8, recebidos: [] }` contributes 8. | ✅ PASS |
| WHEN a soma registrada passa da quantidade da ordem THEN Qtd. pendente PCFI SHALL poder ficar negativa | 16 with 20 received in `C` is -4. SQL has no floor. `QTD_PENDENTE` keeps its `> 0` floor. | `link/javascript/pcfi-regras.test.js:235` — `assert.equal(regras.pendentePcfi([{ qtdPedido: 16, recebidos: [{ qtd: 20, status: 'C' }] }]), -4)`. `link/dados.jsp:138` — `SUM(ISNULL(I.QTDNEG, 0) - ISNULL(PCFIITEM.QTD_PCFI, 0))` with no `CASE`. `link/dados.jsp:136` still floors `QTD_PENDENTE`. | ✅ PASS |
| WHEN a ordem tem mais de uma linha THEN o sistema SHALL somar a conta de cada linha, nas mesmas linhas de Qtd. Itens e Qtd. | 16 with 10 received plus 8 with none is 14. SQL sums inside the same `OUTER APPLY` as `QTD_ITENS` and `QTD_TOTAL`, `I.PENDENTE = 'S'`. | `link/javascript/pcfi-regras.test.js:241` — `assert.equal(..., 14)`. `link/dados.jsp:134` through `link/dados.jsp:148`. | ✅ PASS |

### P1: Quantidade inspecionada contra o pedido (PCFI-ST-21)

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| WHEN a inspeção mostra um item THEN o sistema SHALL informar a quantidade recebida nesta conferência como a quantidade inspecionada | The live phrase starts from `QTDRECEBIDA`. | `link/javascript/script.js:277` — `fraseRecebido(fmt(it.QTDRECEBIDA), fmt(it.QTDNEG), it.CODVOL)`. `link/javascript/pcfi-regras.test.js:215` asserts the received figure is the first quantity. The earlier `renderItens` at `link/javascript/script.js:251` has no `recebido-linha`; the declaration at line 267 wins. | ✅ PASS |
| WHEN a frase “Recebido na conferência” aparece THEN o sistema SHALL compará-la com `QTDNEG`, não com o pendente do cabeçalho | Second argument is `QTDNEG`. | `link/javascript/script.js:277` — second argument `fmt(it.QTDNEG)`. `link/javascript/pcfi-regras.js:118` places that argument after `de`. | ✅ PASS |
| WHEN o item tem pedido 320 PC, pendente 100 PC e recebidos 220 PC THEN a frase SHALL ser 220 PC de 320 PC. O cabeçalho continua Pedido 320 PC e Pendente 100 PC | Exact phrase `Recebido na conferência: 220 PC de 320 PC.` Header still prints Pedido from `QTDNEG` and Pendente from `QTDPENDENTE`. | `link/javascript/pcfi-regras.test.js:215` — `assert.equal(regras.fraseRecebido(220, 320, 'PC'), 'Recebido na conferência: 220 PC de 320 PC.')`. `link/javascript/script.js:282` — `Pedido: '+fmt(it.QTDNEG)+...Pendente: '+fmt(it.QTDPENDENTE)`. | ✅ PASS |

**Status**: ✅ All ACs covered — 19/19 matched the spec outcome. 0 spec-precision gaps.

Inspecionar on the grid is unchanged: `link/javascript/script.js:218` still shows it when `PODEQUAL==='S'` and some PCFI of the order is `AI`. It does not call `podeConferirGrade`.

---

## Discrimination Sensor

Scratch copies only, under the OS temp directory. The working tree was not edited. The temp tree was deleted. `git diff` on `pcfi-regras.js`, `pcfi-regras.test.js` and `script.js` was empty afterward.

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| 1 | `link/javascript/pcfi-regras.js:101` | `podeAbrirConferencia` counts only status `AI` as covering, so 16 received in `C` stays openable | ✅ Killed (46 pass, 2 fail) |
| 2 | `link/javascript/pcfi-regras.js:127` | `pendentePcfi` subtracts every quantity, including `CA` | ✅ Killed (47 pass, 1 fail) |
| 3 | `link/javascript/pcfi-regras.js:110` | `combinaStatus('SEM', ['C'])` returns true | ✅ Killed (47 pass, 1 fail) |
| 4 | `link/javascript/pcfi-regras.js:118` | `fraseRecebido(220, 320, 'PC')` uses 100 instead of 320 | ✅ Killed (47 pass, 1 fail) |

**Sensor depth**: lightweight (the four faults required for this slice)
**Result**: 4/4 killed — PASS ✅

---

## Interactive UAT Results (if performed)

Not performed. This pass is the spec check, the node gate, the sensor, and static UI evidence. The approved matrix has no DOM tests.

| # | Test | Result | Details |
| --- | --- | --- | --- |
| — | Manual Om walkthrough | ⏭️ Skip | Not part of this verifier pass |

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code | ✅ |
| Surgical changes | ✅ |
| No scope creep | ✅ |
| Matches patterns | ✅ |
| Spec-anchored outcome check (asserted values match spec) | ✅ |
| Per-layer Coverage Expectation met (domain 1:1 ACs; routes happy+edge+error) | ✅ Domain rules have unit assertions. Screen JavaScript and JSP are `none` in the matrix and match the spec in the live functions. |
| Every test maps to a spec requirement — no unclaimed tests | ✅ The 13 tests added in this range map to ST-18, ST-19, ST-20 and ST-21. |
| Documented guidelines followed: `AGENTS.md` (`node --check` for gadget JavaScript; UI review is manual on the Om) | ✅ |

---

## Edge Cases

- [x] WHEN a PCFI está `C` e a Entrada está Liberada total THEN Conferir não aparece. Qtd. pendente do pedido menos o entregue não reabre a conferência. `link/javascript/script.js:235`.
- [x] WHEN o filtro de status está em Todos THEN a grade não restringe por status. `CA` não é opção. `link/javascript/pcfi-regras.test.js:195`, `link/pcfi.jsp:60`.
- [x] WHEN a grade mostra as duas pendências THEN Qtd. pendente continua pedido menos entregue e Qtd. pendente PCFI é pedido menos o registrado, exceto `CA`. `link/dados.jsp:136`, `link/dados.jsp:138`.
- [x] WHEN a inspeção mostra “Recebido na conferência” THEN a segunda quantidade é a do pedido e a primeira é a desta conferência. `link/javascript/script.js:277`, `link/javascript/pcfi-regras.test.js:215`.

---

## Gate Check

- **Gate command**: `node --test link/javascript/pcfi-regras.test.js`; `node --check link/javascript/script.js`; `node --check link/javascript/pcfi-regras.js`
- **Result**: 48 passed, 0 failed, 0 skipped
- **Test count before feature**: 35 (`d72a7c3^`)
- **Test count after feature**: 48
- **Delta**: +13
- **Skipped tests**: none
- **Failures**: none
- **Zip**: `link/link.zip` uncompressed sizes match the working tree: `javascript/script.js` 82416, `javascript/pcfi-regras.js` 4549, `pcfi.jsp` 17209. `pcfi-regras.test.js` is not a member. `dados.jsp` 15142 and `css/style.css` 41506 also match.

---

## Fix Plans (if issues found)

None.

---

## Requirement Traceability Update

`spec.md` was not modified. Recommended status, left for the author:

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| PCFI-ST-18 | Executado em T17 e T21 | ✅ Verified |
| PCFI-ST-19 | Executado em T19, T24 e T25 | ✅ Verified |
| PCFI-ST-20 | Executado em T18, T22 e T23 | ✅ Verified |
| PCFI-ST-21 | Executado em T20 e T26 | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 19/19 ACs matched spec outcome
**Sensor**: 4/4 mutations killed
**Gate**: 48 passed, 0 failed

**What works**: A concluded PCFI that covers every line, and Entrada Liberada total, hide Conferir. `QTD_PENDENTE` does not decide that button. Cancelled quantity does not cover the line and does not reduce Qtd. pendente PCFI. The new column is `QTD_SALDO` with no floor. The Status select is Todos, SEM, AI, AT, C, N, stored on `pcfi-filtro-tela`, and applied together with the other panel filters and the phase button. The live inspection phrase compares `QTDRECEBIDA` with `QTDNEG`. The zip matches those sources and omits the test file.

**Issues found**: none

**Next steps**: none for this slice. `scripts/lessons.py` is not in the repo, so no lesson was recorded. A clean PASS has no lesson signal.

**Lessons**: not recorded. `scripts/lessons.py` does not exist. No surviving mutant, uncovered AC, spec-precision gap, or `SPEC_DEVIATION` to distill.
