# Ocorrências da PCFI — Design

**Spec**: `.specs/features/pcfi-ocorrencias/spec.md`
**Status**: Aprovado e implementado no gadget em 2026-12-02. UAT no Om pendente. Sem evento Java. A negativa também nasce no recebimento, com a letra `N`.

---

## Architecture Overview

O dashboard continua gravando a PCFI por `CRUDServiceProvider.saveRecord`. No fim da gravação da quantidade e da qualidade, o mesmo fluxo do gadget insere ou remove linhas em `AD_PCFIOCO`. Não há `EventoProgramavelJava` para a ocorrência. O **Avaliar** não grava: ao abrir, lê as ocorrências da ordem e monta um diálogo com o que já está em memória da PCFI e dos itens.

A data do atraso é a da primeira conferência. A correção troca `AD_PCFI.DHCONCQTDE` e não reescreve a ocorrência de atraso. A entrega parcial é a única ocorrência que a correção concilia.

```mermaid
graph TD
    A[Salvar conferência] --> B[AD_PCFI e AD_PCFIITE]
    B --> C[Regras em pcfi-regras.js]
    C --> D[AD_PCFIOCO]
    E[Corrigir contagem] --> F[AD_PCFICONT]
    E --> G[Inclui item esquecido e atualiza quantidade]
    G --> H[Remove ou mantém só Entrega parcial]
    I[Olho na coluna Conferência] --> J[SELECT AD_PCFIOCO da ordem]
    J --> K[Diálogo só leitura]
    B --> K
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `apiSave` e `removeRecord` | `link/javascript/script.js` | Inserir, e remover só a entrega parcial. O serviço de remoção já existe. |
| `lerLinhasSql` | `link/javascript/script.js` | Ler `AD_PCFIOCO` quando o olho abre. A grade inicial não carrega ocorrência. |
| `abrirModalAcessivel` | `link/javascript/script.js` | Foco, Escape e retorno ao olho. |
| `pcfi-regras.js` | `link/javascript/pcfi-regras.js` | Decidir o que inserir e o que remover. A tela não monta essa regra inline. |
| Coluna Conferência | `link/pcfi.jsp`, `renderPedidos` | O olho entra no grupo que já quebra linha. |
| Instância com chave automática | `link/metadata.xml`, `AD_PCFICFG` | `sequenceType="A"` e `sequenceField`. |
| Grade filha só leitura | `link/metadados/AD_PCFIIMG/metadata.xml` | Relação com `insert="N"`, `update="N"`, `remove="N"`. |

### Integration Points

| System | Integration Method |
| --- | --- |
| `AD_PCFI` | Pai. A nota, o fornecedor e a observação geral ficam nele. |
| `TGFITE` | O item da ocorrência é a sequência do pedido, não a sequência da PCFI. O item que não veio ainda não tem `AD_PCFIITE`. |
| `AD_PCFIITE` | Quantidade recebida, impróprio, divergência, embalagem e observação do item. O diálogo lê daqui quando a linha existe. |
| `AD_PCFICONT` | Histórico da contagem. A ocorrência não copia essa tabela. |

---

## Components

### Instância `AD_PCFIOCO`

- **Purpose**: Guardar um desvio, ligado à PCFI e, quando for o caso, ao item do pedido.
- **Location**: `link/metadados/AD_PCFIOCO/metadata.xml`
- **Interfaces**: Instância adicional, categoria PCFI, chave automática `NUOCORRENCIA`. Relação de detalhe com `AD_PCFI` por `NUPCFI`, somente leitura na tela nativa.
- **Dependencies**: `AD_PCFI` já importada no Om.
- **Reuses**: Forma de `AD_PCFICFG` para a chave e de `AD_PCFIIMG` para a relação.

### Regras da ocorrência

- **Purpose**: Produzir a lista a inserir na quantidade, a lista a inserir na qualidade, e a conciliação da entrega parcial na correção.
- **Location**: `link/javascript/pcfi-regras.js`
- **Interfaces**:
  - `ocorrenciasDaQuantidade(pedido, itens, dhPrimeira, negativa): Array` — atraso, no máximo um, se o dia de `dhPrimeira` é posterior a `DTPREVENT`. Entrega parcial para cada item com quantidade recebida menor que a pendente, inclusive zero. Negativa da PCFI, uma linha com o motivo, quando o recebimento é negado.
  - `ocorrenciasDaQualidade(itens, resultado, motivo, dh): Array` — divergência, impróprio e embalagem por item recebido. Negativa da PCFI, uma linha, quando o resultado é `N`.
  - `parciaisDepoisDaCorrecao(existentes, itens): { criar, remover }` — cria a parcial que falta e aponta a remoção da parcial cujo item chegou na quantidade pendente. Não devolve atraso nem ocorrência de qualidade.
- **Dependencies**: Nenhuma.
- **Reuses**: `node:test` já usado por `pcfi-regras.test.js`. A comparação de quantidade é a mesma da tela: recebida contra `QTDPENDENTE`. A quantidade digitada não pode passar da pendente, então "quantidade total" da correção é a pendente.

### Gravação

- **Purpose**: Persistir as linhas depois que a PCFI e os itens da etapa já foram gravados, e conciliar a parcial na correção.
- **Location**: `link/javascript/script.js`
- **Interfaces**:
  - Primeira quantidade: depois do cabeçalho e dos itens com quantidade maior que zero, insere atraso e parciais. Se o recebimento foi negado, o cabeçalho nasce com `STATUSPCFI = N` e a ocorrência `N` entra com o motivo. Hoje esse caminho ainda grava `AI`. Não insere de novo se já existir a mesma PCFI, o mesmo tipo e o mesmo item.
  - Qualidade: depois de gravar os itens, insere divergência, impróprio, embalagem e negativa. Não remove linha de qualidade.
  - Correção: passa a inserir `AD_PCFIITE` quando o item da tela ainda não tem `SEQPCFIITEM` e a quantidade é maior que zero. Em seguida aplica `parciaisDepoisDaCorrecao` e remove pelo `NUOCORRENCIA`. Não cria e não remove atraso.
- **Dependencies**: `pcfi-regras.js`, `apiSave`, `removeRecord`, `lerLinhasSql`.
- **Reuses**: A ordem atual de `saveRecord`, que não é uma transação única.

### Olho e diálogo

- **Purpose**: Abrir o dossiê da ordem sem editar.
- **Location**: `link/pcfi.jsp`, `link/javascript/script.js`, `link/css/style.css`
- **Interfaces**:
  - Botão só quando `NUPCFIS` da ordem tem PCFI. `aria-label` "Avaliar OC {número}". Ícone de olho, 16px, dentro de um alvo de 32px, no grupo da coluna Conferência.
  - Diálogo `role="dialog"` `aria-modal="true"`, título com a OC e o fornecedor, fechado por Escape e por Fechar. O foco volta ao olho.
  - Ao abrir, uma consulta às ocorrências das PCFIs ativas da ordem. PCFI cancelada não entra.
- **Dependencies**: `abrirModalAcessivel`, dados já carregados de pedido, PCFI e itens.
- **Reuses**: O padrão dos diálogos existentes. Sem formulário e sem botão de salvar.

---

## Data Models

### `AD_PCFIOCO`

| Campo | Tipo no dicionário | Nulo | Papel |
| --- | --- | --- | --- |
| `NUOCORRENCIA` | Inteiro, chave automática | Não | Identidade da linha. A correção remove por ela. |
| `NUPCFI` | Inteiro | Não | PCFI. A nota fica em `AD_PCFI`. |
| `SEQITEMOC` | Inteiro | Não | Sequência do item no pedido. `0` quando a ocorrência é da PCFI inteira. |
| `CODPROD` | Inteiro | Sim | Produto no momento da gravação. Vazio no atraso e na negativa. |
| `TIPO` | Lista, 1 caractere | Não | Grava a letra. A lista mostra o nome: `A` Atraso na entrega, `B` Entrega parcial do item, `D` Divergência, `I` Item impróprio, `E` Embalagem avariada, `N` PCFI negada. |
| `DHOCOR` | Data e hora (`dataType="H"`) | Não | Data do recebimento. No atraso, a da primeira conferência. Nos demais, a da gravação que criou a linha. |
| `DIVERGENCIA` | Lista `E`, `Q`, `A` | Sim | Só na divergência. O código que o item tinha na inspeção. |
| `TEXTO` | Texto, 400 | Sim | Só na negativa: o motivo digitado. Observação de item e quantidade continuam na PCFI. |

**Identidade lógica**: uma linha por `NUPCFI` + `TIPO` + `SEQITEMOC`. O gadget consulta antes de inserir. `SEQITEMOC = 0` distingue atraso e negativa sem depender de nulo em índice.

**Relação**: uma só, com `AD_PCFI`, pelo `NUPCFI`. A instância fica separada do item. `SEQITEMOC` e `CODPROD` são campos da ocorrência, sem ligação com `AD_PCFIITE`.

**O que o diálogo lê ao vivo**, e por isso não copia para a ocorrência: número e série da nota, quantidade recebida, quantidade imprópria, embalagem, observação do item e observação geral. Item sem `AD_PCFIITE` aparece com quantidade recebida zero.

---

## Tela

Quem abre é a pessoa que já está na grade. O diálogo é uma leitura da entrega, no mesmo tom da conferência: texto à esquerda, números alinhados, sem cartão por ocorrência e sem nota de fornecedor.

1. Cabeçalho do diálogo: OC, fornecedor e Fechar.
2. Uma seção por PCFI ativa, na ordem da conferência: número da PCFI, nota, série e status.
3. Lista das ocorrências daquela PCFI. Cada linha diz o tipo, o produto quando há item, e o detalhe que a linha guarda: código da divergência ou motivo da negativa. Atraso mostra a data guardada em `DHOCOR`.
4. Tabela dos itens daquela PCFI: produto, pendente, recebida, imprópria, divergência, embalagem e observação. O item que só existe como entrega parcial entra com recebida zero.
5. PCFI sem ocorrência mostra a frase "Sem ocorrência" e, em seguida, a tabela dos itens.

Em largura menor que 720px o diálogo ocupa a tela e a tabela dos itens rola na horizontal dentro dele. O olho não ganha coluna. O clique no olho não seleciona a linha da prioridade, porque o clique em botão já é ignorado.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Falha ao inserir ocorrência depois que a PCFI já existe | A PCFI permanece. O aviso diz que a ocorrência não foi gravada. | A pessoa vê o erro. Atraso não é recriado numa correção posterior. |
| Falha ao remover entrega parcial | A correção da quantidade não é desfeita. O aviso cita a ocorrência que permaneceu. | O diálogo pode mostrar uma parcial de item que já foi completado, até uma nova correção. |
| Falha ao consultar ocorrências | O diálogo abre com o erro e sem lista inventada. | Nada é gravado. |
| Segunda gravação da mesma etapa | A consulta por PCFI, tipo e item impede outra linha igual. | A pessoa não vê o desvio duplicado. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Cabeçalho, itens e ocorrência não estão na mesma transação | `link/javascript/script.js`, gravação da PCFI; `link/README.md` | A PCFI pode existir sem a ocorrência, ou a quantidade pode mudar sem a parcial sair. | O aviso nomeia a falha. A parcial é conciliada de novo na próxima correção. O atraso só nasce na primeira conferência. |
| A correção ignora item sem `SEQPCFIITEM` | `link/javascript/script.js:272` | O produto esquecido não volta para a PCFI e a parcial não sai. | A correção passa a inserir esse item antes de conciliar a parcial. |
| `DHCONCQTDE` é trocado na correção | `link/javascript/script.js`, `apiSave` de `DHCONCQTDE`; spec de contagem anterior | Usar essa data de novo marcaria atraso num ajuste interno. | `DHOCOR` do atraso fica com a primeira data e a correção não mexe nessa linha. |
| `script.js` concentra render e gravação | `link/javascript/script.js` | A regra se perde no meio do salvamento. | A decisão fica em `pcfi-regras.js`, com teste. A tela só aplica a lista. |
| Tipo de data e hora de `DHCONCQTDE` não está no XML deste repositório | Dicionário já importado de `AD_PCFI` | Um tipo diferente quebra a gravação da data. | `DHOCOR` copia o tipo do campo `DHCONCQTDE` no dicionário do Om, não um tipo inventado. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde a ocorrência mora | `AD_PCFIOCO`, filha de `AD_PCFI` | O item ausente não tem `AD_PCFIITE`. A nota continua na PCFI. |
| Item da ocorrência | `SEQITEMOC`, com `0` na PCFI inteira | Atraso e negativa não têm item. Nulo não serve de identidade. |
| Quantidade e observação | Lidas da PCFI no diálogo | Evita uma segunda cópia que a correção teria de manter. |
| Motivo e código da divergência | Copiados na linha | São o detalhe do tipo. A observação geral da PCFI recebe outras frases depois. |
| Carga do diálogo | Consulta ao abrir | A grade de pedidos não cresce com todas as ocorrências do centro de resultado. |
| Tela nativa | Somente leitura | O lançamento é o salvamento da etapa. |
| Evento Java | Nenhum para `AD_PCFIOCO` | A regra roda no gadget, depois do `saveRecord`. |
