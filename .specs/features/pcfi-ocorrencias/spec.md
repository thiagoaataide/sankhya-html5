# Ocorrências da PCFI

## Problem Statement

Atraso, entrega parcial, divergência, item impróprio, embalagem avariada e negativa da PCFI já nascem na conferência, mas ficam espalhados no cabeçalho e nos itens. Quem gere o fornecedor não tem um registro próprio desses desvios para ler depois.

## Goals

- [ ] Cada gravação de etapa persiste as ocorrências dos desvios que acabaram de ser gravados.
- [ ] O botão **Avaliar** abre um modal só de leitura, com as ocorrências e os dados dos itens da PCFI (quantidades, impróprio, notas).
- [ ] O catálogo abaixo é a lista fechada do que vira ocorrência.

## Catálogo

Confirmado em 2026-12-02. Só o desvio gera linha. Conferência no prazo, sem parcial e sem os desvios abaixo, não gera ocorrência. Um item pode gerar mais de uma linha.

| Ocorrência | Dispara quando | Nível |
| --- | --- | --- |
| Atraso na entrega | Primeira gravação da quantidade, se o dia registrado da PCFI é posterior a `DTPREVENT`. A correção não cria e não remove essa linha | PCFI |
| Entrega parcial | Gravação da quantidade, por item. Vale quantidade menor que a pendente (200 conferidos como 195) e item que não veio (quantidade zero ou de fora da PCFI). A linha fica ligada à PCFI e ao item | Item |
| Divergência | Gravação da qualidade, item com quantidade recebida maior que zero e divergência `E`, `Q` ou `A`. Um tipo só; o código e a observação do item são o detalhe | Item |
| Item impróprio | Gravação da qualidade, item com `IMPROPRIO = S` | Item |
| Embalagem avariada | Gravação da qualidade, item com `EMBALAGEM = A` | Item |
| PCFI negada | Negativa da PCFI inteira (`STATUSPCFI = N`), com o motivo. Vale no recebimento e na qualidade. A letra gravada é `N` | PCFI |

## Out of Scope

| Feature | Reason |
| --- | --- |
| Formulário para lançar ocorrência à mão | O fato já foi respondido na etapa. A linha nasce na gravação. |
| Parecer, nota ou bloqueio de compras dentro do **Avaliar** | O modal só exibe. Não altera PCFI nem ocorrência. |
| Linha de "entrega limpa" | Entrega no prazo e sem erro é a PCFI concluída sem ocorrência. |
| Atraso pintado na grade antes de existir PCFI | Pedido vencido e ainda não conferido. Não é fato de recebimento. |
| Negativa fiscal (`STATUSFISCAL = N`) | Decisão interna, não falha da entrega. |
| Aprovação técnica e fotos | Fora desta entrega. A aprovação não altera ocorrência já gerada na inspeção. |
| Reverter divergência, impróprio, embalagem, negativa ou atraso | A única reversão é a correção da conferência, e ela só remove a entrega parcial do item cuja quantidade foi completada. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem grava | O sistema, ao persistir a etapa | Q1, 2026-12-02 | y |
| O que o **Avaliar** faz | Só leitura: ocorrências, itens, quantidades e notas | Q2, 2026-12-02 | y |
| Quando nasce a linha | Na gravação da etapa, porque o fato precisa estar persistido para a leitura posterior | Q3, 2026-12-02 | y |
| Catálogo | As seis linhas da tabela acima. A negativa também nasce no recebimento, com a mesma letra `N` | Q4, 2026-12-02; recebimento em 2026-12-02 | y |
| Onde a linha é gravada | No gadget, depois do `saveRecord` da etapa. Sem evento Java | Confirmado em 2026-12-02 | y |
| Entrega parcial | Uma linha por item abaixo da pendente, inclusive o item que não veio | Q5 e Q6, 2026-12-02 | y |
| Reversão | Só na correção da conferência. Se a quantidade daquele item passa a ser a total, a entrega parcial daquele item é removida. Inspeção e aprovação técnica não removem ocorrência | Q5, 2026-12-02 | y |
| Vínculo mínimo da linha | PCFI, item quando a ocorrência é de item, tipo do catálogo, data e hora. A nota permanece na PCFI | Q5, 2026-12-02 | y |
| Item esquecido na correção | A correção da mesma PCFI grava o produto que não tinha linha. Quantidade igual à pendente remove a entrega parcial dele; quantidade ainda menor mantém | Q7, 2026-12-02 | y |
| Atraso | Nasce na primeira conferência se a data registrada da PCFI é posterior a `DTPREVENT`. Correção não cria e não remove | Q8, 2026-12-02 | y |
| Onde o botão **Avaliar** aparece | Na coluna Conferência da ordem, junto de Conferir, Inspecionar e Corrigir contagem. É um olho pequeno, com nome acessível Avaliar, e não alarga a grade. Só aparece quando a ordem já tem PCFI registrada | Q9, 2026-12-02 | y |
| Quem pode abrir o **Avaliar** | Todos com acesso à tela. Sem controle de acesso nesta entrega | Q10, 2026-12-02 | y |

