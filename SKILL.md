---
description: Criar dashboard HTML5 para o ERP Sankhya
---

# Skill: Sankhya Dashboard HTML5

Esta skill cria dashboards HTML5 para o ERP Sankhya a partir do pacote canônico já em uso.

Referência pronta, somente leitura: `Geomat/GEOMAT_Oportunidades_Zoho`.

Não recriar grade, overlay, exportação, rodapé ou remoção da moldura nativa. Copiar os arquivos compartilhados desse pacote e escrever só a tela e a regra da funcionalidade.

---

## Pré-requisitos

Confirmar com o usuário antes de criar a pasta:

1. Nome do dashboard. Vira o nome da pasta e entra em toda URL de asset.
2. O que a tela faz: fila, consulta, conferência, gravação.
3. Se grava registro no Sankhya. Se gravar, incluir `js/sankhya-save-record.js`.
4. Se a grade padrão entra. Se entrar, a tabela usa `data-grid-standard`.

A tela de referência não usa `dados.jsp` nem `snk:query`. Ela lê e grava por `CRUDServiceProvider` em `/mge/service.sbr`. Usar `snk:query` só quando o dashboard for leitura renderizada no servidor e o usuário pedir esse modelo.

---

## Estrutura

Criar a pasta do dashboard direto no cliente, sem a pasta intermediária `160_html5Component`:

```
[NomeDashboard]/
├── painel.jsp
├── assets/
│   └── logo-get.png
├── fonts/
│   ├── ibm-plex-sans-latin.woff2
│   └── OFL-IBM-Plex.txt
├── css/
│   ├── loading-overlay.css
│   ├── grid-padrao.css
│   ├── powered-by-get.css
│   └── [funcionalidade].css
└── js/
    ├── xlsx-export.js
    ├── grid-padrao.js
    ├── remove-sankhya-native-filters.js
    ├── loading-overlay.js
    ├── sankhya-save-record.js
    └── [funcionalidade].js
```

Arquivos compartilhados, copiar sem alterar de `Geomat/GEOMAT_Oportunidades_Zoho`:

| Arquivo | Papel |
|---|---|
| `css/loading-overlay.css` | Overlay de carregamento. Responde a `--loading-accent`, `--loading-spinner-track` e `--loading-backdrop`. |
| `css/grid-padrao.css` | Grade, toolbar, paginação e `@font-face` da IBM Plex. |
| `css/powered-by-get.css` | Rodapé Powered by. Responde a `--powered-by-get-border`, `--powered-by-get-text` e `--powered-by-get-background`. |
| `js/xlsx-export.js` | `SankhyaXlsxExporter`. Sem CDN. |
| `js/grid-padrao.js` | Grade. Fonte canônica: copiar para o pacote publicável. |
| `js/remove-sankhya-native-filters.js` | Esconde a barra nativa, o bloco `GI-BUHVBCWC` e o botão de gráfico. |
| `js/loading-overlay.js` | `SankhyaLoading`. |
| `js/sankhya-save-record.js` | `SankhyaSaveRecord`, só quando a tela grava. |
| `fonts/ibm-plex-sans-latin.woff2` | Fonte. O CSS aponta para `../fonts/ibm-plex-sans-latin.woff2`. |
| `fonts/OFL-IBM-Plex.txt` | Licença da fonte. Viaja com o pacote. |
| `assets/logo-get.png` | Logo do rodapé. |

Arquivos da funcionalidade, escritos para a tela:

- `painel.jsp` — HTML, diálogos e a ordem dos assets.
- `css/[funcionalidade].css` — layout, estados e tokens em `:root`.
- `js/[funcionalidade].js` — regra de negócio. Carrega por último.

Não voltar ao modelo antigo: `[Nome].jsp`, `dados.jsp`, `css/style.css`, `javascript/script.js` e `Logo_Get.png` na raiz.

---

## URLs no JSP

`BASE_FOLDER` já termina com `/`. Não inserir outra barra. O nome da pasta do dashboard entra no caminho, porque a raiz do componente HTML5 é o pai dessa pasta:

```jsp
<link rel="stylesheet" href="${BASE_FOLDER}[NomeDashboard]/css/loading-overlay.css">
<link rel="stylesheet" href="${BASE_FOLDER}[NomeDashboard]/css/grid-padrao.css">
<link rel="stylesheet" href="${BASE_FOLDER}[NomeDashboard]/css/[funcionalidade].css?v=AAAAMMDD.N">
<link rel="stylesheet" href="${BASE_FOLDER}[NomeDashboard]/css/powered-by-get.css">
```

```jsp
<script src="${BASE_FOLDER}[NomeDashboard]/js/xlsx-export.js"></script>
<script src="${BASE_FOLDER}[NomeDashboard]/js/grid-padrao.js?v=AAAAMMDD.N"></script>
<script src="${BASE_FOLDER}[NomeDashboard]/js/remove-sankhya-native-filters.js"></script>
<script src="${BASE_FOLDER}[NomeDashboard]/js/loading-overlay.js"></script>
<script src="${BASE_FOLDER}[NomeDashboard]/js/sankhya-save-record.js"></script>
<script src="${BASE_FOLDER}[NomeDashboard]/js/[funcionalidade].js?v=AAAAMMDD.N"></script>
```

Ordem obrigatória. A grade exporta com `SankhyaXlsxExporter` e, na interação, chama `SankhyaLoading` se ele já existir. O JS da funcionalidade vem por último.

O `?v=` fica no CSS da funcionalidade, em `grid-padrao.js` e no JS da funcionalidade. Subir o sufixo quando um desses arquivos mudar.

Cabeçalho do `painel.jsp`:

```jsp
<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isELIgnored="false" %>
<%@ taglib prefix="snk" uri="/WEB-INF/tld/sankhyaUtil.tld" %>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>[TÍTULO]</title>
  <snk:load />
</head>
```

`<snk:load />` fica no `head`, antes do script da funcionalidade. Os `<script>` compartilhados ficam no fim do `body`.

---

## Peças da página

### Carregamento

O overlay já pode estar no HTML, visível na primeira pintura:

```html
<div class="loading-overlay-standard" data-loading-overlay role="status" aria-live="polite" aria-hidden="false">
  <div class="loading-overlay-standard__content">
    <span class="loading-overlay-standard__spinner" aria-hidden="true"></span>
    <strong class="loading-overlay-standard__title" data-loading-title>Carregando</strong>
    <span class="loading-overlay-standard__message" data-loading-message>Consultando os dados.</span>
  </div>
</div>
```

API: `SankhyaLoading.show({ title, message })`, `SankhyaLoading.hide()` e `SankhyaLoading.run(task, { title, message })`. Várias chamadas empilham; o overlay só some quando a última termina.

### Grade

A grade se inicia sozinha em `table.data-grid-standard[id]`, no `DOMContentLoaded` ou na hora se o documento já carregou. As instâncias ficam em `window.SankhyaDataGrids`.

```html
<table id="mainGrid" class="data-grid-standard" data-grid-name="nome-estavel" data-grid-page-size="50" data-grid-heatmap-control="false">
  <thead>
    <tr>
      <th data-grid-column-key="acao" data-grid-pinned="true" data-grid-pinnable="false" data-grid-resizable="false">Ação</th>
      <th data-grid-column-key="situacao">Situação</th>
      <th data-grid-column-key="data" data-grid-format="date">Data</th>
    </tr>
  </thead>
  <tbody>
    <tr><td colspan="3"><div class="empty-state">Carregando.</div></td></tr>
  </tbody>
</table>
```

Contrato:

- `data-grid-name` identifica a grade no `localStorage` de ordem, largura e colunas.
- `data-grid-column-key` é obrigatório em cada `th`. A chave viaja para as células.
- `data-grid-page-size="50"` pagina. Sem o atributo, ou com `0`, a grade não pagina.
- `data-grid-heatmap-control="false"` tira o controle de mapa de calor.
- `data-grid-pinned="true"` fixa a coluna à esquerda. `data-grid-pinnable="false"` impede o usuário de desafixar.
- `data-grid-format` aceita `date` e formatos numéricos usados pela grade.
- Linha com `.empty-state` não entra como dado.

