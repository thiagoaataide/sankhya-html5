# PCFI — refatoração Design

**Spec**: `.specs/features/pcfi-refatoracao/spec.md`
**Status**: Approved

Regra de escopo, confirmada em 01/12/2026: o que a spec não nomeou permanece.
Foto, lote, patrimônio, prioridade, entrega parcial, série obrigatória no
recebimento, quantidade inteira, filtros, histórico em `OBSERVACAO` e o resto
do comportamento atual não entram nesta refatoração.

---

## Architecture Overview

O gadget `link/` continua sendo a aplicação. Não entra rotina Java nem SP novo.
Isso segue a decisão ativa do projeto: o HTML5 grava com
`CRUDServiceProvider.saveRecord`.

As regras que decidem status, saldo, escolha da inspeção, rótulo do item e
trava ficam em funções puras, sem DOM. O `script.js` só chama essas
funções, monta a tela e grava. A consulta em `dados.jsp` passa a ler o domínio
novo (`AI`, `AT`, `C`, `N`, `CA`) e deixa de selecionar `STATUSQUAL`,
`STATUSFISCAL` e `RESULTADOPCFI`.

A tela que trata `AT` (aprovar ou liberar o item, com campo ainda não
planejado) não é desenhada aqui. Esta entrega grava `AT` e mostra o rótulo.
O botão de aprovar sai.

```mermaid
graph TD
    A[Grade da OC] -->|Conferir| B[Recebimento]
    A -->|Uma PCFI AI| C[Inspeção]
    A -->|Duas ou mais AI| D[Lista só das AI]
    D --> C
    B -->|Finalizar| E[saveRecord AD_PCFI AI]
    C -->|Concluir| F[saveRecord cabeçalho AT ou C e STATUSITEM L ou P]
    C -->|Negar| G[saveRecord STATUSPCFI N]
    B -->|Fechar sem concluir| H[Nada gravado e trava liberada]
    C -->|Fechar sem concluir| I[PCFI continua AI e trava liberada]
    J[pcfi-regras.js] --> B
    J --> C
    J --> A
    K[AD_PCFILOCK] --> B
    K --> C
```

### Abordagem escolhida

Três caminhos cobrem o mesmo escopo. O escolhido é o primeiro.

| Caminho | O que faz | Por que ficou de fora ou entrou |
| --- | --- | --- |
| A. Gadget atual + módulo puro + trava por `saveRecord` | Muda consulta, gravação e telas no `link/`. Regras testáveis no Node. Trava numa tabela que o dicionário passa a ter. | Escolhido. Cabe no repositório e na decisão de não criar SP. |
| B. Tudo dentro de `script.js`, sem teste de regra | Mesma UI, sem extrair função. | A maior parte desta feature é tabela de decisão. Sem função pura, o gate fica só em `node --check` e no Om. |
| C. Rotina Java transacional para gravar PCFI e trava | Um serviço segura cabeçalho, itens e trava. | Foge da decisão ativa de gravar o gadget por `saveRecord`, e o Java não mora neste repositório. |

A gravação continua em passos separados (`AD_PCFI`, depois `AD_PCFIITE`). Não há
transação única hoje, e esta feature não cria uma.

### Trava

A trava precisa ser vista por outro usuário. Memória do browser não serve.

Tabela nova, criada por Thiago no dicionário antes da tarefa da trava:
`AD_PCFILOCK`.

| Coluna | Papel |
| --- | --- |
| `NULOC` | PK automática |
| `NUNOTAOC` | OC da conferência |
| `ETAPA` | `CONF` ou `INSP` |
| `NUPCFI` | Obrigatório em `INSP`. Vazio em `CONF` |
| `CODUSU` | Quem está editando |

- Conferência: uma trava por OC (`ETAPA = CONF`).
- Inspeção: uma trava por PCFI (`ETAPA = INSP`). Duas PCFIs `AI` da mesma OC
  podem ser inspecionadas por pessoas diferentes. A spec fecha o caso da mesma
  PCFI aberta duas vezes.
