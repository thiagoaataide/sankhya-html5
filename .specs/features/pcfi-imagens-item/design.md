# Imagens do item da PCFI — Design

**Spec**: `.specs/features/pcfi-imagens-item/spec.md`
**Status**: Draft

---

## Architecture Overview

O browser não grava o BLOB na tabela. Ele continua criando o Anexo do Sistema no item. A ação agendada, já registrada com o mesmo nome de classe, lê o arquivo no repositório e insere uma linha em `AD_PCFIIMG`. A tela da PCFI mostra essa linha no detalhe do item, com apresentação Imagem e filtro pela etapa.

A decisão de projeto AD-001 substitui o caminho antigo evento → `AD_PCFIITE.IMAGEM`.

```mermaid
graph TD
    A[Dashboard: câmera ou arquivo] --> B[AnexoSistemaSP.salvar em AD_PCFIITE]
    B --> C[TSIANX descrição Foto PCFI C ou I]
    C --> D[SincronizaImagemPcfiAgendada]
    D --> E[Arquivo em FREPBASEFOLDER/Sistema/Anexos/AD_PCFIITE]
    D --> F[AD_PCFIIMG]
    F --> G[Grade do item na tela da PCFI]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `anexarFotoItem` | `link/javascript/script.js` | Mantém `sessionUpload.mge` e `AnexoSistemaSP.salvar`. Passa a receber a etapa e a descrição. |
| Câmera e input `accept="image/*"` | `link/javascript/script.js`, `link/pcfi.jsp` | Conferência segue um arquivo. Inspeção acrescenta à lista e aceita `multiple`. |
| `pcfi-regras.js` | `link/javascript/pcfi-regras.js` | Exigência, teto, descrição e descarte. A tela não decide isso inline. |
| `SincronizaImagemPcfiAgendada` | `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java` | Mesma classe, mesmo agendamento. Troca o destino e a regra de "BLOB já preenchido". |
| Metadado de instância adicional | `link/metadata.xml`, `GET_LINK/docs/metadados/AD_TCSPRELIB/metadata.xml` | Instância nova no mesmo formato de exportação, ISO-8859-1. |
| Campo imagem Sankhya | `TGFPRO.IMAGEM` | `dataType="B"` e `presentationType="I"`. |

### Integration Points

| System | Integration Method |
| --- | --- |
| AnexoSistema / `TSIANX` | Continua a entidade do upload. Campos usados: `NOMEINSTANCIA`, `PKREGISTRO`, `DESCRICAO`, `CHAVEARQUIVO`, `NUATTACH`. |
| `AD_PCFIITE` | Pai. Perde `IMAGEM`. Ganha relação somente leitura para `AD_PCFIIMG`. O XML completo dessa instância não está no repositório: a relação e a remoção do campo são feitas no dicionário já importado, sem reimportar uma instância parcial. |
| Parâmetro `FREPBASEFOLDER` | Diretório `Sistema/Anexos/AD_PCFIITE`, com a mesma checagem de caminho da ação atual. |

---

## Components

### Instância `AD_PCFIIMG`

- **Purpose**: Guardar cada foto do item com a etapa e o anexo de origem.
- **Location**: `link/metadados/AD_PCFIIMG/metadata.xml`
- **Interfaces**: Instância adicional importável. `sequenceType="M"`. Chave `NUPCFI`, `SEQUENCIA`, `SEQIMAGEM`.
- **Dependencies**: `AD_PCFIITE` já existente no Om de teste.
- **Reuses**: Formato de `link/metadata.xml`.

### Regras de foto

- **Purpose**: Decidir se a foto é exigida, quantas cabem e qual descrição o anexo recebe.
- **Location**: `link/javascript/pcfi-regras.js`
- **Interfaces**:
  - `fotoExigida(divergencia, qtdRecebida): boolean` — verdade só para `E` ou `A` com quantidade recebida maior que zero.
  - `podeAdicionarFoto(etapa, quantidade): boolean` — conferência abaixo de 1; inspeção abaixo de 10.
  - `descricaoAnexo(etapa): string` — `Foto PCFI C` ou `Foto PCFI I`.
  - `fotosDepoisDaDivergencia(divergencia, fotos): Array` — lista vazia quando a foto deixa de ser exigida.
- **Dependencies**: Nenhuma.
- **Reuses**: O módulo já exportado para `node:test`.

### Captura no dashboard

- **Purpose**: Capturar a foto única da conferência e a lista da inspeção, e enviar cada arquivo com a descrição da etapa.
- **Location**: `link/javascript/script.js`
- **Interfaces**:
  - Conferência: `it.foto` continua um arquivo. Nova captura substitui.
  - Inspeção: `it.fotos` é a lista ainda não enviada. Câmera acrescenta um JPEG. O input aceita vários arquivos.
  - `anexarFotoItem(nupcfi, sequencia, arquivo, etapa)` usa `descricaoAnexo`.
  - Na inspeção, os anexos são enviados depois de gravar os campos do item e antes de gravar o `STATUSPCFI`.
- **Dependencies**: `pcfi-regras.js`
- **Reuses**: `sessionUpload.mge`, `AnexoSistemaSP.salvar`, modal de câmera, `pkRegistroItem`.

### Ação agendada

- **Purpose**: Copiar o arquivo do anexo para uma linha de `AD_PCFIIMG`.
- **Location**: `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java`
- **Interfaces**: `onTime(ScheduledActionContext)` permanece o contrato `org.cuckoo.core.ScheduledAction`. O nome da classe não muda.
- **Dependencies**: `AnexoSistema`, `AD_PCFIIMG`, `ParametroSistema`.
- **Reuses**: Lote de 50, contagem de processadas, pendentes e falhas, e a trava de diretório já escrita nessa classe.

Busca: `NOMEINSTANCIA = 'AD_PCFIITE' AND DESCRICAO IN ('Foto PCFI C', 'Foto PCFI I') AND CHAVEARQUIVO IS NOT NULL`.

Para cada anexo, até o limite:

1. Ignora `PKREGISTRO` que não case `^(\d+)_(\d+)_AD_PCFIITE$`.
2. Se já existe `AD_PCFIIMG` com aquele `NUATTACH`, segue para o próximo.
3. Se o arquivo não está no diretório, conta pendente e segue.
4. Etapa `I`: insere linha com o próximo `SEQIMAGEM` do item.
5. Etapa `C`: se já há linha `C` com `NUATTACH` maior, altera a descrição deste anexo para `Foto PCFI C substituída` e não insere. Se há linha `C` com `NUATTACH` menor, apaga essa linha e insere a nova. Se não há linha `C`, insere.
6. Exceção no anexo conta falha e o lote continua.
7. `FREPBASEFOLDER` ausente interrompe a execução, sem marcar anexos como copiados.

A cópia em `link/java/SincronizaImagemPcfiAgendada.java` fica igual à de GET_LINK. `link/java/AtualizaImagemItemPcfi.java` retorna sem gravar.

### Grade do item

- **Purpose**: Consultar e filtrar as fotos por etapa.
- **Location**: Dicionário de `AD_PCFIITE` no Om de teste, não um XML parcial no git.
- **Interfaces**: Relação para `AD_PCFIIMG` com inclusão, alteração e exclusão desligadas. `ETAPA` pesquisável.
- **Dependencies**: Instância `AD_PCFIIMG` importada.
- **Reuses**: O mesmo tipo de relação já usado de `AD_PCFICFG` para `AD_PCFICFGUSU` em `link/metadata.xml`.

---

## Data Models

### AD_PCFIIMG

| Campo | Tipo no dicionário | Nulo | Papel |
| --- | --- | --- | --- |
| `NUPCFI` | `I` / `P` | Não | Pai, junto com `SEQUENCIA` |
| `SEQUENCIA` | `I` / `P` | Não | Sequência do item em `AD_PCFIITE` |
| `SEQIMAGEM` | `I` / `P` | Não | Sequência manual da foto dentro do item |
| `ETAPA` | `S` / `O`, tamanho 1 | Não | `C` Conferência, `I` Inspeção. `allowSearch="S"` |
| `IMAGEM` | `B` / `I` | Não | Binário exibido na grade |
| `NUATTACH` | `I` / `P` | Não | `TSIANX.NUATTACH`. A ação não reinsere o mesmo valor |

**Relationships**: Várias linhas de `AD_PCFIIMG` para um `AD_PCFIITE`. No máximo uma linha com `ETAPA = C` por item. Várias com `ETAPA = I`, no máximo 10 por envio do dashboard.

O arquivo de metadados segue o export Sankhya: XML ISO-8859-1, `instance isUpdate="false"`, `tableInfo sequenceType="M"`. Não incluir `AD_PCFIITE` nesse arquivo.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| 11ª foto na inspeção | Recusa no cliente | Aviso para remover uma |
| Câmera negada | Toast já existente | O anexo por arquivo continua |
| Upload da inspeção falha | Exceção antes do `STATUSPCFI` | PCFI permanece em inspeção; toast de falha |
| Upload da conferência falha | Ordem atual, depois do insert do item | Toast pedindo para consultar a PCFI antes de repetir |
| Arquivo do anexo ainda ausente | Pendente, sem linha | A grade ainda não mostra essa foto |
| `FREPBASEFOLDER` ausente | A execução da ação estoura | Nada é marcado como copiado |
| Falha num anexo | Conta falha e segue o lote | Os demais do lote não param |
| Anexo `Foto PCFI` sem etapa | Fora da busca | Não vira linha |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| A ação pula o item quando `IMAGEM` já tem bytes | `GET_LINK/.../SincronizaImagemPcfiAgendada.java:36` | A segunda foto nunca entra | A busca deixa de olhar esse campo; a idempotência passa a ser `NUATTACH` |
| A inspeção não envia anexo | `link/javascript/script.js:341` | Foto de inspeção ficaria só na memória | O ramo `QUAL` chama `anexarFotoItem` antes de mudar o status |
| Salvamento da PCFI não é uma transação única | `link/README.md:39` | Conferência pode ficar sem a foto se o upload falhar depois do insert | Mantido de propósito na conferência. Na inspeção o status só muda depois do upload |
| XML parcial de `AD_PCFIITE` apagaria campos | `link/metadata.xml` não contém `AD_PCFIITE` | Reimportar a instância pai incompleta destruiria o item | A relação e a queda de `IMAGEM` são feitas no dicionário já carregado |
| Cópia da ação no dashboard divergiria do GET_LINK | `link/java/SincronizaImagemPcfiAgendada.java` | Alguém publica a versão velha | A tarefa de cópia deixa os dois arquivos iguais |
| Evento legado ainda registrado escreveria a coluna removida | `link/java/AtualizaImagemItemPcfi.java:52` | Falha ao salvar o anexo | O evento passa a não gravar |
| GET_LINK não tem suíte Java | `C:\projetos\GET_LINK` | A regra da ação não tem gate automático | A regra de tela fica em `pcfi-regras.js`, com `node:test`. A ação tem checklist manual |
| Anexos de conferência superados reentram no lote | Busca por descrição | Podem ocupar as 50 vagas para sempre | Descrição `Foto PCFI C substituída` tira o anexo da busca |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Destino da foto | `AD_PCFIIMG` | Várias fotos e duas etapas. Registrado em AD-001 |
| Marcador da etapa | Descrição `Foto PCFI C` ou `Foto PCFI I` | A ação não vê a tela. O campo já filtrado hoje é `DESCRICAO` |
| Idempotência | `NUATTACH` | É o código do anexo em `TSIANX` |
| Conferência superada | Uma linha `C` e descrição de substituída no anexo antigo | Garante uma foto sem reprocessar o anexo perdedor |
| Classe da ação | Não renomear | O agendamento no Om aponta para `AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada` |