Para trocar as linhas depois da consulta, achar a instância cujo `table` é a tabela e chamar `replaceRows(linhas)`. Cada linha precisa ter a mesma quantidade de células do cabeçalho. A grade descarta linha fora dessa medida.

### Rodapé

```html
<footer class="powered-by-get" aria-label="Desenvolvido pela GET! Grupo">
  <span class="powered-by-get__label">Powered by</span>
  <img class="powered-by-get__logo" src="${BASE_FOLDER}[NomeDashboard]/assets/logo-get.png" alt="GET! Grupo">
</footer>
```

### Visual da funcionalidade

O CSS da funcionalidade define os tokens que os compartilhados leem. No pacote de referência:

- acento da marca em `--data-grid-accent` e `--loading-accent`
- texto em `--data-grid-ink` e `--ink`
- texto secundário em `--data-grid-muted` e `--muted`
- rodapé em `--powered-by-get-border`, `--powered-by-get-text` e `--powered-by-get-background`

A fonte é IBM Plex Sans, já declarada em `grid-padrao.css`. O CSS da funcionalidade pode repetir o `@font-face` apontando para `../fonts/ibm-plex-sans-latin.woff2`.

### Moldura nativa

`remove-sankhya-native-filters.js` entra em todo pacote novo. Ele injeta um `<style id="get-hide-sankhya-tools">` no documento, no `parent` e no `top`, e repete a cada 1,5 s. Esconde `.VCompactBar.VCompactBar-opened`, `.GI-BUHVBCWC` e `button.chartConfigButton`. Falha de outro frame não impede a tela de abrir. A função também fica em `window.GeomatHideSankhyaTools`.

### Gravação

`SankhyaSaveRecord.save(entity, fields, key)` faz `POST` em `/mge/service.sbr?serviceName=CRUDServiceProvider.saveRecord&outputType=json`.

- `entity` preserva maiúsculas e minúsculas. Tem de ser um identificador.
- `fields` é um objeto. Cada valor vira string. `null` e `undefined` são recusados; ausência de valor precisa ser o contrato confirmado da entidade, não um nulo JavaScript.
- Omitir `key` inclui. Passar `key` como objeto atualiza. Chave vazia ou sem valor é erro.
- `SankhyaSaveRecord.dateTime(date)` devolve `dd/MM/yyyy HH:mm:ss`.
- A resposta com `status` `"0"` rejeita a Promise com `statusMessage`.

Leitura no pacote de referência usa `CRUDServiceProvider.loadRecords` no mesmo `service.sbr`, com `rootEntity`, `fieldset` e critério. O JS da funcionalidade monta esse pedido. Não embutir SQL de gravação no JSP.

### Exportação

A grade já chama `SankhyaXlsxExporter.download(linhas, nomeDoArquivo, nomeDaAba)`. Fora da grade, o mesmo método recebe uma matriz de linhas. `downloadWorkbook(sheets, filename)` gera mais de uma aba. Não carregar SheetJS por CDN.

---

## Checklist de criação

1. Criar `[NomeDashboard]/` no diretório do cliente.
2. Copiar os compartilhados, a fonte, a licença e `assets/logo-get.png` da referência.
3. Criar `painel.jsp` com as URLs `${BASE_FOLDER}[NomeDashboard]/...`, sem barra extra.
4. Criar `css/[funcionalidade].css` com os tokens da marca.
5. Criar `js/[funcionalidade].js` e carregá-lo por último.
6. Marcar cada grade com `data-grid-standard`, `id` e `data-grid-column-key`.
7. Atualizar linhas por `replaceRows`.
8. Incluir overlay, rodapé e o removedor da moldura nativa.
9. Incluir `sankhya-save-record.js` somente se a tela gravar.
10. Validar cada JS com `node --check`.
11. Subir o `?v=` dos arquivos alterados.

---

## 🔗 Resource IDs Comuns (para abrir telas)

```javascript
// Movimentação Financeira
'br.com.sankhya.fin.cad.movimentacaoFinanceira'

// Central de Notas
'br.com.sankhya.com.mov.CentralNotas'

// Parceiros
'br.com.sankhya.core.cad.parceiro'

// Produtos
'br.com.sankhya.core.cad.produto'
```

---

