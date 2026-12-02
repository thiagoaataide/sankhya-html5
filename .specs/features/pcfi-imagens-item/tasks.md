# Imagens do item da PCFI — Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user — do not proceed without it.**

---

**Design**: `.specs/features/pcfi-imagens-item/design.md`
**Status**: In Progress

T1, T3, T4, T5, T6, T7, T8 e T9 estão implementadas. T2 continua no dicionário do Om: importar `link/metadados/AD_PCFIIMG/metadata.xml`, abrir a grade somente leitura no item e remover `AD_PCFIITE.IMAGEM`.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec — confirm before Execute. Guidelines found: `AGENTS.md` (JavaScript do gadget validado com `node --check`; UI Sankhya revisada por `web-design-guidelines`). Não há `package.json` nem CI. O domínio da PCFI usa `node --test` em `link/javascript/pcfi-regras.test.js`. A tela não tem teste de DOM. `C:\projetos\GET_LINK` não tem runner Java.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio / regras de foto | unit | Todos os ramos de IMG-02, IMG-03, IMG-04 e IMG-05 que a tela decide; cada edge de divergência e de teto | `link/javascript/pcfi-regras.test.js` | `node --test link/javascript/pcfi-regras.test.js` |
| JavaScript de tela | none | `node --check`. Fluxos da spec no Om: conferência com uma foto, inspeção até 10, bloqueio, descarte | `link/javascript/script.js` | `node --check link/javascript/script.js` |
| Ação agendada e evento | none | Checklist da tarefa. GET_LINK não tem suíte | `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java` | Sem comando de teste |
| Metadado / dicionário | none | XML bem formado e aplicação manual no Om | `link/metadados/AD_PCFIIMG/metadata.xml` | Sem comando de teste |
| Pacote | none | Zip de deploy sem o teste | `link/link.zip` | Sem comando de teste |

## Parallelism Assessment

> Generated from codebase — confirm before Execute.

| Test Type | Parallel-Safe? | Isolation Model | Evidence |
| --- | --- | --- | --- |
| unit (`node --test`) | Yes | Processo local, sem banco e sem DOM | `link/javascript/pcfi-regras.test.js` |
| `node --check` | Yes | Só leitura de sintaxe | JS do gadget |
| Ação Java / metadado / zip | Yes | Sem suíte compartilhada | GET_LINK não tem teste; o zip é artefato |

## Gate Check Commands

> Generated from codebase — confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Tarefa de regra ou de `script.js` | `node --test link/javascript/pcfi-regras.test.js`; `node --check link/javascript/pcfi-regras.js`; `node --check link/javascript/script.js` |
| Full | Não há integração automatizada | O gate quick mais o checklist manual da ação, no Om |
| Build | Metadado, cópia Java, README ou pacote | O gate quick quando o JS já mudou; senão, revisão do arquivo da tarefa |

---

## Execution Plan

### Phase 1: Contrato e regras

T1, T3 e T7 não dependem entre si.

```
T1 [P]
T3 [P]
T7 [P]
```

### Phase 2: Dicionário, tela e ação

```
T1 ──→ T2 [P]
T1 ──→ T5 [P]
T3 ──→ T4 [P]
```

### Phase 3: Cópia, documentação e pacote

```
T5 ──→ T6 [P]
T4 ──→ T9 [P]
T4 ──→ T8 [P]
T5 ──→ T8
```

---

## Task Breakdown

### T1: Criar a instância AD_PCFIIMG

**What**: Gravar o XML importável de `AD_PCFIIMG` com a chave, a etapa, o blob e o `NUATTACH`.
**Where**: `link/metadados/AD_PCFIIMG/metadata.xml`
**Depends on**: None
**Reuses**: `link/metadata.xml`, `GET_LINK/docs/metadados/AD_TCSPRELIB/metadata.xml`
**Requirement**: IMG-01

**Tools**:

- MCP: NONE
- Skill: `encoding` (XML Sankhya em ISO-8859-1)