- O mesmo `CODUSU` reentra na própria trava.
- Fechar sem concluir, concluir com sucesso ou `beforeunload` apaga a linha.
- Não há prazo nem renovação. A spec não definiu o que fazer se a aba morrer
  com a trava ainda gravada. Isso fica de fora.
- Conferência sem concluir não insere `AD_PCFI`.
- Inspeção sem concluir não altera `STATUSPCFI`.

### Saldo e pendente

Pendente do item na tela = `QTDNEG` da linha do pedido menos a soma de
`QTDRECEBIDA` das PCFIs salvas daquela linha, exceto `CA`. Pode ficar
negativo. A quantidade ainda não salva não entra. `N` entra. A tela não
recusa quantidade recebida maior que o pedido.

A fórmula atual também desconta `QTDENTREGUE` e corta em zero. As duas coisas
saem. O pedido menos a PCFI é a regra da spec.

### Grade

- **Qtd. Itens**: quantidade de linhas pendentes da OC. Cada linha de `TGFITE`
  já é produto + controle.
- **Qtd.**: soma de `QTDNEG` dessas linhas.
- **Qtd. pendente** permanece.
- Conferir abre o recebimento direto. Não abre “PCFIs da OC”.
- Se a OC também tem PCFI em `AI` e o usuário pode inspecionar, a linha mostra
  os dois botões.
- Uma `AI`: Inspecionar abre direto. Duas ou mais: lista só essas. Conferir
  não aparece nessa lista.
- Sem PCFI salva fora de `CA`, o rótulo do dashboard é Aguardando Conferência.
  Esse texto não vem de `TDDOPC`.
- Com PCFI salva, o rótulo do status vem de `TDDOPC`. Se a OC tiver mais de
  um status, a pílula usa o trabalho aberto: `AT` se houver algum, senão `AI`
  se houver algum, senão `N` se não houver `C`, senão `C`.
- Marca **PCFI ativa** na grade, no recebimento, na lista de inspeção e na
  inspeção quando existe registro salvo com status diferente de `CA`.

### Inspeção

- Embalagem: Íntegra `I`, Avariada `A`, Não Aplica `NA`. Ao abrir, `NA`.
- Divergência diferente de `N` exige observação do item preenchida.
- Item com quantidade recebida: `DIVERGENCIA = N` grava `STATUSITEM = L`;
  `E`, `Q` ou `A` gravam `P`. Item sem quantidade não grava `STATUSITEM`.
- Algum item recebido com divergência diferente de `N`: cabeçalho `AT`.
  Nenhum: cabeçalho `C`.
- Negar a PCFI grava `N` no cabeçalho. Os itens recebidos continuam `L` ou `P`.
- Série e observação da conferência aparecem e ficam somente leitura.
- Item com controle: `código — descrição | Controle: valor`. Sem controle:
  só código e descrição.
- O checkbox muda o texto para **Matéria-prima com Lote**. O campo continua
  `MATERIAPRIMA`.

### O que esta entrega não grava

`STATUSQUAL`, `STATUSFISCAL`, `RESULTADOPCFI`. O modal fiscal deixa de gravar.
A etapa `APROV` deixa de abrir. `decidirFiscal` deixa de ser chamado.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Componente | Onde | Como usar |
| --- | --- | --- |
| `apiSave` | `link/javascript/script.js` | Mesma gravação. Campo vazio já é omitido. Não mandar os três campos descartados. |
| `prepararItens`, `mostrarConferencia`, `renderItens` | `link/javascript/script.js` | Ajustar padrão, rótulos e leitura. Não recriar o formulário. |
| `usaControle`, `textoControle`, `controlePreferido` | `link/javascript/script.js` | O campo `CONTROLE` já existe. Esta feature só usa o valor no texto do item. |
| `partirObservacao` / `anexarHistorico` | `link/javascript/script.js` | O histórico `[[PCFI]]` permanece. A linha do histórico passa a citar `AT` ou `C`, não `A`. |
| `pcfiPedidos` e demais `snk:query` | `link/dados.jsp` | Trocar códigos e a conta do pendente. Manter filtro de CR, TOP e usuário. |
| `TDDOPC` de `STATUSPCFI` | `link/dados.jsp` e `consultarDicionario` | Rótulo de PCFI salva. Aguardando Conferência continua texto fixo do dashboard. |
| Pacote `link/link.zip` | raiz dos membros | Atualizar no fim, como no deploy atual. |

