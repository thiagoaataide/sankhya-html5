# PCFI — refatoração

Feature de preparação. O dashboard ainda não muda. O dicionário de
`AD_PCFI.STATUSPCFI` já foi alterado no Sankhya (print de 01/12/2026).

## Problem Statement

`AD_PCFI` carrega vários status ao mesmo tempo (`STATUSPCFI`, `STATUSQUAL`,
`STATUSFISCAL`, `RESULTADOPCFI`). A etapa fiscal saiu da tela e a aprovação
técnica deixou de ser um status paralelo: ela é o próprio andamento da PCFI
quando algum item teve divergência. O cabeçalho precisa de um único status.
O item precisa de outro, porque “Aguardando Aprovação Técnica” nasce de um
produto, não da PCFI inteira.

## Goals

- [ ] A PCFI passa a ser lida e gravada só por `STATUSPCFI`, com os valores já
      cadastrados no dicionário.
- [ ] `AD_PCFIITE` ganha um status de destinação da inspeção, separado do tipo
      de divergência que o item já guarda.
- [ ] O componente deixa de depender de `STATUSQUAL`, `STATUSFISCAL` e
      `RESULTADOPCFI`.
- [ ] Uma ordem de compra pode ter várias PCFIs. A tela mostra o pendente como
      a quantidade do pedido menos o que já está nas PCFIs, sem impedir
      quantidade recebida maior que a do pedido.

## Out of Scope

| Item | Motivo |
| --- | --- |
| Implementar antes de aprovar design e tarefas | O código do gadget só muda na fase Execute, depois de `design.md` e `tasks.md` aprovados. |
| Campo de resultado da aprovação e a tela que muda o status do item | Outra feature. Ela altera o item quando for aprovado ou liberado, com um campo novo ainda não planejado. Não entra nesta refatoração. A PCFI pode ficar `AT` aqui. A tela que trata esse status não é desta entrega. |
| Nova tela ou botão de cancelamento | `CA` substitui o código antigo `X` onde o cancelamento já existe. Não se cria fluxo novo. |
| Apagar fisicamente as colunas descartadas antes do componente parar de lê-las | A consulta quebra se a coluna sumir com o JSP antigo ainda no ar. |
| Redefinir quando o controle aparece | O campo continua só no produto que tem controle. Esta demanda muda apenas a edição na conferência. |

---

## Domínio confirmado — `AD_PCFI.STATUSPCFI`

`AC` sai do dicionário. Aguardando Conferência fica só no dashboard, para a ordem que ainda não tem PCFI salva. A primeira gravação da PCFI já é `AI`.

Valores que permanecem:

| Valor | Opção | Papel |
| --- | --- | --- |
| `AI` | Aguardando Inspeção | O recebimento foi finalizado. A inspeção ainda não concluiu. |
| `AT` | Aguardando Aprovação Técnica | Pelo menos um item da PCFI ficou pendente de aprovação. |
| `C` | Concluído | A PCFI encerrou sem pendência aberta de item. |
| `N` | Negado | A PCFI inteira foi negada. Continua atômica, com motivo. |
| `CA` | Cancelado | A PCFI foi cancelada. Substitui o antigo `X`. |

## Campo criado — `AD_PCFIITE.STATUSITEM`

Criado em 01/12/2026 na instância `AD_PCFIITE` (Itens do PCFI). Descrição
**Status Item**, tipo texto, apresentação lista de opções, pesquisa desligada.
Não reutiliza `DIVERGENCIA`: divergência diz o que foi encontrado (nenhuma,
especificação, quantidade, ambas); este campo diz o destino do item.

| Valor | Opção | Ordem | Significado |
| --- | --- | --- | --- |
| `L` | Liberado | 1 | A inspeção não deixou pendência de aprovação neste item. |
| `P` | Pendente | 2 | Houve divergência que precisa de aprovação deste item. |

Itens sem quantidade recebida não recebem `STATUSITEM`.

## O que o componente deixa de usar

Parar de ler e de gravar, na consulta, no dataset e no `saveRecord`:

- `AD_PCFI.STATUSQUAL`
- `AD_PCFI.STATUSFISCAL`
- `AD_PCFI.RESULTADOPCFI`

`DIVERGENCIA`, embalagem, impróprio, lote, patrimônio, controle, prioridade e
o histórico em `OBSERVACAO` permanecem.

## Várias PCFIs e quantidade na tela

Registrado em 01/12/2026. Uma ordem de compra pode ter mais de uma PCFI.

A tela controla a quantidade para o usuário ver quanto ainda está pendente:
quantidade do pedido de compra menos a quantidade já lançada nas PCFIs dessa
ordem.

A tela não bloqueia o usuário de informar uma quantidade maior que a do
pedido de compra dentro da PCFI que já está aberta.

Registrado em 02/12/2026, a partir da OC 391023. O item 9358 tinha 16 na
ordem. A PCFI 58 gravou 16 e a tela ainda abriu a PCFI 59 com outros 16. As
duas ficaram aguardando inspeção.

Uma conferência nova só abre se ainda houver linha da ordem cuja quantidade
não foi coberta pelas PCFIs já salvas. A conta é por produto e controle: a
quantidade do pedido menos a soma recebida nas PCFIs com status diferente de
`CA`. Quando essa conta fica zero ou negativa em todas as linhas, **Conferir**
não abre outra PCFI. Cancelar a PCFI que cobriu a quantidade devolve a linha
e permite uma conferência nova. Dentro da PCFI aberta, a quantidade digitada
pode passar da quantidade da linha.

Antes de finalizar essa conferência, se a quantidade informada deixar alguma
linha acima da quantidade da ordem, a tela pede confirmação. O aviso lista os
itens que ficaram acima, somando as PCFIs já salvas da mesma ordem, exceto as
canceladas, e a quantidade desta conferência. Se o usuário não confirmar, a
PCFI não é finalizada.

