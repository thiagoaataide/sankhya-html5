# Criar pedido Zoho — contexto

**Gathered:** 2026-11-24
**Spec:** `.specs/features/geomat-oportunidades-criar-pedido/spec.md`
**Status:** A Central do CRM aciona a ação 68.

---

## Feature Boundary

Na Central do CRM, a fila HTML5 `Geomat/GEOMAT_Oportunidades_Zoho`, o botão Criar pedido aciona o botão de ação Java colocado na instância `AD_ZOHOOPO`. O Java inclui o pedido. A fila relê `AD_ZOHOOPO.NUNOTA` e mostra o número na coluna Pedido.

A tela não chama `CACSP.incluirNota` e não ganha campo de local de estoque.

---

## Implementation Decisions

### Quem aciona

- O operador clica em Criar pedido na Central do CRM.
- A chamada é `ActionButtonsSP.executeJava` com o `actionID` 68 e os dados já resolvidos pela avaliação: parceiro, cabeçalho, projeto quando houver, e as linhas no parâmetro `ITENS`.
- O botão de ação está na instância `AD_ZOHOOPO`. O código do botão ainda não foi informado.

### Quem gera o número

- A classe é `Acoes.Zoho.CriarPedido`, no projeto GET_GEOMAT.
- Ela não relê `AD_ZOHOITE` nem `AD_ZOHOITECOMP`. Recebe os dados, inclui o pedido com `CACHelper.incluirAlterarItem` e o quarto argumento `inicializaProdutos` em `false`, e só consulta a oportunidade para não duplicar `NUNOTA`.
- Em seguida grava `AD_ZOHOOPO.NUNOTA`.
- O `actionID` cadastrado no Sankhya é 68.

### O que a Central ainda barra antes da chamada

- Cabeçalho obrigatório salvo: `CODPARCPED`, `CODEMP`, `CODTIPOPER`, `CODTIPVENDA`, `CODVEND`, `CODCENCUS`, `CODNAT`.
- `CODPROJ` continua opcional.
- Item com `CODPROD`: a linha usa esse produto, `VLRUNITZOHO` e `QTDNEGZOHO`. Componentes desse item não entram.
- Item sem `CODPROD`: uma linha por componente ativo, com o `CODPROD`, `VLRUNIT` e `QTDNEG` já gravados.
- A avaliação já valida vínculo de produto, quantidade e preço negativo. A criação do pedido não repete uma checagem de preço maior que zero.
- Avaliação com alteração não salva, `NUNOTA` já preenchido ou clique repetido não disparam o botão.

### Agent's Discretion

Nenhuma até chegar o código do botão. Sem o `actionID` e os parâmetros, a chamada não é desenhada.

### Declined / Undiscussed Gray Areas → Assumptions

O caminho de mapear local, unidade e controle na tela foi descartado. Essas três responsabilidades ficam no Java.

---

## Specific References

- Central do CRM: `Geomat/GEOMAT_Oportunidades_Zoho`, botão `#createOrderButton`.
- Chamada existente no repositório: `facilita/apuracao-faturas/javascript/script.js`, função `acionarBotaoJava`.
- Instância do botão: `AD_ZOHOOPO`.

---

## Deferred Ideas

- Confirmar a nota depois de criada.
- Alterar `STATUS` ou `MENSAGEM` da oportunidade.
- Abrir a Central de Notas no `NUNOTA` gerado.
- Campo de local de estoque na Central do CRM.
