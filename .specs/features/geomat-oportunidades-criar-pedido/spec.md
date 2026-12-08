# Criar pedido a partir da oportunidade Zoho

## Problem Statement

A Central do CRM já concilia parceiro, cabeçalho e produtos, mas o botão Criar pedido não gera a nota. O operador precisa disparar o utilitário Java da instância `AD_ZOHOOPO`, receber o `NUNOTA` e vê-lo na coluna Pedido.

## Goals

- [ ] Na Central do CRM, Criar pedido chama o botão de ação Java de `AD_ZOHOOPO` uma vez por oportunidade completa.
- [ ] A coluna Pedido mostra o `NUNOTA` gravado em `AD_ZOHOOPO` depois dessa chamada.
- [ ] A Central não chama o botão quando faltar dado obrigatório, quando a avaliação já recusa o item, ou quando a oportunidade já tiver `NUNOTA`.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Montar `CACSP.incluirNota` na Central do CRM | O Java inclui a nota. A Central só aciona o botão. |
| Campo de local de estoque, `CODVOL`, controle e `TIPMOV` na tela | Menor entrega. O utilitário Java resolve. |
| Confirmar a nota | A entrega é a inclusão e a guarda do `NUNOTA`. |
| Alterar `STATUS` ou `MENSAGEM` em `AD_ZOHOOPO` | A coluna Pedido mostra o resultado. |
| Abrir a Central de Notas | A apresentação é a coluna Pedido da Central do CRM. |
| Ler `AD_TGFKITZOHO`, `AD_TGFKITITE` ou `AD_ZOHOTKN` para disparar o botão | A validação da Central usa `AD_ZOHOOPO`, `AD_ZOHOITE` e `AD_ZOHOITECOMP`. |
| Gravar `TGFCAB` ou `TGFITE` com `saveRecord` | A geração fica no botão Java. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem aciona | A Central do CRM, no botão Criar pedido da fila `GEOMAT_Oportunidades_Zoho` | O usuário fechou: o botão Java existe em `AD_ZOHOOPO` e a Central do CRM o aciona. | y |
| Como aciona | `ActionButtonsSP.executeJava` | Mesmo serviço já usado pela Apuração de Faturas. | y |
| O que o Java faz | Inclui o pedido, define local, unidade, controle e TOP, e usa o dia da criação como `DTNEG` | O usuário escolheu o utilitário Java para não mapear esses campos na tela. | y |
| Parceiro e cabeçalho obrigatório | `CODPARCPED`, `CODEMP`, `CODTIPOPER`, `CODTIPVENDA`, `CODVEND`, `CODCENCUS`, `CODNAT` precisam estar salvos | Lista fechada. Vazio bloqueia o clique. | y |
| `CODPROJ` | Opcional. Vazio não bloqueia o clique. | "Preenchido levamos, se não ignoramos." Quem envia ao pedido é o Java. | y |
| Itens que liberam o clique | A mesma regra da avaliação: produto vinculado e quantidade válida. Preço negativo é recusado. Não há uma segunda checagem de preço maior que zero. | A avaliação já validava o valor unitário antes de gravar. | y |
| Quem grava o `NUNOTA` | A classe `Acoes.Zoho.CriarPedido` grava `AD_ZOHOOPO.NUNOTA` depois do `incluirAlterarItem`. A Central relê a linha. | O botão Java foi criado no projeto GET_GEOMAT. | y |
| Preço do item | `incluirAlterarItem(..., inicializaProdutos = false)`, com `VLRUNIT` e `VLRTOT` já preenchidos | O quarto argumento ligado troca o valor pelo preço do cadastro. | y |
| Local e unidade | `CODLOCALPADRAO` e `CODVOL` do produto. Sem um dos dois, o botão recusa antes de incluir a nota. Controle vai em branco. | O Java resolve o que a tela não mapeia. Produto sem local padrão não tem de onde tirar o estoque. | y |
| Código do botão na Central | `actionID` 68, classe `Acoes.Zoho.CriarPedido` | Informado pelo usuário. | y |
| Falha do botão | A Central mostra a mensagem devolvida e não grava `NUNOTA` por conta própria | Evita número inventado na tela. | y |
| Origem dos dados | Tabelas já salvas. Alteração não salva não aciona o botão. | O pedido sai do que está gravado. | y |

**Open questions:** nenhuma.

---

## User Stories

### P1: Acionar o Java e mostrar o NUNOTA ⭐ MVP

**User Story**: Como operador da Central do CRM, quero acionar o botão Java da oportunidade salva para ver o número do pedido na coluna Pedido.

**Why P1**: É o único resultado que a tela ainda não entrega.

**Acceptance Criteria**:

1. WHEN o operador aciona Criar pedido na Central do CRM AND `AD_ZOHOOPO.NUNOTA` está vazio AND a avaliação não tem alteração pendente AND o cabeçalho obrigatório está salvo AND cada item salvo produz linha válida THEN a Central SHALL chamar `ActionButtonsSP.executeJava` uma vez, com o `actionID` do botão de `AD_ZOHOOPO`, o cabeçalho, a chave `NUNICO` e as linhas no parâmetro `ITENS`.
2. WHEN a chamada termina AND `AD_ZOHOOPO.NUNOTA` da oportunidade está preenchido THEN a Central SHALL mostrar esse valor na coluna Pedido.
3. WHEN a chamada termina AND `AD_ZOHOOPO.NUNOTA` continua vazio THEN a Central SHALL mostrar a mensagem devolvida pelo botão AND SHALL não gravar um número próprio.

**Independent Test**: Numa oportunidade completa e sem `NUNOTA`, Criar pedido dispara o `actionID` uma vez. Depois da gravação feita pelo Java, a coluna Pedido mostra o `NUNOTA` relido de `AD_ZOHOOPO`.

---

### P1: Não acionar o botão com dados incompletos ⭐ MVP

**User Story**: Como operador, quero que a Central recuse o clique quando a oportunidade não fecha, para o Java não receber um pedido pela metade.

**Why P1**: A regra de produto continua na Central, mesmo com a inclusão no Java.

**Acceptance Criteria**:

1. WHEN falta `CODPARCPED`, `CODEMP`, `CODTIPOPER`, `CODTIPVENDA`, `CODVEND`, `CODCENCUS` ou `CODNAT` THEN a Central SHALL não chamar o botão AND SHALL dizer qual campo falta.
2. WHEN um item tem `CODPROD` THEN a Central SHALL chamar o botão com esse produto, `VLRUNITZOHO` e `QTDNEGZOHO` AND SHALL não exigir os componentes desse item.
3. WHEN um item não tem `CODPROD` AND não existe componente `ATIVO = S` THEN a Central SHALL não chamar o botão.
4. WHEN um item não tem `CODPROD` AND algum componente `ATIVO = S` está sem `CODPROD`, com quantidade que não seja maior que zero ou com preço negativo THEN a Central SHALL não chamar o botão.
5. WHEN `AD_ZOHOOPO.NUNOTA` já está preenchido THEN a Central SHALL não chamar o botão AND SHALL manter esse número na coluna Pedido.
6. WHEN a avaliação aberta tem alteração não salva THEN a Central SHALL não chamar o botão AND SHALL pedir para salvar a avaliação antes.
7. WHEN o operador aciona Criar pedido enquanto a chamada ainda corre THEN a Central SHALL ignorar o segundo acionamento.
8. WHEN o botão recusa THEN a Central SHALL manter `AD_ZOHOOPO.NUNOTA` como estava AND SHALL mostrar a mensagem devolvida.

**Independent Test**: Com um item sem produto vinculado, `ActionButtonsSP.executeJava` não é chamado. Com `NUNOTA` já gravado, também não.

---

## Edge Cases

- WHEN o `CODPROD` do item contém só espaço THEN a Central SHALL tratá-lo como vazio e avaliar os componentes.
- WHEN `ATIVO` do componente é nulo ou diferente de `S` THEN a Central SHALL ignorar esse componente na validação.
- WHEN a oportunidade não tem item em `AD_ZOHOITE` THEN a Central SHALL não chamar o botão.
- WHEN `CODPROJ` é zero ou vazio THEN a Central SHALL não bloquear o clique por causa do projeto.
- WHEN o Java recusa por local, unidade, controle ou TOP THEN a Central SHALL tratar como recusa do botão: mostra a mensagem e não grava `NUNOTA`.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| PED-01 | P1: Acionar o Java e mostrar o NUNOTA | Specify | Pending |
| PED-02 | P1: Acionar o Java e mostrar o NUNOTA | Specify | Pending |
| PED-03 | P1: Acionar o Java e mostrar o NUNOTA | Specify | Pending |
| PED-04 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-05 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-06 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-07 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-08 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-09 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-10 | P1: Não acionar o botão com dados incompletos | Specify | Pending |
| PED-11 | P1: Não acionar o botão com dados incompletos | Specify | Pending |

**Coverage:** 11 requisitos, 0 mapeados para tarefas, 11 sem tarefa. O `actionID` e os parâmetros continuam sem requisito de chamada enquanto o código do botão não chegar.

---

## Success Criteria

- [ ] Na Central do CRM, uma oportunidade completa dispara uma vez o botão Java de `AD_ZOHOOPO`.
- [ ] A coluna Pedido mostra o `NUNOTA` relido de `AD_ZOHOOPO`.
- [ ] Cabeçalho incompleto, item sem produto vinculado ou `NUNOTA` já preenchido não disparam o botão.
- [ ] A Central não chama `CACSP.incluirNota` e não pede local de estoque ao operador.