### Integration Points

| Sistema | Método |
| --- | --- |
| `CRUDServiceProvider.saveRecord` | Insert/update de `AD_PCFI`, `AD_PCFIITE` e `AD_PCFILOCK`. Delete da trava pelo mesmo serviço. |
| `DbExplorerSP.executeQuery` | Já carrega rótulos de `TDDOPC` se o dataset não bastar. |
| Anexo do Sistema | Foto do item permanece. Fora do desenho desta feature, salvo não quebrar o `pkRegistroItem`. |
| Dicionário Sankhya | Pré-requisito humano, não tarefa de código. Ver abaixo. |

### Pré-requisito no dicionário

Antes de executar as tarefas que gravam:

- `EMBALAGEM`: opção `NA`, rótulo Não Aplica.
- `STATUSPCFI`: sem `AC`. Permanecem `AI`, `AT`, `C`, `N`, `CA`.
- `STATUSITEM`: só `L` e `P`. Se o dicionário divergir, a implementação para.
- `AD_PCFILOCK` com as colunas da seção Trava.

As colunas `STATUSQUAL`, `STATUSFISCAL` e `RESULTADOPCFI` ficam na tabela até
o componente parar de citá-las. Esta entrega para de lê-las e de gravá-las.
Não as apaga.

---

## Components

### Regras puras

- **Purpose**: Decidir status, pendente, lista de inspeção, texto do item e se a trava ainda vale.
- **Location**: `link/javascript/pcfi-regras.js`
- **Interfaces**:
  - `statusAposInspecao(itens): 'AT' | 'C'` — `AT` se algum item com quantidade e divergência diferente de `N`.
  - `statusItem(divergencia): 'L' | 'P'` — `N` vira `L`; qualquer outro valor vira `P`.
  - `gravaStatusItem(qtdRecebida): boolean` — falso quando a quantidade é zero.
  - `pendenteLinha(qtdPedido, qtdPcfi): number` — pedido menos PCFI, sem cortar em zero.
  - `entraNoSaldo(statusPcfi): boolean` — falso só para `CA`.
  - `pcfiAtiva(statusPcfi): boolean` — verdadeiro para qualquer status salvo diferente de `CA`.
  - `escolhaInspecao(pcfisAi): { modo: 'direto' | 'lista', itens }` — um registro abre direto; dois ou mais devolvem a lista.
  - `divergenciaExigeObservacao(divergencia, observacao): boolean`
  - `embalagemInicial(): 'NA'`
  - `rotuloItem(codigo, descricao, controle): string` — sufixo `| Controle: valor` só com controle preenchido.
  - `payloadSemCamposDescartados(campos): object` — remove `STATUSQUAL`, `STATUSFISCAL`, `RESULTADOPCFI`.
  - `travaVigente(trava, codUsu): 'livre' | 'minha' | 'ocupada'` — livre se vazia; minha se o mesmo usuário; ocupada se a linha for de outro usuário.
- **Dependencies**: nenhuma de DOM, JSP ou Sankhya.
- **Reuses**: os códigos já confirmados na spec.

### Consulta

- **Purpose**: Entregar à página o domínio novo, as quantidades da grade e as travas abertas.
- **Location**: `link/dados.jsp`
- **Interfaces**: colunas já consumidas pelo dataset, mais `QTD_TOTAL` e o dataset de `AD_PCFILOCK`. `STATUSITEM` na consulta dos itens registrados. Sem `STATUSQUAL` e `STATUSFISCAL`.
- **Dependencies**: tabelas `AD_PCFI`, `AD_PCFIITE`, `AD_PCFILOCK`, `TGFITE`.
- **Reuses**: o `OUTER APPLY` atual de quantidade e de status da OC.

### Dataset e casca

