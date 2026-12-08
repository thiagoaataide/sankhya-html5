# PCFI — contagem anterior

## Problem Statement

Quem fez a contagem pode ter digitado uma quantidade e, ainda com a PCFI
em Aguardando Inspeção, perceber que a quantidade física era outra. Hoje a
contagem gravada é substituída sem deixar o valor anterior. A correção precisa
reabrir essa contagem, só para quem contou e só nesse status, e guardar a
contagem que deixa de valer.

## Goals

- [ ] O conferente que gravou a contagem consegue corrigi-la enquanto a PCFI
      está em Aguardando Inspeção (`AI`).
- [ ] A contagem que deixa de valer fica inteira em `AD_PCFICONT`, como
      histórico e auditoria.
- [ ] A PCFI continua a mesma. O status permanece `AI` e a inspeção passa a
      ver a quantidade nova.

## Out of Scope

| Item | Motivo |
| --- | --- |
| Corrigir fora de `AI` | Depois da inspeção a PCFI já pode ter sido negada, concluída ou enviada para aprovação técnica. A contagem não volta. |
| Outro usuário, supervisor ou grupo reabrir | Só o `CODUSUQTDE` corrige a própria contagem. |
| Tabela de diferença (quantidade anterior e nova na mesma linha) | A auditoria é a cópia da contagem, não um par de valores. |
| Reaproveitar `AD_PCFIHIS` | Essa instância já é o histórico de movimentação. A contagem anterior é outra coisa. |
| Copiar foto, embalagem, divergência ou observação | Isso é inspeção, e a inspeção ainda não aconteceu. |
| Tela nativa para editar `AD_PCFICONT` | A tabela é gravada pelo gadget. Não há manutenção manual. |
| Painel para consultar o histórico na tela | A auditoria mora na tabela. A tela da correção mostra a contagem atual para ser ajustada. |
| Nova PCFI, novo status ou mudança nos campos calculados | A correção atualiza a quantidade da PCFI que já existe. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Instância | `AD_PCFICONT` | Cópia da contagem, não uma tabela de correção. | y |
| Quem corrige | Usuário logado = `CODUSUQTDE` | Foi o que contou. | y |
| Quando | Somente `STATUSPCFI = AI` | Único momento em que a contagem ainda pode ser desfeita antes da inspeção seguir. | y |
| O que vai para a tabela | Todos os itens da contagem atual, inclusive os que não mudaram | É a réplica da contagem, não só a linha alterada. | y |
| Agrupamento | O mesmo `NUCONTAGEM` em todas as linhas daquela correção | Uma correção nova gera outro número. | y |
| Data arquivada | `DHCONT` recebe o `DHCONCQTDE` da contagem copiada | É a data em que aquela contagem foi feita. | y |
| Data vigente | `DHCONCQTDE` da PCFI passa a ser o momento da correção | A contagem que vale tem a data nova. `CODUSUQTDE` não muda. | y |
| Primeira conferência | Não grava `AD_PCFICONT` | Ainda não existe contagem anterior. | y |
| Transação | Cada gravação segue o `saveRecord` atual, sem transação única | O gadget já salva cabeçalho e itens em chamadas separadas. | y |
| `NUCONTAGEM` | Maior valor já gravado + 1; se a tabela estiver vazia, 1 | Um número só, repetido nas linhas da mesma correção. | y |
| Concorrência | Vale a trava de conferência que a tela já usa | Duas correções ao mesmo tempo da mesma PCFI não são o caso. | y |

**Open questions:** none.

---

## User Stories

### P1: Corrigir a própria contagem ⭐ MVP

**User Story**: Como conferente, quero reabrir a contagem que eu finalizei e
trocar a quantidade errada, para a inspeção seguir com a quantidade física.

**Why P1**: Sem isso o erro de contagem só se resolve fora do fluxo.

**Acceptance Criteria**:

1. WHEN a PCFI está `AI` e o usuário logado é o `CODUSUQTDE` THEN o sistema SHALL mostrar o botão Corrigir contagem nessa PCFI.
2. WHEN a PCFI não está `AI` THEN o sistema SHALL omitir o botão e SHALL recusar a gravação da correção.
3. WHEN o usuário logado não é o `CODUSUQTDE` THEN o sistema SHALL omitir o botão.
4. WHEN o conferente confirma a correção THEN o sistema SHALL copiar cada item da contagem atual para `AD_PCFICONT` antes de alterar a PCFI.
5. WHEN a cópia é gravada THEN cada linha SHALL levar `NUPCFI`, `SEQUENCIA`, `NUNOTAOC`, `SEQITEMOC`, `CODPROD`, `CONTROLE`, `QTDRECEBIDA`, `CODUSU` igual ao `CODUSUQTDE` e `DHCONT` igual ao `DHCONCQTDE` daquela contagem, todas com o mesmo `NUCONTAGEM`.
6. WHEN a cópia termina THEN o sistema SHALL gravar a quantidade nova no item, SHALL manter `STATUSPCFI` em `AI` e SHALL manter o `CODUSUQTDE`.
7. WHEN a correção é gravada THEN o sistema SHALL atualizar `DHCONCQTDE` para o momento da correção.
8. WHEN a mesma PCFI é corrigida de novo THEN o sistema SHALL usar outro `NUCONTAGEM` e SHALL copiar a contagem que estava valendo.
9. WHEN a conferência é gravada pela primeira vez THEN o sistema SHALL não inserir linha em `AD_PCFICONT`.
10. WHEN um item da contagem não muda de quantidade THEN o sistema SHALL ainda assim copiar esse item.

**Independent Test**: Uma PCFI `AI` do próprio conferente mostra o botão. Ao
salvar 8 no lugar de 10, `AD_PCFICONT` fica com 10 e o item da PCFI fica com 8,
ainda em `AI`. Outro usuário, ou a mesma PCFI já concluída, não vê o botão.

---

## Edge Cases

- WHEN o controle do item está vazio THEN o sistema SHALL copiar `CONTROLE` vazio.
- WHEN `AD_PCFICONT` não tem linhas THEN a primeira correção SHALL usar `NUCONTAGEM` 1.
- WHEN a cópia de um item falha THEN o sistema SHALL interromper a correção e SHALL mostrar a falha de salvamento já usada pela tela, sem seguir para a quantidade nova.
- WHEN a PCFI está `C`, `AT`, `N` ou `CA` THEN o sistema SHALL não copiar contagem e SHALL não alterar quantidade.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| CONT-01 | Dicionário `AD_PCFICONT` importável | Entregue com o arquivo | Arquivo pronto |
| CONT-02 | P1: botão só em `AI` para o `CODUSUQTDE` | Tasks | Pending |
| CONT-03 | P1: fora de `AI`, sem botão e sem gravação | Tasks | Pending |
| CONT-04 | P1: outro usuário sem botão | Tasks | Pending |
| CONT-05 | P1: cópia da contagem inteira | Tasks | Pending |
| CONT-06 | P1: quantidade nova, status `AI`, mesmo conferente | Tasks | Pending |
| CONT-07 | P1: `DHCONCQTDE` da correção | Tasks | Pending |
| CONT-08 | P1: nova correção, novo `NUCONTAGEM` | Tasks | Pending |
| CONT-09 | P1: primeira conferência não gera histórico | Tasks | Pending |
| CONT-10 | P1: item sem mudança também é copiado | Tasks | Pending |

**Coverage:** 10 requisitos. CONT-01 está no arquivo de importação. CONT-02 a CONT-10 esperam a fase Execute.

O arquivo para importar no dicionário é `link/metadados/Metadados_AD_PCFICONT.zip`. A instância é `AD_PCFICONT`, categoria PCFI, chave `NULINHA` com numeração automática. `NUCONTAGEM` não é automático: o gadget repete o mesmo número nas linhas de uma correção.

---

## Success Criteria

- [ ] O zip importa a instância `AD_PCFICONT` no Sankhya.
- [ ] Só o conferente vê Corrigir contagem, e só com a PCFI em `AI`.
- [ ] Depois da correção, a contagem antiga está em `AD_PCFICONT` e a PCFI permanece `AI` com a quantidade nova.