## 📌 Tabelas Sankhya Mais Comuns

| Tabela | Descrição |
|--------|-----------|
| `TGFFIN` | Movimentação Financeira |
| `TGFPAR` | Parceiros |
| `TGFTOP` | Tipos de Operação |
| `TGFNAT` | Naturezas |
| `TGFTIT` | Tipos de Título |
| `TSICTA` | Contas Bancárias |
| `TGFMBC` | Movimentação Bancária |
| `TSIEMP` | Empresas |
| `TSIUSU` | Usuários |
| `TGFCAB` | Cabeçalho de Notas |
| `TGFITE` | Itens de Notas |
| `TGFPRO` | Produtos |

---

## Assistente de IA no Dashboard

Este bloco é a exceção: só entra quando o usuário pedir um assistente sobre dados já renderizados. O pacote padrão continua sendo o de `painel.jsp` e `service.sbr`, sem `dados.jsp`.

Use este padrao quando o usuario pedir um assistente de IA dentro de um dashboard Sankhya. A premissa correta e: a IA interpreta a pergunta e redige a resposta, mas o dashboard monta o contexto e executa a analise sobre os dados ja carregados pelo JSP/SQL. Por padrao, o assistente deve ser completo e aberto para todos os campos e datasets expostos pelo dashboard. Restricoes de escopo devem ser implementadas somente no dashboard que exigir isso.

### Objetivo

Criar um assistente capaz de responder perguntas abertas sobre qualquer campo disponivel no dashboard, desde que esse campo esteja exposto em containers hidden e normalizado pelo JavaScript. O assistente tambem pode aplicar filtros visuais, limpar filtros especificos, alterar periodos comparados, destacar registros ou abrir detalhes quando o dashboard tiver esses controles.

### Estrutura recomendada

Adicionar no JSP principal:

```html
<button type="button" id="ai-chat-toggle" class="ai-chat-toggle" aria-controls="ai-chat-panel" aria-expanded="false">
    Perguntar a IA
</button>

<section id="ai-chat-panel" class="ai-chat-panel" role="dialog" aria-modal="false" aria-labelledby="ai-chat-title" hidden>
    <header class="ai-chat-header">
        <div>
            <span>Assistente gerencial</span>
            <h2 id="ai-chat-title">Perguntar a IA</h2>
        </div>
        <button type="button" id="ai-chat-close" class="ai-chat-close" aria-label="Fechar painel de IA">Fechar</button>
    </header>
    <div class="ai-chat-body">
        <label class="ai-chat-field" for="ai-question">
            <span>Pergunta</span>
            <textarea id="ai-question" rows="4" maxlength="1000"></textarea>
        </label>
        <div class="ai-chat-actions">
            <button type="button" id="ai-send" class="ai-send">Enviar</button>
            <span id="ai-chat-status" class="ai-chat-status" aria-live="polite"></span>
        </div>
        <div id="ai-chat-answer" class="ai-chat-answer">
            Faca uma pergunta sobre os dados carregados no dashboard.
        </div>
    </div>
</section>
```

Adicionar CSS proprio para `.ai-chat-toggle`, `.ai-chat-panel`, `.ai-chat-header`, `.ai-chat-body`, `.ai-chat-field`, `.ai-chat-actions`, `.ai-send`, `.ai-chat-status` e `.ai-chat-answer`. Manter o painel fixo, acima do dashboard, sem esconder a UI nativa do Sankhya alem do que o usuario autorizou.

### Contrato dos dados

O `dados.jsp` deve trazer a base necessaria para analise. O JSP principal deve expor cada dataset em containers hidden com `data-*`, e o JS deve normalizar tudo em uma estrutura como `state.aiSources`.

Cada fonte de dados deve declarar:

- `source`: nome estavel da base, como `principal`, `analitico`, `itens`, `movimentos`, `metas` ou outro nome do proprio dashboard
- `label`: nome legivel para resposta e status
- `rows`: linhas normalizadas lidas do DOM
- `fields`: campos disponiveis com tipo (`dimension`, `metric`, `date`, `period`, `id`, `text`)
- `defaultMetric`: metrica numerica principal, quando existir
- `defaultGroupBy`: dimensao principal, quando existir
- `allowedActions`: actions visuais que esse dashboard realmente sabe aplicar

