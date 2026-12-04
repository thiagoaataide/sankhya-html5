# Memória — Apuração de Faturas (HTML5)

Vigente em 2026-10-19. Este arquivo concentra o estado, as decisões e o
contrato operacional do gadget. O add-on
`C:\projetos\facilita-apuracao-fatura-addon` fica descontinuado por ora.
As specs antigas desse repositório e o ADR da fachada
`ApuracaoDashboardSP` permanecem só como histórico.

## Onde vive cada coisa

| Peça | Onde |
|------|------|
| Gadget | `facilita/apuracao-faturas/` |
| Rotinas Java | `C:\projetos\GET_FACILITA`, pacote `Acoes.apuracao` |
| Regra de negócio | `C:\projetos\facilitatelecom_legado\facilitatelecoment` |
| Add-on Studio | Descontinuado por ora. Não é o caminho do gadget. |

O gadget chama `ActionButtonsSP.executeJava` pela função `acionarBotaoJava`.
Um parâmetro só vai pelo `ServiceProxy`. A gravação é JAPE na instância
`bhApuracao`, para o evento da entidade enxergar `CONFIRMADO`.

## Botões de ação

| ID | Nome | Classe | Parâmetro |
|----|------|--------|-----------|
| 77 | Alterar vencimento e valor | `Acoes.apuracao.AtualizarValorVencimento` | `NUAPURACAO`, `VALOR`, `DTVENC` |
| 78 | Obter tarefa | `Acoes.apuracao.ObterTarefaPendente` | `NUAPURACAO` |
| 79 | Confirmar / nova auditoria | `Acoes.apuracao.ConfirmarApuracao` | `NUAPURACAO` |

IDs no gadget: `tdb_partida.jsp`, objeto `FACILITA_APURACAO_FACADE`.

## Confirmar e nova auditoria

Um botão só. O texto muda com `CONFIRMADO`.

- Aberto e com valor preenchido no banco (`VALOR` não nulo): grava `CONFIRMADO = S`.
  **Valor zero (0,00) e valor negativo (`-50,00`) contam como preenchidos** — distintos de `VALOR` nulo.
  Sem valor (nulo): "Para confirmar uma conta o campo valor deve ser preenchido."
- Confirmado e usuário com `TSIUSU.BH_NOVAAUDIT = S`: limpa `IDINSTPRN`, `CONFIRMADO`, `AUDITORIAFINALIZADA`, `EMAILENVIADO` e `FATURAMENTOLIBERADO`.
- Confirmado sem a flag: "Usuário não possui permissão para solicitar nova auditoria."

O `S` em `CONFIRMADO` dispara o fluxo no evento já existente da entidade.

## Abrir tarefa

Duplo clique na grade e o botão Abrir tarefa chamam o botão 78. A rotina devolve o `IDINSTTAR` pendente (`MIN` em `TWFITAR` com `DHCONCLUSAO` nulo). O gadget abre `br.com.sankhya.workflow.listatarefa` com o `IDINSTPRN` da linha. Sem tarefa, o aviso é "Nenhuma tarefa pendente para a apuração." O prefixo "Regra Personalizada" não aparece para o usuário.

## Faixa de detalhe (layout v3, 2026-10-19)

Decisão de 2026-10-01 mantida: a grade já mostra conta, contrato, referência, valor, vencimento, estado e anexo; o detalhe não repete isso.

**Layout:** `.workbench__top` = `work-toolbar` + `.workbench-detail` (faixa horizontal com zonas: identidade/ações · editável · anexo · operadora). Grade `.workbench__list` em largura total abaixo. Hero fora do workbench.

## Editar valor e vencimento (botão 77)

Formulário **Dados editáveis** na faixa de detalhe → **Salvar alterações** chama
`AtualizarValorVencimento` com `NUAPURACAO`, `VALOR` e/ou `DTVENC`.