**Done when**:

- [ ] O arquivo é XML ISO-8859-1, `instance name="AD_PCFIIMG"`, `isUpdate="false"`, `sequenceType="M"`.
- [ ] A chave é `NUPCFI`, `SEQUENCIA`, `SEQIMAGEM`.
- [ ] `ETAPA` tem opções `C` Conferência e `I` Inspeção, obrigatória e pesquisável.
- [ ] `IMAGEM` é `dataType="B"` e `presentationType="I"`, obrigatória.
- [ ] `NUATTACH` é inteiro obrigatório.
- [ ] O arquivo não contém a instância `AD_PCFIITE`.

**Tests**: none
**Gate**: build

**Commit**: `feat(pcfi): descreve a tabela de imagens do item`

---

### T2: Ligar a grade somente leitura e remover IMAGEM

**What**: No dicionário já importado de `AD_PCFIITE`, relacionar `AD_PCFIIMG` só para consulta e remover o campo `IMAGEM`.
**Where**: Dicionário de `AD_PCFIITE` no Om de teste
**Depends on**: T1
**Reuses**: Relação de `AD_PCFICFG` para `AD_PCFICFGUSU` em `link/metadata.xml`
**Requirement**: IMG-01

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] A instância de T1 está importada.
- [ ] O item abre a grade de imagens sem botão de incluir, editar ou apagar.
- [ ] A coluna `ETAPA` filtra Conferência e Inspeção.
- [ ] `AD_PCFIITE.IMAGEM` não aparece mais.
- [ ] Nenhum XML parcial de `AD_PCFIITE` foi importado por cima da instância existente.

**Tests**: none
**Gate**: build

**Commit**: `feat(pcfi): aponta o item para a grade de imagens`

---

### T3: Fixar as regras de foto [P]

**What**: Acrescentar em `pcfi-regras.js` exigência, teto, descrição do anexo e descarte ao mudar a divergência, com um teste por resultado.
**Where**: `link/javascript/pcfi-regras.js`, `link/javascript/pcfi-regras.test.js`
**Depends on**: None
**Reuses**: `link/javascript/pcfi-regras.js`
**Requirement**: IMG-02, IMG-03, IMG-04, IMG-05

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] `fotoExigida` é verdadeira só para `E` e `A` com quantidade recebida maior que zero, e falsa para `Q`, `N` e quantidade zero.
- [ ] `podeAdicionarFoto` aceita a conferência com zero fotos e recusa a segunda; aceita a inspeção até 9 e recusa a partir de 10.
- [ ] `descricaoAnexo` devolve `Foto PCFI C` e `Foto PCFI I`.
- [ ] `fotosDepoisDaDivergencia` devolve a lista quando a foto continua exigida e devolve vazio quando deixa de ser.
- [ ] Nenhum teste já existente foi apagado.
- [ ] Gate: `node --test link/javascript/pcfi-regras.test.js` e `node --check link/javascript/pcfi-regras.js`.

**Tests**: unit
**Gate**: quick

**Commit**: `feat(pcfi): define quando o item exige foto`

---

### T4: Capturar e enviar as fotos na tela [P]