Cada linha lida pelo JS deve ter dimensoes, metricas numericas e campos temporais normalizados quando existirem.

Nao use a IA para consultar o banco diretamente. A IA deve operar sobre catalogos, amostras, contexto da pergunta e resultados agregados calculados pelo dashboard.

### Estrategia de contexto aberta

Montar o contexto em camadas:

1. `catalog`: lista todas as fontes (`source`), campos, tipos, metricas, periodos disponiveis, filtros atuais, contagens e amostras/top valores por dimensao.
2. `questionContext`: interpreta a pergunta localmente e identifica periodos, anos, termos de busca, campo provavel, fonte provavel e filtros semanticos.
3. `analysisPlan`: plano JSON retornado pela IA ou criado por fallback local.
4. `analysisResult`: resultado compacto calculado localmente, com cobertura, filtros aplicados, totais, rankings, series ou comparativos.

Nao limitar o assistente a uma fonte especifica no prompt ou no schema. Se o dashboard tiver varias bases, permitir que o plano escolha `source`. Para fechar o escopo em um dashboard especifico, sanitizar `source` e campos nesse dashboard, sem alterar esta regra geral.

### Fluxo correto da IA

Implementar o fluxo em tres etapas:

1. Planejamento: enviar ao modelo apenas `catalog`, `questionContext` e filtros atuais. Pedir que ele retorne um plano JSON, sem resposta textual.
2. Execucao local: o JavaScript executa o plano sobre a fonte selecionada. Aplicar filtros, recortes de periodo, agrupamentos, metricas, ordenacao, limites e calculos de variacao localmente. Gerar um `analysisResult` compacto.
3. Resposta: enviar ao modelo a pergunta original, o plano, o `analysisResult` e um `dashboardContext` compacto. Pedir resposta gerencial em portugues e actions opcionais para atualizar a tela.

Esse fluxo evita limite de contexto e permite perguntas abertas sobre os dados carregados. Sempre manter fallback local: se o modelo falhar, o dashboard ainda deve responder com base no `analysisResult` ou aplicar actions locais quando possivel.

### Chamada direta OpenAI para teste controlado

Quando o usuario pedir teste sem backend, deixar uma configuracao explicita no topo do JS da funcionalidade, sem gravar chave real em versao final:

```javascript
const AI_OPENAI_API_KEY = ""; // teste controlado: preencher localmente e remover antes de publicar
const AI_OPENAI_MODEL = "gpt-5.5";
const AI_OPENAI_ENDPOINT = "https://api.openai.com/v1/responses";
```

Usar `gpt-5.5` como padrao de teste direto neste workspace. Nao usar `gpt-5` como default para o assistente, pois isso ja causou falha de modelo/configuracao em dashboard real.

Na chamada direta para `/v1/responses`:

- enviar `Authorization: Bearer ${AI_OPENAI_API_KEY}`
- usar `text.format.type = "json_schema"`
- incluir `strict: false` dentro de `text.format`
- incluir `max_output_tokens` em cada chamada (`1000` para planejamento e `1800` para resposta sao bons valores iniciais)
- extrair JSON por `output_text` e, como fallback, concatenar `output[].content[].text`
- se `JSON.parse` falhar, tentar recortar do primeiro `{` ao ultimo `}` antes de desistir
- traduzir erros HTTP para mensagens uteis: `401` chave invalida, `404` modelo nao encontrado, `429` limite/uso, `>=500` indisponibilidade temporaria
- se a chamada direta falhar, usar fallback local ou backend, mas exibir o motivo especifico no status para facilitar o teste

Nao enviar a base inteira para a OpenAI. A primeira chamada envia catalogo, filtros atuais, periodos disponiveis e amostras; a segunda envia apenas pergunta, plano e `analysisResult` agregado.

### Schema do plano analitico

Use um plano generico como este:

```json
{
  "source": "principal",
  "calculation": "ranking | total | growth | comparison | timeseries | detail | distribution",
  "filters": [
    {
      "field": "campo",
      "operator": "equals | contains | not_contains | in | not_in | between | gte | lte",
      "value": "texto ou valor",
      "values": []
    }
  ],
  "period": {
    "periods": ["2025-04", "2026-04"],
    "lastNYears": 3,
    "years": [2024, 2025, 2026],
    "startPeriod": "2024-01",
    "endPeriod": "2026-12"
  },
  "groupBy": ["dimensao", "ano"],
  "metric": "valor",
  "sort": { "by": "valor | growthAbs | growthPct | label", "direction": "desc" },
  "limit": 20,
  "includeSeries": true,
  "actions": []
}
```

Campos permitidos devem ser derivados do dataset real. Para cada dashboard, montar `catalog` automaticamente a partir de `state.aiSources` e do mapeamento de campos. Nunca manter listas fixas de campos de um dashboard anterior como regra global.

### Motor generico de analise

O JavaScript deve ter funcoes genericas para:

- normalizar o plano retornado pela IA
- escolher a fonte por `plan.source` com fallback local baseado na pergunta
- complementar o plano por heuristicas locais quando o modelo vier incompleto
- resolver periodo: anos explicitos, intervalo `YYYY-MM`, ultimos N anos, periodo atual e periodos comparados da tela
- fazer periodos citados na pergunta prevalecerem sobre filtros visuais atuais. Exemplo: se a tela esta em `2026`, mas a pergunta diz `abril de 2025 para abril de 2026`, executar sobre `period.periods = ["2025-04", "2026-04"]`, nao sobre o ano visual selecionado.
- aplicar filtros por campo e operador
- agrupar por uma ou mais dimensoes
- somar metricas numericas
- contar linhas ou valores distintos quando fizer sentido
- calcular ranking, total, serie temporal, comparativo, crescimento absoluto e crescimento percentual
- ordenar e limitar o resultado
- montar `analysisResult` com cobertura: fonte usada, linhas originais, linhas consideradas, total considerado, anos e periodos usados

O motor deve suportar perguntas abertas sem criar uma funcao especifica por frase, desde que os campos existam no catalogo.

### Heuristicas locais obrigatorias

Mesmo com o plano da IA, adicionar heuristicas no JS para comandos comuns:

- reconhecer `ultimos N anos`
- reconhecer anos explicitos como `2026, 2025 e 2024`
- reconhecer meses com ano, como `abril de 2025`, `04/2025` e `2025-04`, e preencher `period.periods`
- reconhecer `periodo 1`, `periodo 2`, `periodos`, `P1`, `P2`
- interpretar `sem considerar`, `excluindo`, `ignorar`, `desconsiderar` como filtro de exclusao
- reconhecer `crescimento`, `aumento`, `variacao`, `queda`, `reducao` como calculo de variacao
- reconhecer `faca filtro`, `filtre`, `aplique`, `mostre`, `somente`, `apenas` como intencao de filtro visual
- identificar o alvo do filtro antes de montar o payload: ano/periodo vai para controles temporais, cada campo estruturado vai para seu controle proprio quando existir, e texto livre vai para busca somente quando a pergunta citar busca ou algum campo textual existente.
- reconhecer `tire`, `remova`, `limpe`, `apague` como limpeza especifica do campo citado, nao como reset total
- gerar actions locais a partir da pergunta para comandos de tela. Exemplo: `filtre o ano de 2025` deve gerar `APPLY_FILTER` com `{ "year": "2025" }` mesmo que a OpenAI retorne `actions: []`.
- em dashboards com filtro de ano simples, `filtre o ano de 2025` nao pode preencher campo de busca textual com `o ano de 2025`; a busca textual so deve mudar quando o usuario citar busca ou algum campo textual existente.
- mesclar actions da OpenAI, do plano e das heuristicas locais; uma lista vazia da OpenAI nunca deve apagar a action local. Usar deduplicacao por `type + payload`.

Essas heuristicas nao substituem a IA; elas estabilizam interpretacao de periodo, filtros e actions visuais.

### Sanitizacao por dashboard

Antes de executar o plano da IA, sanitizar `source`, `filters`, `groupBy`, `metric` e `actions` contra o catalogo real:

- aceitar apenas fontes declaradas em `state.aiSources`
- aceitar apenas campos existentes na fonte escolhida
- traduzir aliases locais para campos reais quando houver mapeamento explicito
- descartar filtros, agrupamentos e actions incompativeis em vez de deixar a analise zerar
- quando a pergunta citar uma fonte ou campo indisponivel, explicar a limitacao com base no que foi carregado
- quando houver dois ou mais periodos, calcular comparacao pelo primeiro e pelo ultimo periodo da lista
- explicar na resposta a fonte usada, periodos considerados, valor base, valor final, variacao absoluta e variacao percentual quando esses dados existirem

Qualquer fechamento de escopo deve ficar nesta camada do dashboard especifico. A regra geral da skill continua aberta.

### Actions para atualizar a tela

Retornar actions no formato:

```json
{
  "answer": "texto para o usuario",
  "actions": [
    {
      "type": "APPLY_FILTER",
      "payload": {}
    }
  ]
}
```

Actions recomendadas, quando o dashboard suportar:

- `APPLY_FILTER`: aplicar filtros visuais
- `CLEAR_FILTERS`: limpar todos os filtros somente quando o usuario pedir reset geral
- `HIGHLIGHT_ROW`: destacar linha ou registro
- `HIGHLIGHT_FIELD_VALUE`: destacar um valor de campo
- `OPEN_DETAIL`: abrir detalhe, modal ou drill-down
- `SET_PERIODS`: alterar periodos visuais quando houver controles de periodo

Payloads devem usar nomes dos controles reais do dashboard. Nao inventar action visual que nao tenha implementacao local.

Payload recomendado para periodos:

```json
{
  "periodos": [
    { "indice": 1, "periodoInicial": "2026-01", "periodoFinal": "2026-12" },
    { "indice": 2, "periodoInicial": "2025-01", "periodoFinal": "2025-12" },
    { "indice": 3, "periodoInicial": "2024-01", "periodoFinal": "2024-12" }
  ],
  "clearBusca": true
}
```

Regras importantes:

- `indice: 1` altera o primeiro periodo visual.
- `indice: 2` altera o segundo periodo visual.
- Se o indice ainda nao existir, criar o periodo visual dinamicamente.
- `clearBusca: true` limpa apenas o campo de busca textual configurado no dashboard.
- `clearYear: true` ou `limparAno: true` limpa apenas o filtro visual de ano.
- `clearCompany: true` ou `limparEmpresa: true` limpa apenas o filtro visual de empresa.
- `year`/`ano` atualiza apenas o select de ano; nao deve alimentar busca de linha.
- Nao deixar `CLEAR_FILTERS` apagar periodos quando o usuario pediu somente limpar um campo especifico.
- Aplicar actions locais depois das actions do modelo, para corrigir payload incompleto da IA.
- Para dashboards com `select` de ano simples, aceitar payloads `year`, `ano`, `periodoInicial`, `periodoFinal`, `periodos` ou `periods`, extrair o ano e atualizar o controle visual correspondente.
- Quando uma action for aplicada e a resposta textual vier vazia, responder com texto simples como `Filtro aplicado para o ano de 2025.` em vez de mostrar erro generico.

### Backend e seguranca

Para teste controlado, a chamada direta para a OpenAI pode acelerar a validacao. Para uso real, preferir backend intermediario:

- para teste direto no navegador, permitir chave local temporaria em `AI_OPENAI_API_KEY`, modelo `gpt-5.5` e endpoint `/v1/responses`
- guardar `OPENAI_API_KEY` apenas no servidor
- expor endpoint como `POST /api/dashboard-ai/ask`
- aplicar CORS restrito
- limitar tamanho do JSON
- no backend, repetir o mesmo fluxo: planejar, executar analise local ou receber `analysisResult`, e responder

Nunca deixar chave real da OpenAI fixa no JS publicado.

### Validacao

Depois de implementar:

- rodar `node --check` em cada arquivo de `js/`
- se houver backend, rodar `node --check .\backend\server.js`
- testar perguntas de ranking, total, crescimento, comparacao, exclusao e limpeza de filtros
- testar aplicacao visual de 1, 2 e 3 periodos
- testar limpeza especifica de busca/natureza sem resetar os demais filtros