| Regra | Onde |
| --- | --- |
| Valor numérico finito, **incluindo 0,00 e negativo (`-50,00`)** | Gadget e `AtualizarValorVencimento` desde A25 (2026-12-04). Zero continua válido desde A9. Texto que não é número é recusado |
| Informar ao menos valor ou vencimento | Java e `updateSelectedApuracao` em `script.js` |
| Exibir zero no campo | `valorRaw` em `readDetail` + `formatValorForInput`; não usar truthiness em `0` |
| Payload | `VALOR` enviado só se o campo mudou; vazio explícito (`""`) grava **nulo** no banco (botão 77 atualizado) |
| Valor nulo | Limpar o valor e salvar grava **nulo** em `BH_FACAPU.VALOR` via `prepareToUpdate().set("VALOR", null)` em `AtualizarValorVencimento` (republicar jar `GET_FACILITA`). O gadget envia `VALOR=""` e `LIMPARVALOR=S`. **Não** usar `ctx.getQuery().update()` no botão 77 — a rotina é Java pura, sem SQL no cadastro do botão; isso gera "Parâmetro IN ou OUT ausente do índice:: 1". Texto sem dígito não gera "Valor invalido." Distinto de `0,00` |
| Colar valor | `Ctrl+V` lê o texto da fatura antes do campo numérico. `1.574,33` e `R$ 1.574,33` viram `1574.33`. `-50,00` permanece negativo. O ponto é milhar e a vírgula é decimal quando os dois aparecem |
| Vencimento em qualquer estado | `DTVENC` grava com a apuração Pendente, Confirmada, com auditoria finalizada, faturamento liberado ou e-mail enviado. O gadget e `AtualizarValorVencimento` não consultam esses campos para recusar a data (2026-11-10) |

**Histórico do bug (A9):** o HTML5 tratava `0` como vazio (`detail.valor ? …`,
`setInputValue` com `value \|\| ""`) e a validação client-side impedia salvar
quando o campo parecia vazio mesmo com intenção de gravar zero. Correção só no
`javascript/script.js`; o jar do GET_FACILITA não mudou para este pedido.

Rastreio: task **A9** em
`.specs/features/facilita-apuracao-faturas-ajustes/tasks.md`.

## Coluna “Nome da conta na operadora” (grade)

Coluna **Nome da conta na operadora** na grade: `BH_FACCON.AD_NOMECONTAOPER`
(projeção `CTA.AD_NOMECONTAOPER AS NOMECONTAOPERADORA` em `dados.jsp`; coluna
`nomeContaOperadora` em `script.js`). Alinha ao Painel de Contas
(`AD_NOMECONTAOPER`). Não confundir com `IDENTIFICADOR`, `NOMEPARC` da
operadora nem com `BH_FACLGO.LOGIN`.

Login de acesso à operadora no detalhe continua em `BH_FACLGO` (`LGO.LOGIN AS
ACESSO_LOGIN`), join:

```sql
LEFT JOIN BH_FACLGO LGO
  ON LGO.CODPARC = CTA.CODPARCGESTOR
 AND LGO.CODCONTATO = CTA.CODCONTATOGESTOR
 AND LGO.CODOPERADORA = CTA.OPERADORA
```

Rastreio: task **A10** em
`.specs/features/facilita-apuracao-faturas-ajustes/tasks.md`.

## Dados anexo (modal)

Botão **Dados anexo** na faixa secundária do painel (ao lado de **Ver anexo**).
Abre modal somente leitura; não altera altura do aside.

| Item | Valor |
| --- | --- |
| Leitura | `anexos_payload.jsp` (`snk:query`) |
| Tabela | `TSIANX` (`AnexoSistema`) |
| Filtro | `NOMEINSTANCIA = 'bhApuracao'`, `PKREGISTRO = '{NUAPURACAO}_bhApuracao'` |
| Ordem | `DHCAD DESC` |
| Usuários | `TSIUSU` em `CODUSU` e `CODUSUALT` |
| Abrir arquivo | **Ver anexo** abre `/facilitatelecom/visualizadorArquivos.facilita?nuApuracao=` numa aba nova. O servlet acrescenta `mgeSession` e `chaveArquivo` e o PDF.js mostra o documento. **Baixar**, no modal, continua com `forcarDownload=S` em `/mge/visualizadorArquivos.mge`. |

Colunas no modal: tipo (`BH_TIPO`), descrição, arquivo, inclusão/alteração
(código + nome), datas, **Visível** e **Acesso** via `TDDOPC.OPCAO` (join por
`TDDCAM.NOMETAB = 'TSIANX'` e `NOMECAMPO` `TIPOAPRES` / `TIPOACESSO`; fallback
para o código `VALOR` se não houver opção).

