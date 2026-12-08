# Transferência do impróprio na confirmação da compra

## Problem Statement

A compra do produto impróprio entra no local da nota e fica misturada com o estoque bom. A PCFI já guarda a quantidade imprópria, mas ninguém tira esse saldo do local de entrada quando a nota confirma.

## Goals

- [ ] Na confirmação da nota de compra, a quantidade imprópria ainda não transferida das PCFIs da ordem sai do local da entrada e entra no local configurado.
- [ ] A compra em si não muda de quantidade, preço ou local. A transferência é outro documento, na mesma confirmação.
- [ ] Cada item de PCFI impróprio é transferido uma vez. A entrada parcial seguinte não leva de novo o que já saiu.

## Out of Scope

| Feature | Reason |
| --- | --- |
| PCFI de serviço e item de serviço (`USOPROD = S`) | Esta regra é só produto. |
| Nota que não é compra (`TIPMOV` diferente de `C`) | O gatilho é a entrada da nota de compra. |
| NF-e da transferência | O modelo é transferência entre locais, sem documento eletrônico. |
| Alterar quantidade, preço ou local da nota de compra | A compra confirma como hoje. |
| Usuário marcar ou desmarcar o impróprio transferido na conferência | Quem marca é a regra, depois da transferência. |
| Cancelar a compra e desfazer a transferência | Fora desta entrega. |
| Recalcular se a quantidade imprópria mudar depois de marcada | O item marcado não entra de novo. |
| Projeto fora do GET_LINK e da lista de itens da PCFI | A regra é Java. A tela só mostra o marcador. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Amarração nota → ordem | `VGFVARDIF.NUNOTA` é a nota de compra. `NUNOTAORIG` é a ordem. A PCFI entra por `AD_PCFI.NUNOTAOC = NUNOTAORIG`. | Definido em 2026-12-02. A PCFI não guarda o `NUNOTA` da compra. | y |
| Quais PCFIs entram | Só PCFI com `STATUSPCFI = C` (Concluído). Soma a `QTDIMPROPRIA` dos itens com `IMPROPRIO = S`, `QTDIMPROPRIA > 0` e `TRFIMPROP <> S`. | Definido em 2026-12-02. Inspeção, aprovação, negativa ou cancelada não disparam a transferência. | y |
| Quantidade | A `QTDIMPROPRIA` do item, inteira. Não limita à quantidade desta nota. | 12 recebidas e 4 impróprias transferem 4. A soma da ordem foi pedida assim. | y |
| Ordem sem PCFI, ou sem PCFI concluída | A compra confirma e a regra não gera transferência. O impróprio que não saiu fica para o fluxo manual que já existe. | Definido em 2026-12-02. | y |
| Falha da transferência | Desfaz a confirmação da compra. | Definido em 2026-12-02. | y |
| Documento | Uma transferência por nota de compra. Um item para cada produto, controle e local de origem, com a soma das quantidades. | Definido em 2026-12-02. | y |
| Local de origem | `TGFITE.CODLOCALORIG` do item da compra com o mesmo produto e o mesmo controle. Itens diferentes da mesma nota podem apontar locais diferentes. | Definido em 2026-12-02. A entrada não é um local único para a nota inteira. | y |
| Local de destino | `CODLOCALDEST` do item da transferência, com o código da preferência `LOCTRFIMPROP`. | Transferência do Sankhya usa origem e destino no item. | y |
| Cabeçalho da transferência | Clona a `TGFCAB` inteira do `NUNOTA` em `MODCABIMPROP`. Empresa, parceiro, série, natureza e TOP vêm desse cabeçalho. Os itens do modelo não entram na transferência. | Corrigido em 2026-12-02. O parâmetro não é uma TOP. É uma nota modelo para clonar. | y |
| Momento do impróprio | Na confirmação, só entra PCFI já concluída. Se a conclusão acontecer depois, a transferência automática não roda. O saldo fica para o fluxo manual. | Definido em 2026-12-02. O gatilho é a confirmação da compra. | y |
| Cancelamento da compra | Fora desta entrega. O Sankhya exige saldo para cancelar a compra, então o usuário cancela antes a transferência, como já faz no processo manual. | Definido em 2026-12-02. A regra só automatiza a transferência que hoje sai depois da compra. | y |
| Preferência ausente, modelo inexistente, modelo que não é transferência (`TIPMOV <> T`), local de destino igual ao de origem, ou quantidade imprópria sem saldo | A confirmação da compra falha com mensagem objetiva e desfaz. | O cabeçalho clonado precisa ser a transferência cadastrada. | y |

