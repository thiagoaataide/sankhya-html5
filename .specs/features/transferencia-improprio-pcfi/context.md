# Transferência do impróprio na confirmação da compra — Context

**Gathered:** 2026-12-02
**Spec:** `.specs/features/transferencia-improprio-pcfi/spec.md`
**Status:** Spec fechado em 2026-12-02

---

## Feature Boundary

Na confirmação da nota de compra de produto, transferir a quantidade imprópria ainda não marcada das PCFIs da ordem ligada a essa nota. A compra entra como hoje. A transferência nasce da clonagem de uma `TGFCAB` modelo. O local de destino fica em preferência. O item da PCFI fica marcado para a entrada parcial não repetir a saída.

---

## Implementation Decisions

### Amarração

- A nota confirmada acha a ordem em `VGFVARDIF`: `NUNOTA` da compra, `NUNOTAORIG` do pedido.
- As PCFIs são as da ordem (`NUNOTAOC`) com `STATUSPCFI = C`.
- Sem PCFI, ou sem PCFI concluída, a compra confirma e não há transferência. O que não saiu fica no fluxo manual.
- Soma a `QTDIMPROPRIA` dos itens impróprios dessas PCFIs que ainda não foram marcados.
- Não casa pelo número da NF digitado na PCFI.

### Quantidade e documento

- Transfere a `QTDIMPROPRIA` do item. Doze recebidas e quatro impróprias transferem quatro.
- Uma nota de transferência por nota de compra.
- Vários produtos viram vários itens dessa mesma transferência. Quantidades do mesmo produto, controle e local de origem somam num item.

### Falha

- Qualquer falha da transferência desfaz a confirmação da compra.
- O marcador só permanece se a transferência permanecer.

### Marcador

- Campo `AD_PCFIITE.TRFIMPROP` (`S`/`N`), rótulo **Impróprio transferido**.
- A regra grava `S` nos itens que entraram na soma.
- Na lista de itens da PCFI o campo aparece somente leitura. A conferência não oferece marcação manual.

### Parâmetros

- `MODCABIMPROP`: `NUNOTA` da `TGFCAB` modelo. A regra clona o cabeçalho inteiro. Empresa, parceiro, série, natureza e TOP vêm dessa nota.
- Os itens do modelo não são copiados. Os itens da transferência são os produtos impróprios.
- `LOCTRFIMPROP`: local de destino.
- Origem: `TGFITE.CODLOCALORIG` do item da compra com o mesmo produto e controle. Itens diferentes podem ter locais diferentes.
- Destino no item: `CODLOCALDEST`.

### Agent's Discretion

- Texto exato da mensagem quando a confirmação desfaz, desde que diga a causa (modelo ausente, nota modelo inexistente, modelo que não é transferência, local, produto ausente na nota ou saldo).
- Agrupamento técnico da soma, desde que o documento final tenha um item por produto, controle e local de origem.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma. As quatro decisões em aberto foram fechadas em 2026-12-02.

---

## Specific References

- Exemplo: ordem com 24, entrada de 12, as 12 declaradas impróprias. A compra fica com 12. A transferência leva as 12.
- Código de referência da PCFI: `AD_PCFI`, `AD_PCFIITE.IMPROPRIO`, `AD_PCFIITE.QTDIMPROPRIA`.
- Código de referência da confirmação no GET_LINK: `RegraNegocio`, com `CabecalhoNota.confirmando.nota`.

---

## Deferred Ideas

- Desfazer a transferência no cancelamento da compra.
- Gerar transferência quando a inspeção grava impróprio depois da nota já confirmada.
- PCFI de serviço.