**What**: A conferência segue com uma foto e passa a enviar `Foto PCFI C`. A inspeção mostra câmera e anexo só em `E`/`A`, acumula até 10, descarta ao sair dessa divergência, bloqueia a conclusão sem foto e envia `Foto PCFI I` antes de mudar o status.
**Where**: `link/javascript/script.js`
**Depends on**: T3
**Reuses**: `anexarFotoItem`, modal de câmera, `pcfi-regras.js`
**Requirement**: IMG-02, IMG-03, IMG-04, IMG-05, IMG-06

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`, `web-design-guidelines`

**Done when**:

- [ ] A segunda captura da conferência substitui a primeira, e o salvamento chama o anexo com `Foto PCFI C`.
- [ ] A inspeção lista cada foto nova, aceita vários arquivos no input e recusa a 11ª com aviso.
- [ ] `Q`, `N` e quantidade zero não mostram captura.
- [ ] Sair de `E`/`A` limpa as fotos ainda não enviadas daquele item.
- [ ] Concluir a inspeção sem foto de um item `E` ou `A` recebido aponta o item e não salva.
- [ ] Remover uma foto da lista tira só ela.
- [ ] No ramo de inspeção, o upload ocorre antes da gravação de `STATUSPCFI`. Falha de upload não grava o status novo.
- [ ] Quantidade, lote, patrimônio e as regras de status não mudam.
- [ ] Botões têm nome acessível, o foco volta ao controle da foto depois da câmera, e a revisão de `web-design-guidelines` dos trechos alterados está aplicada.
- [ ] Gate: `node --check link/javascript/script.js` e `node --test link/javascript/pcfi-regras.test.js`.

**Tests**: none
**Gate**: quick

**Commit**: `feat(pcfi): captura varias fotos na inspecao`

---

### T5: Refazer a ação agendada [P]

**What**: Fazer `SincronizaImagemPcfiAgendada` inserir uma linha em `AD_PCFIIMG` por anexo, sem ler nem gravar `AD_PCFIITE.IMAGEM`.
**Where**: `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java`
**Depends on**: T1
**Reuses**: A própria classe: lote de 50, `FREPBASEFOLDER`, checagem de diretório e contadores
**Requirement**: IMG-07, IMG-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] O nome da classe e o pacote `AcoesAgendadas.PCFI` permanecem.
- [ ] A busca só traz descrição `Foto PCFI C` ou `Foto PCFI I`, com `CHAVEARQUIVO` preenchido.
- [ ] `NUATTACH` já gravado não gera outra linha.
- [ ] Arquivo ausente conta pendente, sem exceção e sem linha.
- [ ] Etapa `I` insere mais uma linha. Etapa `C` deixa uma única linha por item e marca o anexo perdedor como `Foto PCFI C substituída`.
- [ ] Uma falha não interrompe o lote. Sem `FREPBASEFOLDER`, a execução estoura e não marca anexos como copiados.
- [ ] O código não referencia `AD_PCFIITE.IMAGEM`.
- [ ] Checklist manual, sem runner: um anexo `C` e dois `I` do mesmo item viram três linhas; a segunda execução não duplica.

**Tests**: none
**Gate**: full

**Commit**: `feat(pcfi): copia o anexo para a tabela de imagens`

---

### T6: Igualar a cópia da ação no dashboard [P]

**What**: Deixar a cópia do dashboard igual à ação refeita no GET_LINK.
**Where**: `link/java/SincronizaImagemPcfiAgendada.java`
**Depends on**: T5
**Reuses**: `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java`
**Requirement**: IMG-07

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] O arquivo tem o mesmo comportamento da classe de T5: destino `AD_PCFIIMG`, sem `AD_PCFIITE.IMAGEM`.
- [ ] Não há regra nova só nesta cópia.

**Tests**: none
**Gate**: build

**Commit**: `feat(pcfi): alinha a copia local da acao de imagem`

---

### T7: Impedir o evento legado de gravar imagem [P]

**What**: Fazer `AtualizaImagemItemPcfi` retornar sem escrever blob.
**Where**: `link/java/AtualizaImagemItemPcfi.java`
**Depends on**: None
**Reuses**: A assinatura `EventoProgramavelJava` já implementada
**Requirement**: IMG-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] `afterInsert` e `afterUpdate` não leem arquivo e não chamam `prepareToUpdate`.
- [ ] O arquivo não referencia `IMAGEM`.
- [ ] A classe continua compilável como evento, para um cadastro antigo não quebrar por classe ausente.

**Tests**: none
**Gate**: build

**Commit**: `fix(pcfi): tira a gravacao de imagem do evento legado`

---

### T8: Atualizar o README da foto [P]

**What**: Trocar a seção de foto do README para a tabela nova e a ação refeita.
**Where**: `link/README.md`
**Depends on**: T4, T5
**Reuses**: A seção atual "Foto do item"
**Requirement**: IMG-07, IMG-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] O texto diz que o anexo usa `Foto PCFI C` ou `Foto PCFI I` e que a ação grava `AD_PCFIIMG`.
- [ ] O texto não instrui mais a preencher `AD_PCFIITE.IMAGEM` nem a cadastrar `AtualizaImagemItemPcfi`.

**Tests**: none
**Gate**: build

**Commit**: `docs(pcfi): documenta a foto na tabela do item`

---

### T9: Republicar o pacote do dashboard [P]

**What**: Recolocar no zip os membros de tela alterados.
**Where**: `link/link.zip`
**Depends on**: T4
**Reuses**: O empacotamento já usado em `link/link.zip`
**Requirement**: IMG-02, IMG-03, IMG-04, IMG-05

**Tools**:

- MCP: NONE
- Skill: `sankhya-html5`

**Done when**:

- [ ] O zip contém, na raiz, `javascript/script.js` e `javascript/pcfi-regras.js` nas versões novas.
- [ ] `pcfi-regras.test.js` não entra no zip.
- [ ] Os demais membros que o pacote já tinha e que não mudaram permanecem.

**Tests**: none
**Gate**: build

**Commit**: `feat(pcfi): publica o dashboard com fotos da inspecao`

---

## Parallel Execution Map

```
Phase 1:
  T1 [P]
  T3 [P]
  T7 [P]