Registrado em 02/12/2026. A grade ainda mostra **Conferir** numa PCFI já
concluída, com a quantidade da ordem coberta. Na OC 55339, único 391222, a
PCFI 58 está Concluída, a coluna Entrada está Liberada total, há 1 item e a
quantidade é 16. Qtd. pendente continua 16 porque é o pedido menos o que já
foi entregue, não o saldo da PCFI. Esse número não decide se Conferir aparece.
Concluído entra na cobertura do mesmo jeito que inspeção, aprovação e negada.
Quando a Entrada está Liberada total, Conferir não aparece. A grade não mostra a frase “Quantidade da ordem já atendida”. Com status Concluído (`C`), Cancelado (`CA`) ou Aguardando Aprovação Técnica (`AT`), a linha não mostra Conferir nem Inspecionar.

Ao clicar em **Conferir** na grade, a tela de conferência abre direto. A tela
intermediária “PCFIs da OC”, em que o usuário precisa clicar em Conferir de
novo, não entra nesse caminho.

O mesmo vale para **Inspecionar**. O clique na grade abre a tela de inspeção
direto. Não passa pela lista “PCFIs da OC” para clicar em Inspecionar outra
vez. No caso da OC 51458, esse segundo clique abria a inspeção da PCFI #52.

## Embalagem

No campo **Embalagem** da inspeção, além de Íntegra e Avariada, entra uma
terceira opção: **Não Aplica**, valor `NA`. Ela é a opção padrão ao abrir a inspeção. Thiago cria essa opção no dicionário.

## Divergência e observação do item

Se **Divergência** for diferente de Nenhuma, a inspeção não conclui enquanto a
observação do item estiver vazia. O texto precisa trazer os dados da
divergência. Nesse caso o `STATUSITEM` é sempre `P` (Pendente). Quando a divergência é Nenhuma, o `STATUSITEM` é `L` (Liberado).

Se um ou mais itens da PCFI estiverem com divergência diferente de Nenhuma, a PCFI passa para **Aguardando Aprovação Técnica** (`AT`). Se nenhum item estiver assim, a inspeção finaliza normal: `STATUSPCFI = C`.

---

## Série e observação na inspeção

Na inspeção da PCFI #52 a nota fiscal aparece, mas a série preenchida na
conferência não. A observação da conferência também não aparece. Os dois
valores gravados no recebimento devem ser mostrados na tela de inspeção. Nessa tela os dois ficam somente leitura.

## Quantidade na inspeção

Registrado em 02/12/2026, no item 6329. O cabeçalho já mostra Pedido: 320 PC e Pendente: 100 PC. A inspeção já usa a quantidade conferida. A frase de baixo está errada: “Recebido na conferência: 220 PC de 100 PC.” Os 100 são o pendente, não o pedido.

A frase compara o que está sendo inspecionado com a quantidade do pedido. Neste caso: 220 PC de 320 PC. Os 220 são a quantidade recebida nesta conferência, a quantidade que a inspeção está vendo. O pendente do cabeçalho não entra nessa frase.

## Controle na inspeção

Na identificação do item, a inspeção também mostra o `CONTROLE`. O formato é o
código e a descrição do produto, e em seguida o controle:

`3808 — IND USINAGEM CORPO INFERIOR LEVANTADOR 30 42 | Controle: xyz`

Produto sem controle não recebe esse trecho. A linha fica só com o código e a descrição.

## Controle na conferência

Registrado em 02/12/2026. Na conferência o controle não é editável. O valor é só apresentação: a combinação produto e controle já identifica a linha da ordem, e outro controle seria outro produto.

O texto mostrado vem da linha da ordem. O usuário não altera. A gravação em `AD_PCFIITE.CONTROLE` usa esse mesmo valor, sem campo de entrada. Produto sem controle continua sem o trecho.

## Filtro ao voltar da conferência ou da inspeção

Registrado em 02/12/2026. Com a tela aberta, o filtro permanece como o usuário deixou. Ao voltar da conferência ou da inspeção, inclusive quando a página recarrega, empresa, data inicial, data final, fornecedor e número da OC continuam com os valores que ele informou.

O recarregamento restaura empresa, data inicial, data final, fornecedor e número da OC. O primeiro dia do mês e a data de hoje só entram na primeira abertura, quando o usuário ainda não filtrou.

## Filtro de status da PCFI

Registrado em 02/12/2026. O painel de filtros da grade ganha um campo **Status**. Ele fica junto de empresa, data, fornecedor e número da OC. Os botões Conferência, Inspeção e Aprovação continuam como estão e podem ser usados ao mesmo tempo.

O padrão é **Todos**, e aí a grade não restringe por status. As outras opções são o status que a ordem pode mostrar: Aguardando Conferência, Aguardando Inspeção (`AI`), Aguardando Aprovação Técnica (`AT`), Concluído (`C`) e Negado (`N`). Cancelado (`CA`) não entra: a grade não lista PCFI cancelada. Liberada parcial agrupa as ordens cuja Entrada já está Liberada parcial.

A ordem entra no filtro quando alguma PCFI não cancelada dela está no status escolhido. Aguardando Conferência é a ordem que não tem PCFI salva. Se a ordem tem mais de um status, ela aparece no filtro de cada um deles. O rótulo único da coluna Status não muda.

O valor escolhido volta com o restante do filtro ao sair da conferência ou da inspeção. A busca livre e os botões de fase continuam de fora dessa restauração.

---

## Rótulo de matéria-prima

O checkbox que hoje aparece como Matéria-prima passa a se chamar **Matéria-prima com Lote**. Só o nome na tela muda.

## Colunas do grid principal

O grid de ordens de compra ganha duas colunas:

- **Qtd. Itens**: linhas da ordem. Produto e controle juntos identificam a linha. O mesmo produto com controles diferentes conta mais de uma vez.
- **Qtd.**: soma das quantidades totais dessas linhas.
- **Qtd. pendente**: permanece a da ordem de compra, pedido menos o que já foi entregue.

## Qtd. pendente da PCFI

Registrado em 02/12/2026. A grade ganha outra coluna, **Qtd. pendente PCFI**, ao lado da Qtd. pendente da ordem. A coluna da ordem não muda.

A conta é a quantidade do item na OC menos a quantidade já registrada na PCFI. Ela entra assim que a conferência é gravada. Inspeção, aprovação, concluída e negada abatem. Só a cancelada fica de fora. Quantidade ainda não salva não abate.

Na linha da grade, o número é a soma dessas contas nas mesmas linhas que já entram em Qtd. Itens e Qtd. Se a conferência gravou mais do que a ordem, o valor pode ficar negativo. Na OC 55339, com 16 no pedido, nada entregue e 16 já registrados na PCFI 58, a Qtd. pendente da ordem continua 16 e a Qtd. pendente PCFI fica 0.

## PCFI anterior ativa

PCFI ativa é qualquer registro salvo em `AD_PCFI` cujo `STATUSPCFI` não seja `CA`. Isso inclui a que ainda está em inspeção ou em aprovação técnica.

A identificação visual aparece em cada etapa quando existe essa PCFI ativa. Cancelada não marca a ordem.

## Uma etapa por vez na mesma OC

A mesma etapa não pode ser feita por usuários diferentes na mesma ordem. A trava vale enquanto a tela de conferência ou de inspeção está aberta, isto é, enquanto o usuário está editando.

O caso da inspeção é a mesma PCFI. Dois usuários não abrem a inspeção da PCFI #52 ao mesmo tempo. Enquanto um edita, o outro não entra.

Fechar a conferência sem concluir aborta só a atividade atual. Nada é registrado. A PCFI não nasce.

Fechar a inspeção sem concluir descarta o que foi digitado nessa visita. A PCFI continua Aguardando Inspeção. Nada dessa visita é gravado.

Quando há mais de uma PCFI aguardando inspeção, a tela lista só essas e o usuário escolhe qual inspecionar. Se houver apenas uma, a inspeção abre direto. Conferir permanece no grid e não entra nessa lista.