**Open questions:** nenhuma. Todas as linhas desta tabela estão confirmadas.

---

## Parâmetros e regra

Chave de preferência com no máximo 15 caracteres. Tipo inteiro.

| Chave | Tamanho | Conteúdo |
| --- | --- | --- |
| `MODCABIMPROP` | 12 | `NUNOTA` da `TGFCAB` modelo. A regra clona esse cabeçalho inteiro |
| `LOCTRFIMPROP` | 12 | `CODLOCAL` de destino do impróprio |

Regra a cadastrar no GET_LINK, no mesmo ponto das regras de confirmação:

`RegraNegocio.TransfereImproprioNaConfirmacao`

Dispara quando `CabecalhoNota.confirmando.nota` está verdadeiro. Se a nota de compra não passar por esse barramento, o comportamento abaixo permanece e o gancho é trocado no design.

Marcador no item da PCFI: `AD_PCFIITE.TRFIMPROP`, `S` ou `N`. Rótulo: **Impróprio transferido**. Nasce `N`. A regra grava `S` na mesma transação da transferência.

---

## User Stories

### P1: Transferir o impróprio ao confirmar a compra

**User Story**: Como compras, quero que a confirmação da nota de produto leve o impróprio da PCFI para o local configurado, para o estoque bom não ficar com material impróprio.

**Why P1**: É o resultado da feature. Sem a transferência, a compra continua misturando o impróprio no local de entrada.

**Acceptance Criteria**:

1. WHEN a nota de compra (`TIPMOV = C`) é confirmada AND `VGFVARDIF` liga essa nota a uma ordem AND essa ordem tem item de PCFI concluída (`STATUSPCFI = C`), de produto (`USOPROD <> S`), com `IMPROPRIO = S`, `QTDIMPROPRIA > 0` e `TRFIMPROP <> S` THEN the system SHALL clonar a `TGFCAB` de `MODCABIMPROP` e SHALL lançar nessa nota a soma dessa quantidade, saindo do `TGFITE.CODLOCALORIG` do item da compra com o mesmo produto e controle e entrando no local `LOCTRFIMPROP`. Os itens da nota modelo SHALL NOT ser copiados.
2. WHEN a mesma nota tem mais de um produto impróprio THEN the system SHALL gerar uma única transferência, com um item por produto, controle e local de origem.
3. WHEN a ordem tem duas PCFIs e a primeira nota já transferiu o item da primeira THEN the system SHALL transferir, na nota seguinte, só os itens com `TRFIMPROP <> S`.
4. WHEN a nota confirmada não é compra, ou o item é serviço, ou a ordem não tem PCFI, ou nenhuma PCFI dessa ordem está concluída, ou não há quantidade imprópria pendente THEN the system SHALL confirmar a compra como hoje e SHALL NOT gerar transferência.
5. WHEN a transferência é gerada THEN the system SHALL manter quantidade, preço e local da nota de compra.

**Independent Test**: Ordem com 24. PCFI com 12 recebidas e 12 impróprias. Confirmar a compra das 12. A compra fica com 12 no local de entrada. A transferência leva 12 desse local para o local da preferência. Uma segunda PCFI da mesma ordem, com 4 impróprias ainda não marcadas, só transfere na próxima confirmação.

