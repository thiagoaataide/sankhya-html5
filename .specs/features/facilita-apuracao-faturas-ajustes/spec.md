# Facilita — Apuração de Faturas (ajustes pós-entrega)

**Status:** em execução  
**Feature pai:** [facilita-apuracao-faturas](../facilita-apuracao-faturas/spec.md)  
**Baseline:** commit `0ef48f5` — *alterações pré-apresentação do dashboard de Apuração de Faturas da Facilita*  
**Gadget:** `facilita/apuracao-faturas/`  
**Contrato operacional:** [memory.md](../facilita-apuracao-faturas/memory.md)

## Problema

Após a apresentação e o uso inicial do gadget HTML5, surgem correções e
refinamentos pontuais (UX, comportamento, mensagens, consulta ou integração com
botões de ação 77/78/79). Estes itens não reabrem o escopo da feature original;
são entregas incrementais com rastreio próprio.

## Objetivos

- [ ] Registrar cada pedido de ajuste como task numerada em `tasks.md`.
- [ ] Implementar um ajuste por vez, conforme o solicitante enviar.
- [ ] Manter paridade com o legado onde o ajuste exigir equivalência funcional.
- [ ] Validar no Sankhya Om quando o ajuste alterar comportamento visível ou transacional.

## Fora de escopo

| Item | Motivo |
| --- | --- |
| Nova fachada `ApuracaoDashboardSP` ou retomada do add-on Studio | Caminho vigente: botões de ação em `GET_FACILITA` (`memory.md`). |
| Mudança de modelo de dados ou regras de faturamento | Só UI/consulta/integração já exposta. |
| Tela `Autorização de Faturas` | Outro resource / levantamento próprio. |

## Referências rápidas

| Peça | Onde |
| --- | --- |
| Lista (leitura) | `facilita/apuracao-faturas/dados.jsp` |
| Detalhe (leitura) | `facilita/apuracao-faturas/detalhe_payload.jsp` |
| Metadados de anexo (modal A11) | `facilita/apuracao-faturas/anexos_payload.jsp` — ver [design-a11-dados-anexo.md](design-a11-dados-anexo.md) |
| UI e ações | `tdb_partida.jsp`, `javascript/script.js`, `css/style.css` |
| Botão 77 | `Acoes.apuracao.AtualizarValorVencimento` |
| Botão 78 | `Acoes.apuracao.ObterTarefaPendente` |
| Botão 79 | `Acoes.apuracao.ConfirmarApuracao` |

## Valor negativo (A25)

O campo **Valor** aceita número negativo no mesmo formato já usado para positivo
e zero. Exemplo informado pelo cliente: `-50,00`.

- QUANDO o analista informa `-50,00` (ou o equivalente `-50.00`) e salva, ENTÃO o gadget e `AtualizarValorVencimento` DEVEM gravar `-50.00` em `BH_FACAPU.VALOR`.
- QUANDO o valor já gravado é negativo, ENTÃO o campo editável e a grade DEVEM exibir o sinal.
- QUANDO o texto não é um número, ENTÃO a gravação DEVE ser recusada com a regra explicada.
- QUANDO o campo é esvaziado, ENTÃO a gravação DEVE continuar gravando nulo, distinto de `0,00` e de um negativo.
- QUANDO a apuração tem valor negativo, ENTÃO a confirmação DEVE tratá-lo como valor preenchido. Só `VALOR` nulo impede confirmar.

Não há piso nem teto novo: qualquer número finito, inclusive negativo, entra.
`ConfirmarApuracao` não ganha validação de sinal.

## Critério de conclusão da feature de ajustes

Encerrada quando o solicitante declarar que o backlog em `tasks.md` está
concluído ou quando não houver tasks abertas; opcionalmente empacotar novo ZIP
do gadget (mesmo roteiro da T16 da feature pai).