Rastreio: tasks **A11–A14** e
`facilita-apuracao-faturas-ajustes/design-a11-dados-anexo.md`.

## Visual

Paleta alinhada ao site da GET (`#0473e3`, fundo `#f3f6fa`, texto `#1c1c1c`).
O selo "Powered by" com `css/logo-get.png` fica fixo no canto inferior direito. A logo vai na pasta do CSS para entrar no pacote do gadget.

## Fora deste caminho

- Sem Service Provider novo no GET_FACILITA.
- Ver anexo abre `/facilitatelecom/visualizadorArquivos.facilita?nuApuracao=` numa aba nova e o PDF aparece no visualizador. O download fica só no modal Dados anexo.
- Consulta da grade continua na JSP do gadget. O deep link `NUAPURACAO` (prompt ou hash) segue filtrando a grade.

## Preferências por usuário

Documento JSON (`version`, `savedAt`, `server`, `client`, `grid`, `layouts`) gravado em:

| Camada | Onde |
| --- | --- |
| Servidor | `AD_APURACAOCONF.CONF` (CLOB), PK `CODUSU` — `CRUDServiceProvider.saveRecord` |
| Cache | `localStorage` — `facilita-apuracao-faturas:user-prefs:v1:{CODUSU}` |

Leitura na abertura: `prefs_payload.jsp` (`snk:query` com `STP_GET_CODUSULOGADO()`, fallback `${CODUSU_LOG}`).
Upsert: insert sem `key` (só `CONF`) quando a linha não existe; update com `key.CODUSU` quando existe. Se o insert esbarrar em `PK_AD_APURACAOCONF`, o gadget repete como update. `DHALTER`/`CODUSU`
por expressão no dicionário. A linha conta como existente mesmo com `CONF` nulo.

**Precedência:** filtros `P_*` na toolbar (e `sessionStorage` da sessão) **sempre
prevalecem** sobre o bloco `server` do JSON/`CONF`. O remoto restaura sobretudo
`grid` e `client`; se o JSON tiver `server` diferente da tela, o gadget **grava**
o JSON atualizado. **Aplicar** recarrega a grade via `dados.jsp` (sem reload da
moldura). Debounce ~1,5 s + flush ao sair. O bloco `grid` guarda colunas
visíveis (`columns`), ordem (`order`), pin (`pinned`) e larguras (`widths`,
px por coluna). Ver `design-a16-preferencias-usuario.md`.

**Layouts nomeados** (`layouts` no mesmo `CONF`, sem coluna nova). Cada item: `id`, `name` (até 48 caracteres), `padrao` (um só) e `grid` com colunas, ordem, larguras, pin e ordenação. Não inclui mês, filtros, pesquisa, página nem registros por página. O botão **Layout**, ao lado de **Colunas**, lista as visões, aplica uma e marca o padrão. Salvar com o mesmo nome atualiza a grade daquele item. O primeiro layout salvo nasce como padrão. Na abertura, se houver padrão, ele cobre o `grid` automático; sem padrão, a grade segue o `grid` de hoje. O snapshot automático copia `layouts` — não recria a lista a partir da tela. Republicar o zip para o botão e o `prefs_payload.jsp` irem juntos.

## Parâmetros da consulta (servidor)

`P_REFERENCIA`, `P_SOMENTE_PENDENTES` e `P_POSSUI_ANEXO` ficam na faixa
`work-toolbar` do gadget (não no painel lateral do componente). O
`tdb_dashboard.xml` não declara mais `prompt-parameters` (republicar para sumir
o painel lateral). A moldura GWT ainda renderiza `VCompactBar` (hover abre faixa
de parâmetros); task **A15** carrega `sankhya-parameter-drawer-guard.js`, que
injeta CSS no `parent` e colapsa `.VCompactBar` (experimental; ver tasks A15).
**Aplicar** atualiza só `P_*` na URL atual do componente,
preservando os demais parâmetros do `html5component`; **Atualizar** mantém a
consulta vigente.

## Ajustes pós-entrega