Enquanto alguém edita a conferência, outro usuário não entra na conferência dessa OC. Depois de salva, outra pessoa pode inspecionar. Uma conferência nova, mais tarde, também pode ser de outro usuário.

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Nome do campo do item | `AD_PCFIITE.STATUSITEM`, já publicado na instância | Não colide com `STATUSPCFI`. Cabe ao lado dos flags curtos do item. | y — visto no dicionário em 01/12/2026 |
| Quando a linha nasce | A PCFI só é inserida ao finalizar o recebimento, já em `AI`. `AC` não existe em `AD_PCFI`. No dashboard, Aguardando Conferência é o rótulo da ordem sem PCFI salva. | Confirmado em 01/12/2026. Thiago remove `AC` do dicionário. | y |
| O que torna o item `P` | Sempre que `DIVERGENCIA` for diferente de Nenhuma (`E`, `Q` ou `A`), `STATUSITEM = P`. | Confirmado em 01/12/2026. Vale para especificação, quantidade ou ambas. | y |
| O que torna o item `L` | Quando `DIVERGENCIA` é Nenhuma, `STATUSITEM = L`. | É o caso diferente do Pendente. Confirmado em 01/12/2026. | y |
| Cabeçalho depois da inspeção | Um ou mais itens com divergência diferente de Nenhuma: `STATUSPCFI = AT`. Nenhum item assim: finaliza normal, `STATUSPCFI = C`. A tela que trata `AT` é outra feature. | Confirmado em 01/12/2026. Q20: não afeta esta refatoração. | y |
| Negativa | `STATUSPCFI = N` na PCFI inteira, com motivo. Itens permanecem `L` ou `P`. | A negativa já é atômica. | y — regra já vigente, só muda o fato de não gravar mais `STATUSQUAL` / `STATUSFISCAL` |
| Domínio de `STATUSITEM` | Somente `L` e `P`. Sem opção Aprovado. | O resultado da aprovação será outro campo, mais adiante. | y |
| Registros antigos | Não há migração. O processo não estava em produção. As PCFIs lançadas foram removidas e os metadados já foram ajustados. | Q10, confirmado em 01/12/2026. | y |
| Itens antigos sem `STATUSITEM` | Não se aplica. Não há item antigo. | As PCFIs de teste foram removidas. | y |
| Ordem para dropar colunas | Primeiro o componente para de referenciá-las. Depois as colunas podem sair do dicionário. | `dados.jsp` ainda seleciona `STATUSQUAL` e `STATUSFISCAL`. | y |
| Várias PCFIs por OC | Permitido enquanto alguma linha, produto e controle, ainda não foi coberta. PCFI cancelada não cobre. | Revisto em 02/12/2026. A OC 391023 abriu a PCFI 59 depois de a 58 já ter recebido as 16. | y |
| Quantidade acima do pedido | Dentro da PCFI aberta, a tela não impede. Não abre outra conferência quando as PCFIs salvas, exceto `CA`, já cobrem todas as linhas. Antes de finalizar, pede confirmação e lista as linhas que ficaram acima, somando as PCFIs não canceladas da mesma OC com a quantidade desta conferência. | Revisto em 02/12/2026. O excesso vale na PCFI em edição. A trava é na abertura da próxima. A confirmação foi pedida em seguida. | y |
| PCFI concluída coberta | Se a PCFI está `C` e a quantidade recebida cobre a linha da ordem, Conferir não aparece. Entrada Liberada total é esse caso. Qtd. pendente, pedido menos entregue, não libera Conferir. | Visto em 02/12/2026 na OC 55339, único 391222, PCFI 58, 1 item, quantidade 16, Entrada Liberada total, Qtd. pendente 16, com Conferir ainda na grade. | y |
| Quais PCFIs entram na subtração | Toda PCFI salva em `AD_PCFI`, exceto `CA`. Quantidade ainda não salva não abate. | Q2-A, confirmado em 01/12/2026. Negada continua abatendo. | y |
| Dois botões na grade | Se a ordem pode receber outra conferência e também tem inspeção, a linha mostra Conferir e Inspecionar. Cada um abre a tela direto. | Q3-A, confirmado em 01/12/2026. | y |
| Conferir na grade | Abre a tela de conferência direto, sem a lista “PCFIs da OC”. | O segundo clique em Conferir nessa lista não se justifica. | y |
| Inspecionar na grade | Com uma PCFI em `AI`, abre direto. Com mais de uma, lista só essas e o usuário escolhe. Conferir não entra na lista. | Q18, confirmado em 01/12/2026. | y |
| Controle na inspeção | Se o item tem controle: `código — descrição \| Controle: valor`. Se não tem, só `código — descrição`. | Q19, confirmado em 01/12/2026. Alguns produtos têm controle e outros não. | y |
| Quantidade na inspeção | A frase “Recebido na conferência” compara a quantidade desta conferência com a quantidade do pedido. O pendente do cabeçalho não entra nessa frase. | Visto em 02/12/2026 no item 6329: 220 PC de 100 PC. O pedido é 320 PC. A inspeção precisa ver os 220 que está inspecionando. | y |
| Controle na conferência | Somente leitura. O valor é o da linha da ordem. Produto e controle juntos são a linha. Outro controle seria outro produto. | Confirmado em 02/12/2026. Executado. | y |
| Filtro ao voltar | Empresa, data inicial, data final, fornecedor e número da OC ficam como o usuário deixou. O primeiro dia do mês e a data de hoje só entram na primeira abertura, se ele ainda não filtrou. | Confirmado em 02/12/2026. Executado. | y |
| Filtro de status | No painel, um Status com Todos, Aguardando Conferência, `AI`, `AT`, `C` e `N`. A ordem entra se alguma PCFI não cancelada está naquele status. `CA` não é opção. Volta junto com o filtro do painel. | Pedido em 02/12/2026. Os botões de fase e a busca livre não mudam. | y |
| Sair da inspeção sem concluir | Descarta o preenchimento da visita. A PCFI permanece `AI`. Nada dessa visita é gravado. | Q16, confirmado em 01/12/2026. | y |
| Embalagem padrão | Terceira opção `NA` — **Não Aplica**, selecionada ao abrir a inspeção. | Thiago cria a opção. Substitui o padrão atual Íntegra. | y |
| Valor da opção Não Aplica | `NA` | Informado em 01/12/2026. | y |
| Observação quando há divergência | Obrigatória se Divergência for diferente de Nenhuma. O texto traz os dados da divergência. | Sem isso a inspeção não registra o que divergiu. | y |
| Série e observação na inspeção | Mostrar os valores gravados na conferência, somente leitura. | Q13, confirmado em 01/12/2026. Na PCFI #52 a nota aparecia e esses dois campos vinham vazios. | y |
| Mesma PCFI em duas inspeções | Dois usuários não editam a inspeção da mesma PCFI ao mesmo tempo. | Q11, confirmado em 01/12/2026. O caso é a PCFI #52 aberta duas vezes, não a escolha entre duas PCFIs. | y |
| Sair sem concluir | Fechar a tela sem concluir cancela a edição e libera a etapa. | Q12, confirmado em 01/12/2026. | y |
| Rótulo de matéria-prima | Na tela: **Matéria-prima com Lote**. | Só muda o nome do checkbox. O campo continua `MATERIAPRIMA`. | y |
| Colunas do grid | **Qtd. Itens** = linhas da OC identificadas por produto e controle. **Qtd.** = soma das quantidades totais dessas linhas. **Qtd. pendente** continua sendo o pedido menos o entregue. | Q15, confirmado em 01/12/2026. O mesmo produto com controles diferentes conta mais de um item. | y |
| Qtd. pendente PCFI | Nova coluna. Quantidade do item na OC menos o que a PCFI já registrou depois da conferência. `AI`, `AT`, `C` e `N` abatem. Só `CA` fica de fora. Pode ficar negativa. | Pedido em 02/12/2026. A Qtd. pendente da ordem não muda. Na OC 55339, 16 no pedido e 16 na PCFI 58, esta coluna fica 0. | y |
| Sair da conferência sem concluir | Aborta só a conferência em andamento. Nada é gravado em `AD_PCFI`. | Q14, confirmado em 01/12/2026. | y |
| PCFI anterior | Ativa = salva em `AD_PCFI` e `STATUSPCFI <> CA`, inclusive inspeção e aprovação em andamento. Cancelada não marca. A identificação aparece em cada etapa. | Q7-C, confirmado em 01/12/2026. | y |
| O que é PCFI ativa | Qualquer status salvo, exceto `CA`. | Q1-A e Q7-C. | y |
| Mesma etapa, usuários diferentes | Proibido na mesma OC enquanto a tela da etapa está aberta. Duas inspeções da mesma PCFI também são proibidas. Conferência e inspeção podem ser pessoas diferentes. Nova conferência, depois da anterior salva, pode ser de outro usuário. Sair sem concluir cancela. | Q8-A, Q9, Q11 e Q12, confirmado em 01/12/2026. | y |
| O que não foi nomeado | Permanece. Foto, lote, patrimônio, prioridade, entrega parcial, série obrigatória no recebimento, quantidade inteira, filtros, histórico em `OBSERVACAO` e as demais regras atuais não mudam. | Confirmado em 01/12/2026. Se a spec não citou, a implementação não altera. | y |