- **Purpose**: Publicar os campos novos no HTML e acomodar as duas colunas e a lista de inspeção.
- **Location**: `link/pcfi.jsp`
- **Interfaces**: `data-*` lidos em `carregarPedidos` / carga inicial. Cabeçalhos **Qtd. Itens** e **Qtd.**
- **Dependencies**: atributos produzidos por `dados.jsp`.
- **Reuses**: o padrão `span.data-*` já usado.

### Tela e gravação

- **Purpose**: Abrir a etapa certa, mostrar os campos e gravar só o domínio novo.
- **Location**: `link/javascript/script.js`
- **Interfaces**:
  - Conferir na grade chama a abertura de recebimento, não `abrirPedido`.
  - Inspecionar chama `escolhaInspecao`.
  - `salvar` grava `AI` no recebimento e `AT`, `C` ou `N` na inspeção.
  - Item recebido grava `STATUSITEM` `L` ou `P`.
- **Dependencies**: `pcfi-regras.js`, datasets do JSP, `apiSave`.
- **Reuses**: validação contextual, histórico, foto, lote e patrimônio.

### Trava na tela

- **Purpose**: Impedir a segunda edição e soltar a etapa ao sair.
- **Location**: `link/javascript/script.js`, consulta em `link/dados.jsp`
- **Interfaces**:
  - `ocuparTrava(etapa, oc, nupcfi)` antes de mostrar a tela.
  - `liberarTrava()` em voltar, cancelar, salvar com sucesso e `beforeunload`.
- **Dependencies**: `AD_PCFILOCK`, `travaVigente`.
- **Reuses**: `apiSave`.

---

## Data Models

### Cabeçalho gravado nesta entrega

```typescript
interface PcfiCabecalho {
  NUPCFI: number
  NUNOTAOC: number
  NUMNOTANF: string
  NUMSERIE: string
  STATUSPCFI: 'AI' | 'AT' | 'C' | 'N' | 'CA'
  OBSERVACAO: string
  PRIORIDADE: 'S' | 'N'
  ENTREGAPARCIAL: 'S' | 'N'
}
```

`STATUSQUAL`, `STATUSFISCAL` e `RESULTADOPCFI` não entram no objeto enviado.

### Item gravado na inspeção

```typescript
interface PcfiItemInspecao {
  NUPCFI: number
  SEQUENCIA: number
  CONTROLE: string
  DIVERGENCIA: 'N' | 'E' | 'Q' | 'A'
  STATUSITEM?: 'L' | 'P'
  EMBALAGEM: 'NA' | 'I' | 'A'
  OBSERVACAO: string
  IMPROPRIO: 'S' | 'N'
  QTDIMPROPRIA: number
  MATERIAPRIMA: 'S' | 'N'
  BEM: 'S' | 'N'
}
```

`STATUSITEM` só existe quando `QTDRECEBIDA > 0`.

### Trava

```typescript
interface PcfiTrava {
  NULOC: number
  NUNOTAOC: number
  ETAPA: 'CONF' | 'INSP'
  NUPCFI?: number
  CODUSU: number
}
```

**Relationships**: uma OC tem várias PCFIs. Uma PCFI tem vários itens. Uma
trava de conferência aponta para a OC. Uma trava de inspeção aponta para uma
PCFI.

---

## Error Handling Strategy