Phase 2 (depois de T1 e T3):
  T2 [P]   depende de T1
  T4 [P]   depende de T3
  T5 [P]   depende de T1

Phase 3:
  T6 [P]   depende de T5
  T8 [P]   depende de T4 e T5
  T9 [P]   depende de T4
```

`[P]` é ordem livre dentro da fase. Não dispara um subagente por tarefa. São 3 fases: a execução é inline.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1: XML de AD_PCFIIMG | 1 arquivo | ✅ Granular |
| T2: Relação e queda de IMAGEM | 1 instância no dicionário | ✅ Granular |
| T3: Regras e testes | 1 módulo e a suíte dele | ✅ Granular |
| T4: Captura na tela | 1 arquivo, um fluxo de foto | ✅ Granular |
| T5: Ação agendada | 1 classe | ✅ Granular |
| T6: Cópia da ação | 1 arquivo | ✅ Granular |
| T7: Evento legado | 1 classe | ✅ Granular |
| T8: README | 1 arquivo | ✅ Granular |
| T9: Zip | 1 artefato | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| --- | --- | --- | --- |
| T1 | None | Phase 1, sem seta de entrada | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | None | Phase 1, sem seta de entrada | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T1 | T1 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | None | Phase 1, sem seta de entrada | ✅ Match |
| T8 | T4, T5 | T4 → T8 e T5 → T8 | ✅ Match |
| T9 | T4 | T4 → T9 | ✅ Match |

T2, T4 e T5 não dependem uns dos outros. T6, T8 e T9 não dependem uns dos outros.

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1: Criar a instância AD_PCFIIMG | Metadado / dicionário | none | none | ✅ OK |
| T2: Ligar a grade e remover IMAGEM | Metadado / dicionário | none | none | ✅ OK |
| T3: Fixar as regras de foto | Domínio / regras de foto | unit | unit | ✅ OK |
| T4: Capturar e enviar as fotos | JavaScript de tela | none | none | ✅ OK |
| T5: Refazer a ação agendada | Ação agendada e evento | none | none | ✅ OK |
| T6: Igualar a cópia da ação | Ação agendada e evento | none | none | ✅ OK |
| T7: Impedir o evento legado | Ação agendada e evento | none | none | ✅ OK |
| T8: Atualizar o README | Pacote / doc | none | none | ✅ OK |
| T9: Republicar o pacote | Pacote | none | none | ✅ OK |