**Open questions:** nenhuma. Todas as linhas desta tabela estão confirmadas.
Nenhuma outra decisão nova entra sem passar por essa tabela.

O print dos campos atuais de `AD_PCFI` não chegou separado do print das
opções de `STATUSPCFI`. Se a lista de colunas que permanece for outra, esta
spec é corrigida antes de implementar.

---

## User Stories

### P1: Um status no cabeçalho ⭐ MVP

**User Story**: Como conferente, quero ver um único status da PCFI para saber
se ela está em conferência, inspeção, aprovação técnica, concluída, negada ou
cancelada.

**Why P1**: É a troca que o dicionário já fez. O dashboard ainda grava `Q` e
`A`.

**Acceptance Criteria**:

1. WHEN o recebimento é finalizado THEN o sistema SHALL gravar `STATUSPCFI = AI` e SHALL NOT gravar `STATUSQUAL`, `STATUSFISCAL` nem `RESULTADOPCFI`.
2. WHEN a inspeção conclui e um ou mais itens têm divergência diferente de Nenhuma THEN o sistema SHALL gravar `STATUSPCFI = AT`.
3. WHEN a inspeção conclui e nenhum item tem divergência diferente de Nenhuma THEN o sistema SHALL finalizar normal e gravar `STATUSPCFI = C`.
4. WHEN a PCFI inteira é negada com motivo THEN o sistema SHALL gravar `STATUSPCFI = N`.
5. WHEN a tela mostra o status de uma PCFI salva THEN o sistema SHALL usar o rótulo de `TDDOPC` de `STATUSPCFI` para `AI`, `AT`, `C`, `N` e `CA`. Aguardando Conferência é rótulo só do dashboard, para ordem sem PCFI salva.
6. WHEN uma PCFI está cancelada THEN o sistema SHALL tratá-la como o antigo `X`: fora do saldo e fora da prioridade. O valor gravado SHALL ser `CA`.

**Independent Test**: Finalizar um recebimento, inspecionar com e sem
divergência, negar uma PCFI e ler só `STATUSPCFI` no banco.

---

### P1: Status do item ⭐ MVP

**User Story**: Como inspetor, quero que cada produto diga se foi liberado ou
se ficou pendente, para a PCFI ir a aprovação técnica só quando houver item
pendente.

**Why P1**: `AT` no cabeçalho não diz qual produto segurou a PCFI.

**Acceptance Criteria**:

1. WHEN a inspeção salva um item com quantidade recebida e a divergência é Nenhuma THEN o sistema SHALL gravar `STATUSITEM = L`.
2. WHEN a inspeção salva um item com quantidade recebida e a divergência é diferente de Nenhuma THEN o sistema SHALL gravar `STATUSITEM = P` e SHALL manter `DIVERGENCIA` com o tipo encontrado.
3. WHEN o item não tem quantidade recebida THEN o sistema SHALL NOT gravar `STATUSITEM`.
4. WHEN a tela de inspeção mostra o item THEN o sistema SHALL exibir Liberado ou Pendente a partir de `STATUSITEM`.
5. WHEN a inspeção grava `STATUSITEM` THEN o valor SHALL ser somente `L` ou `P`.
6. WHEN a inspeção abre um item THEN o campo Embalagem SHALL listar Íntegra, Avariada e Não Aplica (`NA`), e SHALL vir selecionado em Não Aplica.
7. WHEN a divergência do item é diferente de Nenhuma e a observação do item está vazia THEN o sistema SHALL impedir a conclusão da inspeção até o usuário preencher a observação com os dados da divergência.
8. WHEN a inspeção abre uma PCFI THEN o sistema SHALL mostrar a série da nota e a observação gravadas na conferência, e SHALL NOT permitir alterá-las.
9. WHEN a inspeção mostra um item com controle THEN o sistema SHALL apresentar `código — descrição | Controle: valor`. WHEN o item não tem controle THEN o sistema SHALL mostrar só o código e a descrição.
10. WHEN a inspeção mostra o checkbox de matéria-prima THEN o rótulo SHALL ser Matéria-prima com Lote.

**Independent Test**: Dois itens na mesma PCFI, um sem divergência e outro com
divergência de especificação. O primeiro fica `L`, o segundo `P`, e o
cabeçalho fica `AT`.

---

### P2: Registros já gravados com o código antigo

Fora desta feature. O processo não estava em produção. As PCFIs lançadas foram removidas e os metadados já foram ajustados. Não há tradução de `L`, `Q`, `F`, `A` ou `X`.

---

### P1: Pendente da ordem com várias PCFIs ⭐ MVP

**User Story**: Como conferente, quero ver quanto ainda falta na ordem de
compra depois das PCFIs já lançadas, e quero poder informar uma quantidade
maior que a do pedido.

**Why P1**: A mesma OC pode ter mais de uma PCFI. O saldo na tela é o que
orienta o usuário; não é uma trava.

**Acceptance Criteria**:

1. WHEN alguma linha da ordem, identificada por produto e controle, ainda tem quantidade descoberta pelas PCFIs salvas com status diferente de `CA` THEN o sistema SHALL permitir abrir outra conferência. WHEN todas as linhas já estão cobertas THEN o sistema SHALL NOT abrir outra conferência, a menos que a PCFI que cobriu a quantidade seja cancelada.
2. WHEN a tela mostra o pendente do item THEN o sistema SHALL calculá-lo como a quantidade do pedido de compra menos a quantidade já lançada nas PCFIs dessa ordem, exceto as canceladas.
3. WHEN o usuário, dentro da PCFI já aberta, informa quantidade recebida maior que a quantidade do pedido THEN o sistema SHALL gravar esse valor e SHALL NOT bloquear o lançamento por esse motivo. WHEN, ao finalizar, a soma das PCFIs não canceladas da mesma ordem com a quantidade desta conferência passa da quantidade da linha THEN o sistema SHALL listar esses itens e SHALL pedir confirmação antes de gravar. WHEN o usuário não confirma THEN o sistema SHALL NOT finalizar a PCFI.
4. WHEN o usuário clica em Conferir na grade THEN o sistema SHALL abrir a tela de conferência direto e SHALL NOT passar pela lista “PCFIs da OC”.
5. WHEN o usuário clica em Inspecionar e existe uma única PCFI em `AI` THEN o sistema SHALL abrir a inspeção dela direto. WHEN existem duas ou mais THEN o sistema SHALL listar só essas PCFIs e SHALL abrir a que o usuário selecionar. Conferir SHALL permanecer no grid, fora dessa lista.
6. WHEN o grid principal lista uma ordem THEN o sistema SHALL mostrar **Qtd. Itens** com a quantidade de linhas identificadas por produto e controle, e **Qtd.** com a soma das quantidades totais dessas linhas.
7. WHEN a ordem tem ao menos uma PCFI salva com status diferente de `CA` THEN o sistema SHALL identificar isso em cada etapa, inclusive se essa PCFI ainda está em inspeção ou aprovação. WHEN a única PCFI anterior está `CA` THEN o sistema SHALL NOT mostrar essa identificação.

**Independent Test**: Duas PCFIs na mesma OC. A segunda tela mostra o pedido
menos a quantidade da primeira. Informar acima do pedido e salvar.

### P1: PCFI concluída não abre outra conferência ⭐ MVP

**User Story**: Como conferente, quero que a grade não ofereça Conferir quando
a PCFI já concluída cobriu a quantidade da ordem.

**Why P1**: A OC 55339, único 391222, está com a PCFI 58 concluída, Entrada
Liberada total e 16 na quantidade, e a grade ainda mostra Conferir.

**Acceptance Criteria**:

1. WHEN a PCFI está `C` e a quantidade recebida nas PCFIs não canceladas cobre cada linha da ordem THEN o sistema SHALL NOT mostrar Conferir nessa ordem.
2. WHEN a coluna Entrada está Liberada total THEN o sistema SHALL NOT mostrar Conferir. Qtd. pendente, que é o pedido menos o entregue, SHALL NOT ser o motivo de mostrar Conferir.
3. WHEN a PCFI que cobriu a quantidade passa a `CA` THEN o sistema SHALL voltar a mostrar Conferir, se ainda houver linha descoberta.
4. WHEN a PCFI está `C` e ainda existe linha descoberta THEN o sistema SHALL continuar mostrando Conferir só para o que falta.

**Independent Test**: OC 55339, PCFI 58, status Concluído, Entrada Liberada
total, 1 item de 16. A grade não tem Conferir. Cancelar essa PCFI devolve o
botão.

### P1: Filtro de status da PCFI no painel

**User Story**: Como conferente, quero filtrar a grade pelo status da PCFI
sem perder os outros filtros do painel.

**Why P1**: A grade mistura ordem sem PCFI, inspeção, aprovação, concluída e
negada. Os botões de fase não cobrem Concluído nem Negado.

**Acceptance Criteria**:

1. WHEN o painel abre THEN o sistema SHALL mostrar um campo Status, no mesmo grupo de empresa, data, fornecedor e número da OC, com Todos selecionado.
2. WHEN o usuário escolhe Aguardando Inspeção, Aguardando Aprovação Técnica, Concluído ou Negado THEN o sistema SHALL listar a ordem que tem alguma PCFI não cancelada nesse status. WHEN o usuário escolhe Liberada parcial THEN o sistema SHALL listar a ordem cuja Entrada está Liberada parcial.
3. WHEN o usuário escolhe Aguardando Conferência THEN o sistema SHALL listar só a ordem que não tem PCFI salva.
4. WHEN o usuário deixa Todos THEN o sistema SHALL NOT restringir a grade por status.
5. WHEN a ordem tem PCFIs em status diferentes THEN o sistema SHALL mostrá-la em cada status escolhido que ela tenha. O rótulo único da coluna Status SHALL permanecer o de hoje.
6. WHEN o usuário volta da conferência ou da inspeção THEN o sistema SHALL restaurar o Status junto com empresa, datas, fornecedor e número da OC. A busca livre e os botões Conferência, Inspeção e Aprovação SHALL continuar de fora.
7. WHEN o filtro de status está ativo THEN o sistema SHALL continuar aplicando empresa, data, fornecedor, número da OC e, se estiver marcado, o botão de fase.

**Independent Test**: Uma ordem sem PCFI, uma em `AI` e uma em `C`. Cada opção
mostra a sua. Todos mostra as três. Voltar da conferência mantém o status
escolhido.

### P1: Qtd. pendente da PCFI

**User Story**: Como conferente, quero ver na grade quanto da ordem ainda não
foi coberto pelas PCFIs já conferidas, sem perder a Qtd. pendente da OC.

**Why P1**: A Qtd. pendente de hoje é o pedido menos o entregue. Uma PCFI
concluída com as 16 já registradas deixa essa coluna em 16.

**Acceptance Criteria**:

1. WHEN a grade lista uma ordem THEN o sistema SHALL manter **Qtd. pendente** como o pedido menos o entregue e SHALL mostrar **Qtd. pendente PCFI** ao lado.
2. WHEN a conferência já foi gravada THEN o sistema SHALL calcular a Qtd. pendente PCFI como a quantidade do item na OC menos a quantidade registrada nas PCFIs dessa ordem. `AI`, `AT`, `C` e `N` SHALL abater. `CA` SHALL NOT abater.
3. WHEN a quantidade ainda está só na tela, sem PCFI gravada THEN o sistema SHALL NOT abater essa quantidade.
4. WHEN a soma registrada passa da quantidade da ordem THEN a Qtd. pendente PCFI SHALL poder ficar negativa.
5. WHEN a ordem tem mais de uma linha THEN o sistema SHALL somar a conta de cada linha, nas mesmas linhas que já entram em Qtd. Itens e Qtd.

**Independent Test**: OC com 16 no item, nada entregue e PCFI gravada com 16.
Qtd. pendente continua 16. Qtd. pendente PCFI fica 0. Se essa PCFI for
cancelada, Qtd. pendente PCFI volta a 16.

### P1: Quantidade inspecionada contra o pedido

**User Story**: Como inspetor, quero ver quantas unidades estou inspecionando
e que essa quantidade é parte do pedido, não do pendente.

**Why P1**: No item 6329 a frase diz 220 PC de 100 PC. O pedido é 320 PC e o
pendente é 100 PC. A inspeção já considera os 220 conferidos.

**Acceptance Criteria**:

1. WHEN a inspeção mostra um item THEN o sistema SHALL informar a quantidade recebida nesta conferência como a quantidade que está sendo inspecionada.
2. WHEN a frase “Recebido na conferência” aparece THEN o sistema SHALL compará-la com a quantidade do pedido (`QTDNEG`), não com o pendente do cabeçalho.
3. WHEN o item tem pedido 320 PC, pendente 100 PC e recebidos 220 PC THEN a frase SHALL ser 220 PC de 320 PC. O cabeçalho SHALL continuar mostrando Pedido 320 PC e Pendente 100 PC.

**Independent Test**: Item 6329 na inspeção. A frase deixa de dizer 220 de 100
e passa a dizer 220 de 320.

---

### P1: Uma etapa por vez ⭐ MVP

**User Story**: Como conferente, quero que outra pessoa não edite a mesma
conferência ou a mesma inspeção enquanto eu estou com a tela aberta.

**Why P1**: Dois usuários na mesma PCFI gravariam um por cima do outro.

**Acceptance Criteria**:

1. WHEN um usuário abre a conferência de uma OC THEN outro usuário SHALL NOT abrir a conferência dessa OC enquanto a tela do primeiro estiver aberta.
2. WHEN um usuário abre a inspeção de uma PCFI THEN outro usuário SHALL NOT abrir a inspeção dessa mesma PCFI enquanto a tela do primeiro estiver aberta.
3. WHEN o usuário fecha a conferência sem concluir THEN o sistema SHALL gravar nada em `AD_PCFI` e SHALL liberar a etapa.
4. WHEN o usuário fecha a inspeção sem concluir THEN o sistema SHALL descartar o que foi digitado nessa visita, SHALL manter `STATUSPCFI = AI` e SHALL liberar a etapa.
5. WHEN a conferência já foi salva THEN outro usuário SHALL poder inspecionar. Uma conferência nova, depois disso, SHALL poder ser de outro usuário.

**Independent Test**: Dois usuários. O segundo não entra na conferência da OC
nem na inspeção da PCFI #52 enquanto o primeiro está na tela. Ao fechar sem
concluir, o segundo entra.

---

## Edge Cases

- WHEN a PCFI tem itens liberados e um pendente THEN o cabeçalho SHALL ser `AT`, não `C`.
- WHEN a divergência é diferente de Nenhuma, inclusive só de quantidade, THEN o item SHALL ficar `STATUSITEM = P` e, se for o caso da inspeção concluída, o cabeçalho SHALL ser `AT`.
- WHEN a divergência é Nenhuma THEN o item SHALL ficar `STATUSITEM = L`.
- WHEN se nega a PCFI THEN `STATUSPCFI` SHALL ser `N` mesmo que existam itens `P`.
- WHEN as opções de `STATUSITEM` no dicionário divergirem de `L` e `P` THEN a implementação SHALL parar e alinhar o domínio antes de gravar.
- WHEN `STATUSQUAL` ou `STATUSFISCAL` ainda existem na tabela THEN o componente SHALL ignorá-los, sem apagá-los.
- WHEN a quantidade recebida passa da quantidade do pedido dentro da PCFI aberta THEN o sistema SHALL permitir o lançamento. O pendente da tela continua sendo pedido menos PCFI, exceto `CA`.
- WHEN a soma recebida nas PCFIs não canceladas já cobre a linha THEN o sistema SHALL NOT abrir outra conferência para essa ordem enquanto todas as linhas estiverem cobertas. WHEN a PCFI que cobriu a linha passa a `CA` THEN o sistema SHALL permitir a conferência de novo.
- WHEN a PCFI está `C` e a Entrada está Liberada total THEN o sistema SHALL NOT mostrar Conferir. Qtd. pendente do pedido menos o entregue SHALL NOT reabrir a conferência.
- WHEN o filtro de status está em Todos THEN a grade SHALL continuar com todos os status. `CA` SHALL NOT ser uma opção desse filtro.
- WHEN a grade mostra as duas pendências THEN **Qtd. pendente** SHALL continuar o pedido menos o entregue e **Qtd. pendente PCFI** SHALL ser o pedido menos o registrado na PCFI, exceto `CA`.
- WHEN a inspeção mostra “Recebido na conferência” THEN a segunda quantidade SHALL ser a do pedido. A primeira SHALL ser a quantidade desta conferência, a que está sendo inspecionada.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| PCFI-ST-01 | P1: Um status no cabeçalho | Specify | Pending |
| PCFI-ST-02 | P1: Status do item | Specify | Pending |
| PCFI-ST-03 | P1: Um status no cabeçalho — deixar de gravar os três campos | Specify | Pending |
| PCFI-ST-04 | P2: Registros antigos | Specify | Fora — dados de teste removidos |
| PCFI-ST-05 | P1: Pendente da ordem com várias PCFIs | Specify | Pending |
| PCFI-ST-06 | P1: Status do item — Embalagem com Não Aplica (`NA`) como padrão | Specify | Pending |
| PCFI-ST-07 | P1: Status do item — observação obrigatória se houver divergência | Specify | Pending |
| PCFI-ST-08 | P1: Status do item — série e observação da conferência visíveis na inspeção | Specify | Pending |
| PCFI-ST-09 | P1: Status do item — controle visível na identificação do item | Specify | Pending |
| PCFI-ST-10 | P1: Status do item — rótulo Matéria-prima com Lote | Specify | Pending |
| PCFI-ST-11 | P1: Pendente da ordem — colunas Qtd. Itens e Qtd. no grid | Specify | Pending |
| PCFI-ST-12 | P1: Pendente da ordem — identificação de PCFI anterior ativa | Specify | Pending |
| PCFI-ST-13 | Uma etapa por vez — trava enquanto a tela está aberta | Specify | Pending |
| PCFI-ST-14 | Controle na conferência — somente leitura | Execute | Executado em T12 |
| PCFI-ST-15 | Filtro preservado ao voltar da conferência ou da inspeção | Execute | Executado em T13 |
| PCFI-ST-16 | Nova conferência só enquanto a ordem ainda tiver quantidade descoberta | Execute | Executado em T11 e T14 |
| PCFI-ST-17 | Confirmação ao finalizar conferência com quantidade acima da ordem | Execute | Executado em T11 e T15 |
| PCFI-ST-18 | PCFI concluída com a quantidade coberta não mostra Conferir | Execute | Executado em T17 e T21 |
| PCFI-ST-19 | Filtro de status da PCFI no painel | Execute | Executado em T19, T24 e T25 |
| PCFI-ST-20 | Qtd. pendente da PCFI na grade | Execute | Executado em T18, T22 e T23 |
| PCFI-ST-21 | Quantidade inspecionada contra a quantidade do pedido | Execute | Executado em T20 e T26 |