| Situação | Tratamento | O que o usuário vê |
| --- | --- | --- |
| Trava de outro usuário ainda vigente | Não abre a tela | Aviso de que a etapa está em edição |
| `saveRecord` falha no meio | O fluxo atual avisa para consultar a PCFI antes de tentar de novo | Toast de falha. A trava cai quando a tela fecha |
| `STATUSITEM` no dicionário diferente de `L` e `P` | A tarefa de gravação para | Não grava um código fora do domínio |
| Opção `NA` ausente | A inspeção não pode abrir com padrão inválido | Aviso para criar a opção. Não troca o padrão para Íntegra em silêncio |
| Fechar aba sem `beforeunload` | A linha de trava permanece | Fora desta entrega. A spec não definiu prazo |
| Quantidade maior que o pedido | Grava | O pendente pode aparecer negativo |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| `script.js` concentra render, validação e gravação em poucas funções longas | `link/javascript/script.js` | Um ajuste de status quebra navegação ou foto | As decisões novas passam por `pcfi-regras.js`. O `script.js` só troca a chamada. Tarefas sequenciais nesse arquivo. |
| Duas funções `validar` e duas `renderItens`; a segunda declaração vence | `link/javascript/script.js` | Editar a cópia morta não muda a tela | As tarefas editam a função viva, a que fica por último. A cópia morta não é apagada nesta feature. |
| Gravação sem transação | `salvar` em `script.js` | Cabeçalho `AI` pode nascer sem item se o segundo `saveRecord` falhar | Mantém o aviso atual. Não inventa SP. |
| `QTD_SALDO` hoje soma entrega do Sankhya e corta em zero | `link/dados.jsp` por volta da conta `QTD_SALDO` | O pendente da tela mente em relação à spec | A consulta passa a usar pedido menos PCFI, sem piso. O teste da função pura cobre o negativo. |
| Trava depende de tabela que ainda não existe | Dicionário | A tarefa da trava não tem onde gravar | Pré-requisito explícito. A tarefa não improvisa coluna em `AD_PCFI`. |
| `beforeunload` é pouco confiável | Browser | Trava órfã se a aba morrer | Fora do combinado. Sem prazo automático. |
| Não há como abrir o Om neste repositório | `link/pcfi.jsp` | UI sem prova automática | Gate de UI é `node --check` mais UAT manual. As regras têm `node --test`. |
| Modal fiscal ainda grava os campos que saem | `decidirFiscal` | Um clique regrava `STATUSFISCAL` | A entrega desliga essa gravação. |
| `link.zip` é o artefato de deploy e hoje já tem o CONTROLE | `link/link.zip` | Subir o JSP sem o zip deixa o Om no pacote velho | Última tarefa reempacota o zip. |

---

## Tech Decisions

| Decisão | Escolha | Motivo |
| --- | --- | --- |
| Onde mora a regra | `link/javascript/pcfi-regras.js` | O gadget não tem runner de UI. O Node 26 deste ambiente roda `node --test`. |
| Trava | `AD_PCFILOCK` via `saveRecord`, ocupada na abertura e apagada na saída | Dois usuários não compartilham memória local. Sem SP novo. Sem prazo, porque a spec não pediu. |
| Escopo da trava de inspeção | Por `NUPCFI`, não por OC | O caso fechado na spec é a mesma PCFI aberta duas vezes. |
| Pendente | `QTDNEG - soma QTDRECEBIDA` das PCFIs com status diferente de `CA`, sem piso | Texto da spec. `N` abate. Rascunho não abate. |
| Aprovação técnica | Grava `AT` e mostra o rótulo. Não abre tela de aprovar | Q20. A tela é outra feature. |
| Marca visual | Texto **PCFI ativa** | Inclui inspeção e aprovação em andamento, não só uma PCFI já encerrada. |
| Teste de UI | Manual no Om, mais `node --check` | `AGENTS.md` e a decisão de validação manual no Sankhya. Não há `package.json` nem suíte. |
| Teste de regra | `node --test` | A camada de domínio pede um caso por critério. O repositório não tinha esse teste; o padrão forte da fase Tasks pede. |

Nenhuma destas decisões vira padrão para as outras features. Ficam neste desenho.
A decisão de projeto que esta feature obedece, e não substitui, é gravar o
gadget com `saveRecord` sem SP customizado.

---

## Complemento — PCFI-ST-14 a PCFI-ST-17

**Status**: Draft

Estas quatro demandas não mudam o desenho do gadget. Entram nas mesmas funções puras e na mesma tela.

### Controle na conferência

A coluna de controle do recebimento deixa de ser um `input`. O texto é o `CONTROLE` da linha da ordem. A gravação do item continua enviando esse valor. A validação que pedia para digitar o controle sai, porque não há campo de entrada. A inspeção não muda.

### Filtro

