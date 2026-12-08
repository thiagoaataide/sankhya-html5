<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isELIgnored="false" %>
<%@ taglib prefix="snk" uri="/WEB-INF/tld/sankhyaUtil.tld" %>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GEOMAT · Oportunidades para pedido</title>
  <link rel="stylesheet" href="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/css/loading-overlay.css">
  <link rel="stylesheet" href="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/css/grid-padrao.css">
  <link rel="stylesheet" href="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/css/opportunity-orders.css?v=20261124.4">
  <link rel="stylesheet" href="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/css/powered-by-get.css">
  <snk:load />
</head>
<body>
  <div class="loading-overlay-standard" data-loading-overlay role="status" aria-live="polite" aria-hidden="false">
    <div class="loading-overlay-standard__content">
      <span class="loading-overlay-standard__spinner" aria-hidden="true"></span>
      <strong class="loading-overlay-standard__title" data-loading-title>Carregando oportunidades</strong>
      <span class="loading-overlay-standard__message" data-loading-message>Consultando a fila de avaliação.</span>
    </div>
  </div>

  <div class="dashboard-shell" data-dashboard-shell>
    <header class="dashboard-header">
      <div class="dashboard-heading">
        <p class="eyebrow">Integração Zoho · Sankhya</p>
        <h1>Oportunidades para pedido</h1>
        <p>Revise os dados recebidos e prepare cada oportunidade antes da criação do pedido.</p>
      </div>
      <div class="dashboard-actions" aria-label="Ações da fila">
        <button type="button" class="button button--secondary" id="refreshButton">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>
          <span>Atualizar</span>
        </button>
        <button type="button" class="button button--primary" id="searchOpportunityButton">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4M11 8v6M8 11h6"/></svg>
          <span>Buscar oportunidade</span>
        </button>
      </div>
    </header>

    <div class="dashboard-workspace">
      <aside class="filter-sidebar" aria-labelledby="filtersTitle">
        <div class="filter-heading">
          <span class="filter-heading__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg></span>
          <div><strong id="filtersTitle">Filtros</strong><span>Fila de oportunidades</span></div>
        </div>

        <label class="field" for="searchFilter">
          <span>Buscar</span>
          <span class="text-control text-control--search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
            <input id="searchFilter" type="search" placeholder="ID, prospect ou responsável">
          </span>
        </label>

        <div class="field choice-field" data-choice-field>
          <span id="statusFilterLabel">Situação</span>
          <button type="button" class="choice-field__button" id="statusFilterButton" aria-labelledby="statusFilterLabel statusFilterValue" aria-expanded="false" aria-haspopup="listbox">
            <span id="statusFilterValue">Todas</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5"/></svg>
          </button>
          <div class="choice-field__menu" id="statusFilterMenu" role="listbox" aria-labelledby="statusFilterLabel" hidden>
            <button type="button" role="option" data-value="" aria-selected="true"><span>Todas</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>
            <button type="button" role="option" data-value="Pendente" aria-selected="false"><span>Pendente</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>
            <button type="button" role="option" data-value="Erro" aria-selected="false"><span>Erro</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>
            <button type="button" role="option" data-value="Importado" aria-selected="false"><span>Importado</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>
          </div>
        </div>

        <label class="field" for="startDateFilter">
          <span>Importada a partir de</span>
          <span class="date-control">
            <input id="startDateFilter" type="date" lang="pt-BR" aria-describedby="dateFilterHelp">
            <button type="button" class="date-control__button" data-calendar-for="startDateFilter" aria-label="Abrir calendário da data inicial" title="Abrir calendário da data inicial">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zM7 2v4M17 2v4M3 9h18"/></svg>
            </button>
          </span>
        </label>

        <label class="field" for="endDateFilter">
          <span>Importada até</span>
          <span class="date-control">
            <input id="endDateFilter" type="date" lang="pt-BR" aria-describedby="dateFilterHelp">
            <button type="button" class="date-control__button" data-calendar-for="endDateFilter" aria-label="Abrir calendário da data final" title="Abrir calendário da data final">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zM7 2v4M17 2v4M3 9h18"/></svg>
            </button>
          </span>
        </label>
        <small id="dateFilterHelp" class="field-help">Use o calendário ou informe o período desejado.</small>

        <div class="filter-actions">
          <button type="button" class="button button--primary" id="applyFiltersButton">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>
            <span>Aplicar filtros</span>
          </button>
          <button type="button" class="button button--secondary" id="clearFiltersButton">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M8 7l1 13h6l1-13"/></svg>
            <span>Limpar</span>
          </button>
        </div>
        <p class="filter-feedback" id="filterFeedback" role="alert" hidden></p>
      </aside>

      <main class="queue-panel" aria-labelledby="queueTitle">
        <header class="queue-heading">
          <div><p class="eyebrow">Avaliação operacional</p><h2 id="queueTitle">Oportunidades integradas</h2></div>
          <span class="queue-count" id="queueCount" aria-live="polite">0 registros</span>
        </header>
        <p class="page-feedback" id="pageFeedback" role="alert" hidden></p>
        <div class="table-wrap queue-table-wrap">
          <table id="opportunityGrid" class="data-grid-standard" data-grid-name="oportunidades-zoho" data-grid-page-size="50" data-grid-heatmap-control="false">
            <thead><tr>
              <th data-grid-column-key="acao" data-grid-pinned="true" data-grid-pinnable="false" data-grid-resizable="false">Ação</th>
              <th data-grid-column-key="situacao">Situação</th>
              <th data-grid-column-key="deal">ID do Deal</th>
              <th data-grid-column-key="prospect">Prospect</th>
              <th data-grid-column-key="parceiro">Parceiro</th>
              <th data-grid-column-key="responsavel">Responsável</th>
              <th data-grid-column-key="quote">Quote</th>
              <th data-grid-column-key="importacao" data-grid-format="date">Importação</th>
              <th data-grid-column-key="pedido">Pedido</th>
            </tr></thead>
            <tbody><tr><td colspan="9"><div class="empty-state">Carregando oportunidades.</div></td></tr></tbody>
          </table>
        </div>
      </main>
    </div>

    <footer class="powered-by-get" aria-label="Desenvolvido pela GET! Grupo">
      <span class="powered-by-get__label">Powered by</span>
      <img class="powered-by-get__logo" src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/assets/logo-get.png" alt="GET! Grupo">
    </footer>
  </div>

  <dialog class="dialog opportunity-dialog" id="opportunityDialog" aria-labelledby="opportunityDialogTitle">
    <form method="dialog" class="dialog__surface opportunity-dialog__surface" id="opportunityForm">
      <header class="dialog__header">
        <div><p class="eyebrow">Avaliação da oportunidade</p><h2 id="opportunityDialogTitle">Oportunidade</h2><p id="opportunityDialogSubtitle"></p></div>
        <button type="button" class="icon-button" id="closeOpportunityButton" aria-label="Fechar avaliação" title="Fechar avaliação">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </header>
      <div class="dialog__body opportunity-dialog__body">
        <aside class="crm-reference" aria-labelledby="crmReferenceTitle">
          <header class="crm-reference__header">
            <p class="eyebrow">Referência recebida</p>
            <h3 id="crmReferenceTitle">Dados originais do CRM</h3>
            <p>Use estas informações para conferir o pedido que será criado.</p>
            <button type="button" class="crm-reference__shortcut" id="openKitRegistrationButton" title="Abrir cadastro de KIT no Sankhya">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7l8-4 8 4-8 4-8-4zM4 7v10l8 4 8-4V7M12 11v10"/></svg>
              <span>Cadastro de KIT</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h10v10M19 5 8 16M5 9v10h10"/></svg>
            </button>
          </header>
          <section class="crm-reference__section" aria-labelledby="crmDealTitle">
            <h4 id="crmDealTitle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v12H4zM8 7V4h8v3M4 11h16"/></svg><span>Oportunidade</span></h4>
            <dl id="crmDealData"></dl>
          </section>
          <section class="crm-reference__section" aria-labelledby="crmAccountTitle">
            <h4 id="crmAccountTitle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V5h10v16M14 9h6v12M8 9h2M8 13h2M8 17h2M17 13h1M17 17h1"/></svg><span>Cliente informado</span></h4>
            <dl id="crmAccountData"></dl>
          </section>
          <section class="crm-reference__section" aria-labelledby="crmQuoteTitle">
            <h4 id="crmQuoteTitle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/></svg><span>Proposta</span></h4>
            <dl id="crmQuoteData"></dl>
          </section>
        </aside>

        <div class="assessment-workspace">
          <div class="assessment-tabs-bar">
            <div class="assessment-tabs" role="tablist" aria-label="Etapas da avaliação">
              <button type="button" class="assessment-tab" id="headerTab" role="tab" aria-controls="headerPanel" aria-selected="true" data-assessment-tab="header">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>
                <span>Cabeçalho</span><span class="assessment-tab__count" id="headerTabCount">Conferir</span>
              </button>
              <button type="button" class="assessment-tab" id="itemsTab" role="tab" aria-controls="itemsPanel" aria-selected="false" tabindex="-1" data-assessment-tab="items">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16M7 4v4M7 10v4M7 16v4"/></svg>
                <span>Itens</span><span class="assessment-tab__count" id="itemsTabCount">0</span>
              </button>
            </div>
            <section class="items-value-comparison" id="itemsValueComparison" aria-label="Comparativo de valores entre CRM e ERP" hidden>
              <div class="items-value-comparison__metric">
                <span>Total CRM</span>
                <strong id="crmTotalValue">R$ 0,00</strong>
                <small>Itens recebidos da oportunidade</small>
              </div>
              <div class="items-value-comparison__metric">
                <span>Total ERP</span>
                <strong id="erpTotalValue">R$ 0,00</strong>
                <small id="erpTotalSummary">Nenhum produto vinculado</small>
              </div>
              <div class="items-value-comparison__metric items-value-comparison__metric--difference" id="itemsTotalDifferenceMetric" data-balance="equal">
                <span>Diferença (ERP − CRM)</span>
                <strong id="itemsTotalDifference">R$ 0,00</strong>
                <small id="itemsTotalDifferenceStatus">Totais equivalentes</small>
              </div>
            </section>
          </div>

          <section class="assessment-panel" id="headerPanel" role="tabpanel" aria-labelledby="headerTab" data-assessment-panel="header">
            <div class="review-section" aria-labelledby="headerReviewTitle">
              <header class="section-heading"><div><p class="eyebrow">Dados do pedido</p><h3 id="headerReviewTitle">Cabeçalho para conferência</h3></div><span class="section-note">Dados salvos na oportunidade</span></header>
              <input id="headerModel" type="hidden">
              <div class="header-fields">
                <div class="form-field header-lookup header-lookup--partner" data-header-lookup="partner">
                  <label for="headerPartner">Parceiro</label>
                  <div class="header-lookup__control"><input id="headerPartner" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerPartnerResults" placeholder="Pesquisar por código ou nome"><button type="button" class="header-lookup__button header-lookup__button--partner-search" data-header-lookup-open="partner" aria-label="Pesquisar parceiro" title="Pesquisar parceiro"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button><button type="button" class="header-lookup__button header-lookup__button--add" id="openPartnerRegistrationButton" aria-label="Abrir cadastro de parceiro" title="Abrir cadastro de parceiro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
                  <div class="header-lookup__results" id="headerPartnerResults" role="listbox" data-header-lookup-results="partner" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="company">
                  <label for="headerCompany">Empresa</label>
                  <div class="header-lookup__control"><input id="headerCompany" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerCompanyResults" placeholder="Pesquisar por código ou nome"><button type="button" class="header-lookup__button" data-header-lookup-open="company" aria-label="Pesquisar empresa" title="Pesquisar empresa"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerCompanyResults" role="listbox" data-header-lookup-results="company" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="operationType">
                  <label for="headerOperationType">Tipo de operação</label>
                  <div class="header-lookup__control"><input id="headerOperationType" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerOperationTypeResults" placeholder="Pesquisar por código ou descrição"><button type="button" class="header-lookup__button" data-header-lookup-open="operationType" aria-label="Pesquisar tipo de operação" title="Pesquisar tipo de operação"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerOperationTypeResults" role="listbox" data-header-lookup-results="operationType" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="negotiationType">
                  <label for="headerNegotiationType">Tipo de negociação</label>
                  <div class="header-lookup__control"><input id="headerNegotiationType" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerNegotiationTypeResults" placeholder="Pesquisar por código ou descrição"><button type="button" class="header-lookup__button" data-header-lookup-open="negotiationType" aria-label="Pesquisar tipo de negociação" title="Pesquisar tipo de negociação"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerNegotiationTypeResults" role="listbox" data-header-lookup-results="negotiationType" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="seller">
                  <label for="headerSeller">Vendedor</label>
                  <div class="header-lookup__control"><input id="headerSeller" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerSellerResults" placeholder="Pesquisar por código ou nome"><button type="button" class="header-lookup__button" data-header-lookup-open="seller" aria-label="Pesquisar vendedor" title="Pesquisar vendedor"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerSellerResults" role="listbox" data-header-lookup-results="seller" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="costCenter">
                  <label for="headerCostCenter">Centro de resultado</label>
                  <div class="header-lookup__control"><input id="headerCostCenter" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerCostCenterResults" placeholder="Pesquisar por código ou descrição"><button type="button" class="header-lookup__button" data-header-lookup-open="costCenter" aria-label="Pesquisar centro de resultado" title="Pesquisar centro de resultado"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerCostCenterResults" role="listbox" data-header-lookup-results="costCenter" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="project">
                  <label for="headerProject">Projeto</label>
                  <div class="header-lookup__control"><input id="headerProject" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerProjectResults" placeholder="Pesquisar por código ou descrição"><button type="button" class="header-lookup__button" data-header-lookup-open="project" aria-label="Pesquisar projeto" title="Pesquisar projeto"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerProjectResults" role="listbox" data-header-lookup-results="project" hidden></div>
                </div>
                <div class="form-field header-lookup" data-header-lookup="nature">
                  <label for="headerNature">Natureza</label>
                  <div class="header-lookup__control"><input id="headerNature" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="headerNatureResults" placeholder="Pesquisar por código ou descrição"><button type="button" class="header-lookup__button" data-header-lookup-open="nature" aria-label="Pesquisar natureza" title="Pesquisar natureza"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></button></div>
                  <div class="header-lookup__results" id="headerNatureResults" role="listbox" data-header-lookup-results="nature" hidden></div>
                </div>
              </div>
              <p class="header-model-feedback" id="headerModelFeedback" role="status" aria-live="polite" hidden></p>
            </div>
          </section>

          <section class="assessment-panel" id="itemsPanel" role="tabpanel" aria-labelledby="itemsTab" data-assessment-panel="items" hidden>
            <div class="review-section items-section" aria-labelledby="itemsReviewTitle">
              <header class="section-heading section-heading--items">
                <div><p class="eyebrow">Conciliação</p><h3 id="itemsReviewTitle">Kits e componentes</h3><p id="itemsSummary">Carregando a lista de componentes.</p></div>
                <button type="button" class="button button--secondary" id="addKitButton">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                  <span>Adicionar KIT</span>
                </button>
              </header>
              <div class="reconciliation-alerts" id="reconciliationAlerts" aria-live="polite"></div>
              <div class="item-list" id="itemList"></div>
            </div>
          </section>
        </div>
      </div>
      <footer class="dialog__footer dialog__footer--assessment">
        <div class="dialog__footer-start">
          <button type="button" class="button button--secondary" id="cancelOpportunityButton">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            <span>Fechar</span>
          </button>
        </div>
        <p id="assessmentSaveFeedback" role="status" aria-live="polite">Salve a avaliação antes de criar o pedido.</p>
        <div class="dialog__footer-actions">
          <button type="button" class="button button--primary" id="saveAssessmentButton">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12l2 2v14H5zM8 4v6h8V4M8 16h8"/></svg>
            <span>Salvar avaliação</span>
          </button>
          <button type="button" class="button button--secondary" id="createOrderButton" disabled aria-describedby="assessmentSaveFeedback" title="Salve a avaliação antes de criar o pedido">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>
            <span>Criar pedido</span>
          </button>
        </div>
      </footer>
    </form>
  </dialog>

  <dialog class="dialog compact-dialog" id="dealSearchDialog" aria-labelledby="dealSearchTitle">
    <form method="dialog" class="dialog__surface compact-dialog__surface" id="dealSearchForm">
      <header class="dialog__header"><div><p class="eyebrow">Busca pontual</p><h2 id="dealSearchTitle">Buscar oportunidade</h2><p>Informe o ID do Deal já recebido do Zoho.</p></div><button type="button" class="icon-button" data-close-dialog="dealSearchDialog" aria-label="Fechar busca" title="Fechar busca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      <div class="dialog__body"><label class="form-field"><span>ID do Deal</span><input id="dealSearchInput" type="text" autocomplete="off" required></label><p class="dialog-feedback" id="dealSearchFeedback" role="alert" hidden></p></div>
      <footer class="dialog__footer"><p>A consulta não aciona a importação no Zoho nesta fase.</p><div><button type="button" class="button button--secondary" data-close-dialog="dealSearchDialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>Cancelar</span></button><button type="submit" class="button button--primary"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg><span>Buscar</span></button></div></footer>
    </form>
  </dialog>

  <dialog class="dialog compact-dialog product-dialog" id="productDialog" aria-labelledby="productDialogTitle">
    <form method="dialog" class="dialog__surface compact-dialog__surface" id="productSearchForm">
      <header class="dialog__header"><div><p class="eyebrow">Produtos Sankhya</p><h2 id="productDialogTitle">Selecionar produto</h2><p id="productDialogContext">Pesquise e selecione o produto que será usado neste item.</p></div><button type="button" class="icon-button" data-close-dialog="productDialog" aria-label="Fechar pesquisa de produtos" title="Fechar pesquisa de produtos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      <div class="dialog__body product-dialog__body">
        <div class="product-dialog__top">
          <section class="product-source-context" id="productSourceContext" aria-labelledby="productSourceTitle" hidden>
            <div class="product-source-context__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7l8-4 8 4-8 4-8-4zM4 7v10l8 4 8-4V7M12 11v10"/></svg></div>
            <div><p class="eyebrow" id="productSourceTitle">Item recebido do CRM · referência</p><strong id="productSourceName"></strong><span class="product-source-context__component" id="productSourceComponent"></span><span id="productSourceMeta"></span></div>
          </section>
          <div class="product-search-panel">
            <label class="form-field" for="productSearchInput"><span>Localizar produto</span></label>
            <div class="product-search-control">
              <svg class="product-search-control__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
              <input id="productSearchInput" type="search" minlength="2" autocomplete="off" enterkeyhint="search" placeholder="Ex.: 10154 ou Estação total" aria-describedby="productSearchHint">
              <button type="submit" class="button button--primary" id="productSearchButton">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
                <span>Pesquisar</span>
              </button>
            </div>
            <p class="field-help" id="productSearchHint">Digite ao menos 2 caracteres. A busca começa pela linha do componente recebida do Zoho.</p>
          </div>
        </div>
        <p class="dialog-feedback" id="productSearchFeedback" role="alert" hidden></p>
        <div class="product-results-heading">
          <strong id="productResultsSummary" role="status" aria-live="polite">Aguardando pesquisa</strong>
          <span>Clique para marcar; use duplo clique ou o botão Selecionar para confirmar</span>
        </div>
        <div class="product-results table-wrap" aria-label="Resultados da pesquisa">
          <table id="productResultsGrid" class="data-grid-standard product-results-grid" data-grid-name="produtos-sankhya-vinculo" data-grid-heatmap-control="false">
            <thead><tr>
              <th data-grid-column-key="codigo">Código</th>
              <th data-grid-column-key="descricao">Descrição</th>
              <th data-grid-column-key="ativo">Ativo</th>
              <th data-grid-column-key="fabricante">Fabricante</th>
              <th data-grid-column-key="grupo">Grupo</th>
              <th data-grid-column-key="ncm">NCM</th>
              <th data-grid-column-key="unidade">Unidade</th>
              <th data-grid-column-key="usado-como">Usado como</th>
              <th data-grid-column-key="acao" data-grid-resizable="false" data-grid-pinnable="false">Ação</th>
            </tr></thead>
            <tbody id="productResults"><tr><td colspan="9"><div class="empty-state product-empty">Digite um código ou parte da descrição para localizar o produto.</div></td></tr></tbody>
          </table>
        </div>
      </div>
      <footer class="dialog__footer"><p>Somente produtos ativos são apresentados.</p><div><button type="button" class="button button--secondary" data-close-dialog="productDialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>Cancelar</span></button></div></footer>
    </form>
  </dialog>

  <dialog class="dialog compact-dialog manual-entry-dialog" id="manualEntryDialog" aria-labelledby="manualEntryTitle">
    <form method="dialog" class="dialog__surface compact-dialog__surface" id="manualEntryForm">
      <header class="dialog__header"><div><p class="eyebrow">Conciliação</p><h2 id="manualEntryTitle">Adicionar KIT</h2><p id="manualEntryContext">Informe como o novo item será identificado na avaliação.</p></div><button type="button" class="icon-button" data-close-dialog="manualEntryDialog" aria-label="Fechar inclusão" title="Fechar inclusão"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      <div class="dialog__body">
        <label class="form-field" for="manualEntryInput"><span id="manualEntryLabel">Nome do KIT</span><input id="manualEntryInput" type="text" maxlength="4000" autocomplete="off" required placeholder="Informe uma descrição clara"></label>
        <p class="dialog-feedback" id="manualEntryFeedback" role="alert" hidden></p>
      </div>
      <footer class="dialog__footer"><p>O item poderá ser complementado antes de salvar.</p><div><button type="button" class="button button--secondary" data-close-dialog="manualEntryDialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>Cancelar</span></button><button type="submit" class="button button--primary"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Adicionar</span></button></div></footer>
    </form>
  </dialog>

  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/xlsx-export.js"></script>
  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/grid-padrao.js?v=20261124.4"></script>
  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/remove-sankhya-native-filters.js"></script>
  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/loading-overlay.js"></script>
  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/sankhya-save-record.js"></script>
  <script src="${BASE_FOLDER}GEOMAT_Oportunidades_Zoho/js/opportunity-orders.js?v=20261124.8"></script>
</body>
</html>