**Coverage:** 21 requisitos. PCFI-ST-01 a PCFI-ST-21 foram executados. T17 a T27 estão em `614cb3f`.

---

## Success Criteria

- [x] `AD_PCFIITE.STATUSITEM` existe no dicionário (lista de opções, 01/12/2026). As opções em uso são só `L` e `P`.
- [ ] Nenhuma gravação nova de PCFI envia `STATUSQUAL`, `STATUSFISCAL` ou `RESULTADOPCFI`.
- [ ] Uma inspeção com um item em divergência deixa esse item `P` e a PCFI `AT`.
- [ ] Divergência diferente de Nenhuma deixa o item `P`. Divergência Nenhuma deixa o item `L`.
- [ ] Uma inspeção em que todos os itens recebidos ficam `L` deixa a PCFI `C`.
- [ ] O resultado da aprovação continua de fora. `STATUSITEM` não tem opção além de Liberado e Pendente.
- [ ] A mesma ordem de compra aceita mais de uma PCFI. O pendente na tela é o pedido menos as PCFIs. Quantidade acima do pedido não é bloqueada.
- [ ] Conferir na grade abre a conferência direto, sem a tela intermediária.
- [ ] Inspecionar abre direto quando há uma PCFI aguardando inspeção. Com mais de uma, lista só essas.
- [ ] Embalagem na inspeção tem Íntegra, Avariada e Não Aplica (`NA`). Não Aplica vem selecionada.
- [ ] Divergência diferente de Nenhuma obriga a observação do item com os dados da divergência.
- [ ] A inspeção mostra a série da nota e a observação da conferência, sem permitir alteração.
- [ ] A inspeção mostra `| Controle: valor` só no item que tem controle.
- [ ] O checkbox de matéria-prima se chama Matéria-prima com Lote.
- [ ] O grid principal tem Qtd. Itens (produto e controle) e Qtd. (soma das quantidades totais).
- [ ] Em cada etapa, a OC mostra que já houve uma PCFI anterior, desde que ela esteja ativa.
- [ ] Na conferência, o controle aparece só como texto. O usuário não edita. O valor gravado é o da linha da ordem.
- [ ] Ao voltar da conferência ou da inspeção, o filtro continua com empresa, datas, fornecedor e número da OC que o usuário informou. O primeiro dia do mês e a data de hoje só aparecem na primeira abertura.
- [ ] Dentro da PCFI aberta, a quantidade pode passar da quantidade da linha. Se as PCFIs salvas, exceto as canceladas, já cobrem todas as linhas, Conferir não abre outra. Cancelar a PCFI que cobriu a quantidade libera uma conferência nova.
- [ ] Ao finalizar a conferência, se a soma das PCFIs não canceladas da ordem mais esta conferência passar da quantidade da linha, a tela lista esses itens e só grava depois da confirmação.
- [ ] PCFI concluída, com a Entrada em Liberada total, não mostra Conferir. Qtd. pendente do pedido menos o entregue não devolve o botão.
- [ ] O painel tem o filtro Status, com Todos, Aguardando Conferência, Aguardando Inspeção, Aguardando Aprovação Técnica, Concluído, Liberada parcial e Negado. O valor volta junto com o restante do filtro.
- [ ] A grade mantém a Qtd. pendente da ordem e mostra a Qtd. pendente PCFI: quantidade do item na OC menos o registrado depois da conferência. Só a PCFI cancelada fica de fora.
- [ ] Na inspeção, a frase de quantidade diz o recebido nesta conferência contra a quantidade do pedido. No item 6329, 220 PC de 320 PC, e não de 100 PC.