O recarregamento usa `window.location.reload()` e apaga o que está só na memória. O filtro informado fica em `sessionStorage` da aba: empresa, data inicial, data final, fornecedor e número da OC. Ao abrir, se essa aba já tem filtro guardado, a tela restaura esses valores e não aplica o primeiro dia do mês nem a data de hoje. Sem filtro guardado, o padrão atual permanece. A busca livre e a fase não entram, porque a spec não as citou.

### Quantidade e nova conferência

A conta mora em `pcfi-regras.js`. Cada linha da ordem leva a quantidade do pedido e os recebimentos já salvos, cada um com status. Quantidade cancelada (`CA`) não soma. A conferência nova abre se alguma linha fica com pedido maior que essa soma. Se todas ficam em zero ou negativo, **Conferir** não abre a tela e a grade diz que a quantidade da ordem já foi atendida. Inspecionar continua disponível.

O caso da OC 391023 é uma linha de 16 com uma PCFI salva de 16: a próxima conferência não abre. Se essa PCFI passar a `CA`, a soma volta a zero e a conferência abre.

### Confirmação do excesso

Dentro da PCFI aberta, digitar acima da linha continua permitido. Na finalização da conferência, antes de gravar, a regra lista as linhas em que a soma já salva, sem as canceladas, mais a quantidade desta conferência passa da quantidade do pedido. A tela mostra esses itens no `confirmar` que já existe. Sem confirmação, nada é gravado. A frase exata do aviso não está na spec. A lista precisa identificar o item e mostrar a quantidade do pedido e a soma.

| Decisão | Escolha | Motivo |
| --- | --- | --- |
| Onde guardar o filtro | `sessionStorage` da aba | Sobrevive ao `reload` desta tela. Some quando a aba fecha. A spec não pediu URL. |
| Linha da conta | A linha da ordem já carregada, com produto e controle | É a mesma linha que a consulta soma por `SEQITEMOC`. |
| Excesso na abertura | Não abre **Conferir** | PCFI-ST-16. O excesso só é confirmado na PCFI que já está aberta. |

---

## Complemento — PCFI-ST-18 a PCFI-ST-21

**Status**: Draft

Quatro demandas. Nenhuma muda a gravação, a trava nem o domínio. A decisão de projeto permanece: o gadget grava com `saveRecord`, sem SP novo. A validação da tela continua manual no Om.

```mermaid
graph TD
    A[Grade] -->|QTD_SALDO| B[Qtd. pendente PCFI]
    A -->|ENTRADA Liberada total ou linha coberta| C[Sem Conferir]
    D[Filtro Status] --> A
    E[Inspeção] -->|QTDRECEBIDA de QTDNEG| F[Frase do recebido]
```

### Conferir quando a PCFI concluída já cobriu a ordem

`podeAbrirConferencia` já trata `C` como cobertura: só `CA` fica de fora. A grade publicada ainda mostra Conferir na OC 55339, PCFI 58, Entrada Liberada total, quantidade 16. Qtd. pendente da ordem continua 16 e não decide o botão.

O botão some nos dois casos. A linha coberta por PCFI não cancelada, inclusive concluída, continua no `podeAbrirConferencia`. E a linha cuja Entrada já é Liberada total também não oferece Conferir, porque essa coluna já concluiu que não há saldo descoberto. Os dois precisam concordar. Inspecionar não muda. PCFI concluída com alguma linha ainda descoberta continua com Conferir. Cancelar a PCFI que cobriu a quantidade devolve o botão.

### Qtd. pendente PCFI

A coluna **Qtd. pendente** não muda: pedido menos entregue. A nova coluna **Qtd. pendente PCFI** usa o `QTD_SALDO` que a consulta já calcula: soma, nas linhas pendentes da OC, de `QTDNEG` menos a quantidade registrada nas PCFIs com status diferente de `CA`. Não tem piso. Quantidade ainda não gravada não entra, porque não está em `AD_PCFI`.

A função `pendentePcfi` em `pcfi-regras.js` soma `pendenteLinha` com a mesma regra, para o teste travar o número. A grade mostra o campo da consulta, que já usa essa conta. Não se cria uma segunda conta no `script.js`.

Na OC de 16, com 16 gravados na PCFI e nada entregue, a primeira coluna fica 16 e a nova fica 0.