---

### P1: Marcar o item que já saiu

**User Story**: Como compras, quero ver no item da PCFI se o impróprio já foi transferido, para a entrada parcial não tirar a mesma quantidade outra vez.

**Why P1**: Sem o marcador, a segunda nota da mesma ordem soma de novo a PCFI anterior.

**Acceptance Criteria**:

1. WHEN a transferência daquele item é gerada na confirmação THEN the system SHALL gravar `AD_PCFIITE.TRFIMPROP = S` nos itens cuja quantidade entrou na soma.
2. WHEN a confirmação desfaz THEN the system SHALL NOT deixar `TRFIMPROP = S` nem a transferência.
3. WHEN o item da PCFI é exibido na lista de itens THEN the system SHALL mostrar **Impróprio transferido** somente leitura.

**Independent Test**: Confirmar a compra parcial, ver `S` no item transferido e `N` no item da PCFI que ainda não entrou. Forçar um erro na transferência e ver o item continuar `N`, com a compra desconfirmada.

---

### P1: Falhar a confirmação junto com a transferência

**User Story**: Como compras, quero que a nota não confirme se o impróprio não foi para o local de destino, para não ficar estoque bom sem a saída correspondente.

**Why P1**: A transferência acontece na confirmação. Se ela falha e a compra fica, o impróprio permanece no local de entrada sem aviso operacional.

**Acceptance Criteria**:

1. WHEN existe impróprio de PCFI concluída para transferir AND (`MODCABIMPROP` ou `LOCTRFIMPROP` está vazia, o `NUNOTA` do modelo não existe, o cabeçalho clonado não é transferência (`TIPMOV <> T`), ou o local de destino é igual ao `CODLOCALORIG` daquele item) THEN the system SHALL impedir a confirmação da compra e SHALL mostrar a causa.
2. WHEN a geração da transferência falha THEN the system SHALL desfazer a confirmação da compra e SHALL NOT gravar `TRFIMPROP = S`.

**Independent Test**: Tirar o local da preferência e confirmar. A compra não confirma e nenhum item fica marcado. Recolocar a preferência e confirmar de novo transfere uma vez.

---

## Edge Cases

- WHEN a quantidade imprópria já gravada é maior que a quantidade deste produto na nota THEN the system SHALL tentar transferir a `QTDIMPROPRIA` inteira. Se o estoque ou a validação da transferência recusar, a confirmação da compra desfaz.
- WHEN a ordem não tem PCFI, ou a PCFI ainda não está `C` THEN the system SHALL confirmar a compra e SHALL NOT gerar transferência. Esse impróprio fica para o fluxo manual.
- WHEN a mesma nota tem itens em locais diferentes THEN the system SHALL usar o `TGFITE.CODLOCALORIG` de cada item. Locais diferentes entre itens SHALL NOT impedir a confirmação.
- WHEN origem e destino do mesmo item são o mesmo local THEN the system SHALL impedir a confirmação.
- WHEN o usuário cancela a compra depois THEN o Sankhya exige o saldo. O usuário cancela a transferência antes, como no processo manual. Esta regra SHALL NOT desfazer a transferência.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| TRF-01 | P1: Transferir o impróprio ao confirmar a compra | Specify | Pending |
| TRF-02 | P1: Marcar o item que já saiu | Specify | Pending |
| TRF-03 | P1: Falhar a confirmação junto com a transferência | Specify | Pending |

**Coverage:** 3 total, 0 mapped to tasks, 3 unmapped.

---

## Success Criteria

- [ ] Compra de 12 com 12 impróprias confirma as 12 e transfere as 12 para o local da preferência.
- [ ] Segunda entrada da mesma ordem não transfere o item já marcado.
- [ ] Erro na transferência deixa a compra desconfirmada e o item desmarcado.
- [ ] Nota sem PCFI, sem impróprio, ou de serviço, confirma como hoje.