**Open questions:** none.

---

## User Stories

### P1: Registrar o desvio na gravação da etapa ⭐ MVP

**User Story**: Como gestão de compras, quero que cada desvio da conferência fique gravado na hora da etapa para avaliar o fornecedor depois, sem pedir outro lançamento a quem conferiu.

**Why P1**: Sem a linha persistida, atraso, parcial, divergência, impróprio, embalagem e negativa continuam só dentro da PCFI.

**Acceptance Criteria**:

1. WHEN the first quantity save registers a PCFI date after `DTPREVENT` THEN the system SHALL persist one ocorrência `Atraso na entrega` for that PCFI. A later count correction SHALL NOT create or remove that ocorrência.
2. WHEN a quantidade da PCFI é gravada AND um item conferido fica abaixo da quantidade pendente THEN the system SHALL persist one ocorrência `Entrega parcial` for that item, linked to the PCFI, with the date and time of the save.
2a. WHEN a correção da conferência grava a quantidade total daquele item THEN the system SHALL remove the `Entrega parcial` of that item. Inspeção, divergência, impróprio, embalagem, negativa e atraso SHALL NOT be removed by that correction.
2b. WHEN a correção da mesma PCFI informa quantidade para um item que ainda não tinha linha THEN the system SHALL create that item on the same PCFI. WHEN the saved quantity equals the pending quantity THEN the system SHALL remove that item's `Entrega parcial`. WHEN it stays below THEN the system SHALL keep it.
3. WHEN a qualidade do item é gravada AND a quantidade recebida é maior que zero AND a divergência é `E`, `Q` or `A` THEN the system SHALL persist one ocorrência `Divergência` for that item, keeping the divergence code and the item note.
4. WHEN a qualidade do item é gravada AND `IMPROPRIO = S` THEN the system SHALL persist one ocorrência `Item impróprio` for that item.
5. WHEN a qualidade do item é gravada AND `EMBALAGEM = A` THEN the system SHALL persist one ocorrência `Embalagem avariada` for that item.
6. WHEN o recebimento ou a qualidade nega a PCFI inteira THEN the system SHALL persist `STATUSPCFI = N` and one ocorrência `PCFI negada` for that PCFI, keeping the reason. The receipt denial SHALL NOT leave the PCFI as `AI`.
7. WHEN a stage save has none of these deviations THEN the system SHALL NOT persist an ocorrência for that save.
8. WHEN one item has more than one deviation THEN the system SHALL persist one ocorrência per deviation.

**Independent Test**: Gravar uma PCFI atrasada, parcial, com um item em divergência `E`, impróprio e embalagem avariada, e negar outra PCFI. Conferir seis naturezas de linha, e nenhuma linha numa PCFI no prazo, completa e sem desvio.

---

### P1: Ler o dossiê no Avaliar ⭐ MVP

**User Story**: Como gestão, quero um botão **Avaliar** que abra as ocorrências e os dados dos itens sem modificar nada.

**Why P1**: O registro existe para ser lido. A avaliação não é um novo lançamento.

**Acceptance Criteria**:

1. WHEN the order has a registered PCFI THEN the system SHALL show a small eye button in the Conferência column, with accessible name Avaliar, beside the other row actions, without widening the grid.
1a. WHEN the order has no PCFI THEN the system SHALL NOT show Avaliar.
1b. WHEN the user opens **Avaliar** THEN the system SHALL show the persisted ocorrências and the PCFI item data of that order, including received quantity, improper quantity and notes.
2. WHEN the modal is open THEN the system SHALL NOT change the PCFI, the items, or the ocorrências.

**Independent Test**: Abrir **Avaliar** numa PCFI com ocorrências, fechar o modal e confirmar que cabeçalho, itens e ocorrências permanecem iguais.