### Filtro de status

O painel `filtrosTela` ganha um `select` Status. O valor vazio é Todos. As opções são Aguardando Conferência, `AI`, `AT`, `C` e `N`. `CA` não entra. Aguardando Conferência é a ordem sem PCFI não cancelada no dataset. Os outros valores mostram a ordem que tem alguma PCFI naquele status, mesmo que a coluna Status da grade mostre outro rótulo por causa da precedência.

O filtro se soma a empresa, data, fornecedor, número da OC e ao botão de fase que já estiver marcado. A busca livre não muda. O valor entra no mesmo `sessionStorage` `pcfi-filtro-tela`, no campo `status`. Filtro antigo, sem esse campo, abre em Todos. A busca e os botões de fase continuam de fora.

A decisão de casar fica em `combinaStatus(filtro, statuses)`.

### Frase da inspeção

A frase viva usa `QTDPENDENTE` depois de “de”. No item 6329 isso vira 220 PC de 100 PC. O pedido é 320 PC. A função `fraseRecebido(qtdRecebida, qtdPedido, unidade)` monta “Recebido na conferência: 220 PC de 320 PC.” O `script.js` vivo chama essa função com `QTDRECEBIDA` e `QTDNEG`. O cabeçalho continua com Pedido e Pendente como estão. A cópia morta de `renderItens` não é editada.

### Code Reuse

| Peça | Onde | Uso |
| --- | --- | --- |
| `podeAbrirConferencia` | `link/javascript/pcfi-regras.js` | Continua decidindo a linha coberta. O teste novo cobre o status `C`. |
| `QTD_SALDO` | `link/dados.jsp` | Valor da coluna nova. A SQL não é reescrita. |
| `ENTRADA` | dataset do pedido | Segunda trava do botão Conferir. |
| `filtrosTela` e `pcfi-filtro-tela` | `link/pcfi.jsp`, `link/javascript/script.js` | O Status entra no formulário e no objeto já guardado. |
| `confirmar` e a frase de recebimento | `renderItens` vivo | Só a frase da inspeção muda. |
| `opcaoStatus` | `link/javascript/script.js` | Rótulo das opções `AI`, `AT`, `C` e `N`. |

### Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| A grade do Om ainda mostra Conferir com Entrada Liberada total | `renderPedidos` em `link/javascript/script.js` | A regra pura passa e o botão continua | A tarefa do botão exige as duas condições: linha coberta e Entrada Liberada total. |
| Duas contas de pendente PCFI, uma na SQL e outra no JS | `dados.jsp` e `pcfi-regras.js` | O teste passa e a coluna mostra outro número | A coluna lê `QTD_SALDO`. A função só trava a fórmula. A SQL não ganha piso. |
| `renderItens` duplicado | `link/javascript/script.js` | A frase muda na cópia morta | A tarefa edita a função que escreve `recebido-linha`. |
| Tabela com `white-space: nowrap` e coluna sticky | `link/css/style.css` | A coluna nova alarga a grade | A célula segue o mesmo padrão numérico da Qtd. pendente. Sem CSS novo, a menos que a revisão de UI mostre corte. |
| Filtro guardado sem a chave `status` | `sessionStorage` | Restaurar quebra ou zera o filtro antigo | Sem a chave, o campo fica em Todos. |

### Tech Decisions

| Decisão | Escolha | Motivo |
| --- | --- | --- |
| Segunda trava do Conferir | `ENTRADA !== 'Liberada total'` além de `podeAbrirConferencia` | A coluna Entrada já é a leitura do servidor para a OC 55339. Qtd. pendente da ordem não entra. |
| Coluna nova | Mostrar `QTD_SALDO` com o título Qtd. pendente PCFI | A consulta já abate PCFI não cancelada, sem piso. |
| Valor de Aguardando Conferência | `SEM` só no filtro | Não existe em `STATUSPCFI`. `CA` não é opção. |
| Frase | Função pura com quantidade recebida e quantidade do pedido | O critério cita 220 de 320, não de 100. |

Nenhuma destas decisões substitui a decisão de projeto do `saveRecord`.
