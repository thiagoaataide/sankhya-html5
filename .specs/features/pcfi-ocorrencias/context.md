# Ocorrências da PCFI — Context

**Gathered:** 2026-12-02
**Spec:** `.specs/features/pcfi-ocorrencias/spec.md`
**Status:** Implementado no gadget em 2026-12-02. T1–T8 feitas. UAT no Om pendente. Sem evento Java. Metadados `AD_PCFIOCO` já importados.

---

## Feature Boundary

Registro, gerado na gravação das etapas da PCFI, dos desvios usados para ler o comportamento do fornecedor. O modal **Avaliar** só consulta. Não há parecer, nota nem bloqueio nesta entrega.

---

## Implementation Decisions

### Quem grava

- O sistema, no fim da gravação da etapa. Quem confere não preenche outra tela.
- A linha precisa nascer ali porque, depois, a gestão só lê o que ficou persistido.

### O que o Avaliar faz

- Fica na coluna Conferência da grade de ordens, junto de Conferir, Inspecionar e Corrigir contagem.
- É um olho pequeno, com nome acessível Avaliar, e quebra a linha dos botões em vez de alargar a grade.
- Só aparece quando a ordem já tem PCFI registrada. Sem PCFI, não há o que ler.
- Quem acessa a tela pode abrir. Não há permissão nova.
- O modal mostra as PCFIs daquela ordem, com ocorrências e dados dos itens.
- Não modifica nada.

### Quando nasce a linha

- Só no desvio. PCFI no prazo, sem entrega parcial e sem desvio de item ou negativa, não ganha ocorrência.
- "Entrega bem" é a PCFI concluída sem linha de ocorrência.

### Catálogo fechado

| Ocorrência | Disparo | Nível |
| --- | --- | --- |
| Atraso na entrega | Primeira gravação, se a data registrada da PCFI é posterior a `DTPREVENT`. Correção não cria e não remove | PCFI |
| Entrega parcial | Item abaixo da pendente, ou item que não veio | Item |
| Divergência | Item com quantidade recebida > 0 e divergência `E`, `Q` ou `A`. Um tipo; o código e a observação são o detalhe | Item |
| Item impróprio | `IMPROPRIO = S` | Item |
| Embalagem avariada | `EMBALAGEM = A` | Item |
| PCFI negada | `STATUSPCFI = N`, com o motivo. No recebimento e na qualidade. Mesma letra `N` | PCFI |

Quantidade dispara atraso, entrega parcial e, quando o recebimento é negado, a negativa. Qualidade dispara divergência, impróprio, embalagem e negativa.

### Reversão

- A única reversão é a correção da conferência.
- Cada entrega parcial fica ligada à PCFI e ao item, com o tipo do catálogo e a data e hora. A nota continua na PCFI.
- Se a correção muda aquele item para a quantidade total, a ocorrência daquele item sai.
- Inspeção não remove ocorrência. Aprovação técnica, que fica fora desta entrega, também não.
- A correção da mesma PCFI grava o produto que não tinha linha. Quantidade igual à pendente remove a entrega parcial. Quantidade menor mantém. Outra PCFI continua sendo outra entrega.

### Agent's Discretion

- A linha da ocorrência guarda o vínculo: PCFI, item quando for de item, tipo do catálogo e data/hora. Quantidade, nota e observação continuam na PCFI e o modal lê de lá.
- O atraso guarda a data da primeira conferência, porque a correção troca `DHCONCQTDE`.
- Não há evento Java. O gadget grava a ocorrência depois da etapa. O `AvisaPcfiConcluida` continua só como aviso de conclusão.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma pergunta da discussão ficou em aberto.

### Fora desta discussão

- Atraso da ordem ainda sem PCFI, o que a grade já calcula com a data de hoje.
- Negativa fiscal.
- Formulário manual e parecer de compras.