Correções e refinamentos incrementais após a apresentação ficam na feature
`.specs/features/facilita-apuracao-faturas-ajustes/` (`spec.md`, `tasks.md`).
Cada pedido do solicitante entra como task **A*n*** nesse `tasks.md`.

## Aprendizado — Ver anexo vs baixar (2026-11-07, homologado)

| O quê | Contrato |
| --- | --- |
| **Ver anexo** | Só `window.open("/facilitatelecom/visualizadorArquivos.facilita?nuApuracao={NUAPURACAO}", "_blank")`. O servlet Facilita injeta `mgeSession` e `chaveArquivo` (`ZIPANEXO…`) e o PDF.js renderiza na aba (mesmo padrão do legado). |
| **Baixar** (modal Dados anexo) | `AnexoSistemaSP.baixar` → chave de sessão → `/mge/visualizadorArquivos.mge?chaveArquivo=…&forcarDownload=S` (dispara download; não serve como substituto do Ver anexo). |
| **Evitar no Ver anexo** | Não abrir direto `/mge/visualizadorArquivos.mge` com `hidemail=S` (caixa Salvar) nem reutilizar o fluxo do botão Baixar. |
| **Preferências (`AD_APURACAOCONF`)** | Ao abrir nova aba, `visibilitychange` gravava com insert e gerava `ORA-00001` em `PK_AD_APURACAOCONF`. Mitigação: pausa de flush ~4 s no clique do Ver anexo; upsert com fallback insert→update; `prefs_payload.jsp` marca `exists` pela linha, não pelo CLOB legível. |
| **Deep link `NUAPURACAO`** | Inalterado (prompt/`#app/…`); não misturar com o fluxo do visualizador. |

Referência UAT: apuração `195212725` — visualizador com boleto em tela; republicar `apuracao-faturas.zip` antes de testar.

## Estado da ficha (SPA, 2026-11-10)

A ficha da apuração selecionada permanece na tela. Anexo e dados editáveis são rascunhos independentes. O baseline do rascunho fica em `editBaseline` (`nuapuracao`, `dtvenc`, `valor`) e só muda quando o detalhe é carregado de novo.

| Ação | O que acontece |
| --- | --- |
| **Enviar anexo** | Associa o arquivo, marca `possuiAnexo` na linha e avisa "Anexo enviado." no próprio bloco. Não recarrega a ficha e não chama `reloadAfterAction`. Vencimento e valor digitados permanecem. |
| **Rascunho** | Enquanto vencimento ou valor diferem do baseline, a ficha mostra "Alterações não salvas". O rascunho dura até **Salvar alterações** ou até trocar de apuração. Clicar de novo na mesma linha não recarrega o detalhe. |
| **Trocar de apuração** | Se o rascunho está sujo, o diálogo pede confirmação. **Continuar editando** devolve o foco ao campo. **Descartar e trocar** carrega a outra apuração. Escape e clique fora cancelam. |
| **Salvar alterações** | Continua gravando vencimento e valor e, no sucesso, atualiza a lista. Aí o baseline passa a ser o valor do servidor. |
| **Sair da página** | `beforeunload` avisa se ainda há rascunho. |

O diálogo de sucesso que recarrega a ficha fica só para operações que de fato gravaram valor, vencimento, confirmação ou nova auditoria.

## Consultores na grade (2026-11-10)

Duas colunas novas, apelido em `TGFVEN`, sem esconder a apuração quando o vendedor não existe (`LEFT JOIN`).

| Coluna | Origem |
| --- | --- |
| Consultor de Autorização (`consultor`) | `TGFVEN.APELIDO` em `CTR.BH_CODASSESSOR` |
| Consultor de Relacionamento (`consultorRel`) | `TGFVEN.APELIDO` em `CTR.AD_CODASSESSOR` |

A coluna antiga **Consultor** (`apelidoVend`) continua em `CTR.CODVEND` e não é essas duas.

## Célula da grade (2026-11-11)

Clicar uma célula seleciona a apuração e deixa essa célula em evidência (borda azul). `Ctrl+C` copia o texto visível da célula, no mesmo formato da grade. O atalho não interfere quando o foco está num campo ou quando já há texto selecionado. Arrastar o mouse não troca a linha, para não apagar a seleção nativa no meio do gesto.
