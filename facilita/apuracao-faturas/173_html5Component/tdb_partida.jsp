<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8" isELIgnored="false" errorPage="erro.jsp" %>
<!DOCTYPE html>
<%@ taglib uri="http://java.sun.com/jstl/core_rt" prefix="c" %>
<%@ taglib prefix="snk" uri="/WEB-INF/tld/sankhyaUtil.tld" %>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Apura&ccedil;&atilde;o de Faturas</title>
    <link rel="stylesheet" href="${BASE_FOLDER}/css/style.css?v=2026.11.30.1">
    <snk:load/>
</head>
<body>
<snk:load>
    <jsp:include page="dados.jsp"/>
    <script>window.FACILITA_APURACAO_BASE = "${BASE_FOLDER}";</script>
    <script>window.FACILITA_APURACAO_NUAPURACAO = "<c:out value='${NUAPURACAO}' default=''/>";</script>
    <script>window.FACILITA_APURACAO_USER = { codusu: "<c:out value='${CODUSU_LOG}' default=''/>" };</script>
    <script>window.FACILITA_APURACAO_PREFS = {
        rootEntity: "AD_APURACAOCONF",
        confField: "CONF"
    };</script>
    <script>window.FACILITA_APURACAO_FACADE = {
        appKey: "0bace5b4-6687-4507-9093-a80a82a03bcb",
        serviceName: "ApuracaoDashboardSP",
        servicePrefix: "0bace5b4-6687-4507-9093-a80a82a03bcb@ApuracaoDashboardSP",
        servicePath: "/mge/service.sbr",
        atualizarBotaoId: 77,
        tarefaBotaoId: 78,
        confirmarBotaoId: 79
    };</script>
    <script src="${BASE_FOLDER}/javascript/sankhya-parameter-drawer-guard.js"></script>
    <script src="${BASE_FOLDER}/javascript/script.js?v=2026.11.30.1"></script>
</snk:load>

<main class="shell" id="apuracao-dashboard">
    <header class="hero">
        <div>
            <p class="eyebrow">FACILITA &middot; FATURAMENTO</p>
            <h1>Apura&ccedil;&atilde;o de Faturas</h1>
            <p class="lede">Consulte, revise e acompanhe o estado das contas antes do faturamento.</p>
        </div>
        <a class="powered-by hero__brand" href="https://getgruponewtry.netlify.app/" target="_blank" rel="noopener noreferrer">
            <span>Powered by</span>
            <img src="${BASE_FOLDER}/css/logo-get.png" alt="GET! Grupo" width="132" height="44">
        </a>
        <div class="hero__actions" aria-label="A&ccedil;&otilde;es da lista">
            <button type="button" id="btn-refresh" class="btn btn--quiet">Atualizar</button>
            <button type="button" id="btn-export" class="btn btn--accent">Exportar CSV</button>
        </div>
    </header>

    <div class="workbench">
    <section class="panel workbench__top">
        <section class="work-toolbar work-toolbar--in-top" aria-label="Resumo e filtros da lista" aria-live="polite">
            <div class="work-toolbar__metrics">
                <div class="work-toolbar__metric">
                    <span class="work-toolbar__label">Registros</span>
                    <strong id="row-count">0</strong>
                </div>
                <div class="work-toolbar__metric">
                    <span class="work-toolbar__label">Pendentes</span>
                    <strong id="pending-count">0</strong>
                </div>
                <div class="work-toolbar__metric">
                    <span class="work-toolbar__label">Com anexo</span>
                    <strong id="attachment-count">0</strong>
                </div>
            </div>
            <div class="work-toolbar__filters">
                <div class="work-toolbar__server-filters" role="group" aria-label="Filtros da consulta no servidor">
                    <label class="filter-control filter-control--month" for="server-filter-reference">
                        <span>M&ecirc;s refer&ecirc;ncia</span>
                        <input type="month" id="server-filter-reference" name="server-filter-reference" autocomplete="off">
                    </label>
                    <label class="filter-control filter-control--toggle" for="server-filter-pending">
                        <input type="checkbox" id="server-filter-pending" name="server-filter-pending">
                        <span>Somente pendentes</span>
                    </label>
                    <label class="filter-control filter-control--toggle" for="server-filter-attachment">
                        <input type="checkbox" id="server-filter-attachment" name="server-filter-attachment">
                        <span>Possui anexo</span>
                    </label>
                    <button type="button" class="btn btn--quiet btn--compact" id="btn-apply-server-filters">Aplicar</button>
                </div>
                <label class="filter-control filter-control--search">
                    <span>Pesquisar</span>
                    <input type="search" id="filter-text" placeholder="N&uacute;mero, conta, contrato..." autocomplete="off">
                </label>
                <label class="filter-control">
                    <span>Campo</span>
                    <select id="filter-field">
                        <option value="T">Todos os campos</option>
                        <option value="NUAPURACAO">Sequ&ecirc;ncia</option>
                        <option value="CODCONTA">Conta</option>
                        <option value="NUMCONTRATO">Contrato</option>
                        <option value="NOMECLIENTE">Nome Cliente</option>
                        <option value="RAZAOCLIENTE">Raz&atilde;o Cliente</option>
                        <option value="NOMETITULAR">Titular</option>
                        <option value="NOMEOPERADORA">Operadora</option>
                        <option value="NOMECONTAOPERADORA">Nome da conta na operadora</option>
                        <option value="APELIDOVEND">Consultor relacionamento</option>
                        <option value="CONSULTOR">Consultor de Autoriza&ccedil;&atilde;o</option>
                        <option value="CONSULTORREL">Consultor de Relacionamento</option>
                        <option value="CLIENTE">C&oacute;d. cliente</option>
                        <option value="OPERADORA">C&oacute;d. operadora</option>
                        <option value="TITULARIDADE">C&oacute;d. titular</option>
                        <option value="NUNOTA">Faturamento</option>
                        <option value="VALOR">Valor</option>
                        <option value="DTVENC">Vencimento</option>
                    </select>
                </label>
            </div>
        </section>
        <div class="workbench-detail" aria-label="Detalhe da apura&ccedil;&atilde;o">
            <section id="detail-empty" class="detail-empty detail-empty--strip" aria-live="polite">
                <p>Selecione uma apura&ccedil;&atilde;o na lista para consultar dados e a&ccedil;&otilde;es.</p>
            </section>
            <section id="detail-panel" class="detail-panel detail-panel--strip" hidden aria-labelledby="detail-title">
                <div class="detail-panel__strip">
                    <div class="detail-panel__zone detail-panel__zone--identity">
                        <div class="detail-panel__head">
                            <div>
                                <span class="eyebrow">APURA&Ccedil;&Atilde;O SELECIONADA</span>
                                <h2 id="detail-title">Detalhes</h2>
                            </div>
                            <span id="detail-state" class="badge badge--muted">Aguardando</span>
                        </div>
                        <div class="detail-actions" aria-label="A&ccedil;&otilde;es da apura&ccedil;&atilde;o">
                            <button type="button" class="btn btn--accent" id="btn-confirm" disabled>Confirmar</button>
                            <div class="detail-actions__secondary">
                                <button type="button" class="btn btn--quiet" id="btn-open-task" disabled>Abrir tarefa</button>
                                <button type="button" class="btn btn--quiet" id="btn-view-attachment" disabled>Ver anexo</button>
                                <button type="button" class="btn btn--quiet" id="btn-attachment-metadata" disabled>Dados anexo</button>
                            </div>
                        </div>
                    </div>
                    <div class="detail-panel__zone detail-panel__zone--edit">
                        <form id="detail-edit" class="detail-edit" novalidate>
                            <fieldset>
                                <legend>Dados edit&aacute;veis</legend>
                                <div class="detail-edit__fields">
                                    <label class="filter-control" for="edit-dtvenc">
                                        <span>Vencimento</span>
                                        <input type="date" id="edit-dtvenc" name="dtvenc" autocomplete="off">
                                    </label>
                                    <label class="filter-control" for="edit-valor">
                                        <span>Valor</span>
                                        <input type="number" id="edit-valor" name="valor" lang="pt-BR" min="0" step="0.01" inputmode="decimal" autocomplete="off">
                                    </label>
                                    <button type="submit" class="btn btn--quiet" id="btn-save-edit" disabled>Salvar altera&ccedil;&otilde;es</button>
                                </div>
                                <p id="edit-draft-hint" class="edit-draft-hint" role="status" aria-live="polite" hidden>Altera&ccedil;&otilde;es n&atilde;o salvas</p>
                            </fieldset>
                        </form>
                    </div>
                    <div class="detail-panel__zone detail-panel__zone--attach">
                        <fieldset class="attachment-editor">
                            <legend>Anexo</legend>
                            <div class="attachment-editor__fields">
                                <label class="filter-control" for="attachment-file">
                                    <span>Arquivo</span>
                                    <input type="file" id="attachment-file" name="attachment" autocomplete="off">
                                </label>
                                <label class="filter-control" for="attachment-type">
                                    <span>Tipo</span>
                                    <select id="attachment-type" name="attachmentType" autocomplete="off">
                                        <option value="">Selecione</option>
                                        <option value="FO">Original</option>
                                        <option value="2V">2&ordf; via</option>
                                        <option value="FA">Ajustada</option>
                                        <option value="BO">Boleto</option>
                                        <option value="NF">Nota Fiscal</option>
                                        <option value="RE">Resumida</option>
                                    </select>
                                </label>
                                <button type="button" class="btn btn--quiet" id="btn-upload-attachment" disabled>Enviar anexo</button>
                            </div>
                            <p id="attachment-status" class="attachment-status" role="status" aria-live="polite" hidden></p>
                        </fieldset>
                    </div>
                    <div class="detail-panel__zone detail-panel__zone--access">
                        <fieldset class="access-panel">
                            <legend>Acesso &agrave; operadora</legend>
                            <div id="access-body" class="detail-grid access-grid"></div>
                        </fieldset>
                    </div>
                </div>
                <div id="detail-message" class="inline-message" role="status" aria-live="polite" hidden></div>
            </section>
        </div>
    </section>
    <section class="panel workbench__list" aria-labelledby="grid-title">
        <div class="panel__head">
            <div>
                <span class="eyebrow">LISTA PRINCIPAL</span>
                <h2 id="grid-title">Contas em apura&ccedil;&atilde;o</h2>
            </div>
            <div class="panel__tools grid-layout-tools">
                <label class="filter-control" for="grid-layout-select">
                    <span>Configura&ccedil;&otilde;es salvas</span>
                    <select id="grid-layout-select" disabled>
                        <option value="">Selecione uma configura&ccedil;&atilde;o</option>
                    </select>
                </label>
                <button type="button" class="btn btn--quiet" id="grid-layout-open" aria-haspopup="dialog"><span aria-hidden="true">&#9881;</span> Configurar grade</button>
            </div>
        </div>
        <dialog class="column-picker grid-layout-dialog" id="column-picker" aria-labelledby="grid-layout-title">
            <form id="grid-layout-form">
                <h2 id="grid-layout-title">Configurar grade</h2>
                <div class="column-picker__menu" id="column-picker-menu" aria-label="Escolher colunas vis&iacute;veis"></div>
                <label class="filter-control" for="grid-layout-name">
                    <span>Nome da configura&ccedil;&atilde;o</span>
                    <input id="grid-layout-name" type="text" maxlength="80" required>
                </label>
                <label class="grid-layout-default">
                    <input id="grid-layout-default" type="checkbox"> Definir como padr&atilde;o
                </label>
                <p id="grid-layout-feedback" role="status" aria-live="polite"></p>
                <div id="grid-layout-deletion" class="grid-layout-deletion" hidden>
                    <p id="grid-layout-deletion-question"></p>
                    <div class="grid-layout-actions">
                        <button type="button" class="btn btn--quiet" id="grid-layout-delete-cancel"><span aria-hidden="true">&#215;</span> Cancelar</button>
                        <button type="button" class="btn btn--quiet grid-layout-delete" id="grid-layout-delete-confirm"><span aria-hidden="true">&#128465;</span> Confirmar exclus&atilde;o</button>
                    </div>
                </div>
                <div class="grid-layout-actions">
                    <button type="button" class="btn btn--quiet grid-layout-delete" id="grid-layout-delete" disabled><span aria-hidden="true">&#128465;</span> Excluir selecionada</button>
                    <button type="button" class="btn btn--quiet" id="grid-layout-close"><span aria-hidden="true">&#215;</span> Fechar</button>
                    <button type="submit" class="btn btn--accent" id="grid-layout-save" disabled><span aria-hidden="true">&#128190;</span> Salvar configura&ccedil;&atilde;o</button>
                </div>
            </form>
        </dialog>
        <div class="pagination-bar" id="pagination-bar" aria-label="Pagina&ccedil;&atilde;o da lista">
            <label class="filter-control pagination-bar__size" for="page-size">
                <span>Registros por p&aacute;gina</span>
                <select id="page-size" autocomplete="off">
                    <option value="15" selected>15</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                </select>
            </label>
            <div class="pagination-bar__nav">
                <button type="button" class="btn btn--quiet" id="page-prev" disabled>Anterior</button>
                <span id="page-status" class="pagination-bar__status">P&aacute;gina 1 de 1</span>
                <button type="button" class="btn btn--quiet" id="page-next" disabled>Pr&oacute;xima</button>
            </div>
        </div>
        <div class="table-wrap" tabindex="0">
            <table id="grid-apuracoes">
                <thead>
                <tr id="grid-apuracoes-head" class="grid-head-row"></tr>
                <tr id="grid-apuracoes-filter-head" class="grid-filter-row"></tr>
                </thead>
                <tbody id="grid-apuracoes-body"></tbody>
            </table>
        </div>
        <div id="grid-empty" class="empty-state" hidden>
            <strong>Nenhuma apura&ccedil;&atilde;o encontrada</strong>
            <span>Revise o m&ecirc;s ou os filtros selecionados.</span>
        </div>
        <div id="grid-loading" class="loading-state">Carregando dados...</div>
        <div id="grid-error" class="error-state" role="alert" hidden>
            <strong>N&atilde;o foi poss&iacute;vel carregar as apura&ccedil;&otilde;es.</strong>
            <span id="grid-error-detail">Tente atualizar a consulta.</span>
        </div>
    </section>
    </div>
</main>
<div id="error-dialog" class="notice-dialog notice-dialog--error" hidden>
    <div class="notice-dialog__panel" role="alertdialog" aria-modal="true" aria-labelledby="error-dialog-title">
        <h2 id="error-dialog-title">Erro</h2>
        <p id="error-dialog-message"></p>
        <button type="button" class="btn btn--accent" id="error-dialog-close">OK</button>
    </div>
</div>
<div id="discard-draft-dialog" class="notice-dialog" hidden>
    <div class="notice-dialog__panel" role="alertdialog" aria-modal="true" aria-labelledby="discard-draft-title" aria-describedby="discard-draft-message">
        <h2 id="discard-draft-title">Altera&ccedil;&otilde;es n&atilde;o salvas</h2>
        <p id="discard-draft-message">Valor e vencimento ainda n&atilde;o foram salvos. Trocar de apura&ccedil;&atilde;o descarta essas altera&ccedil;&otilde;es.</p>
        <div class="notice-dialog__actions">
            <button type="button" class="btn btn--quiet" id="discard-draft-cancel">Continuar editando</button>
            <button type="button" class="btn btn--accent" id="discard-draft-confirm">Descartar e trocar</button>
        </div>
    </div>
</div>
<div id="success-dialog" class="notice-dialog" hidden>
    <div class="notice-dialog__panel" role="alertdialog" aria-modal="true" aria-labelledby="success-dialog-title">
        <h2 id="success-dialog-title">Altera&ccedil;&otilde;es salvas</h2>
        <p id="success-dialog-message"></p>
        <button type="button" class="btn btn--accent" id="success-dialog-close">Fechar</button>
    </div>
</div>
<div id="attachment-metadata-dialog" class="notice-dialog notice-dialog--wide" hidden>
    <div class="notice-dialog__panel attachment-metadata__panel" role="dialog" aria-modal="true" aria-labelledby="attachment-metadata-title">
        <h2 id="attachment-metadata-title">Dados do anexo</h2>
        <p id="attachment-metadata-subtitle" class="attachment-metadata__subtitle"></p>
        <div id="attachment-metadata-body" class="attachment-metadata__body" tabindex="-1">
            <p class="attachment-metadata__status" id="attachment-metadata-status">Carregando…</p>
        </div>
        <p id="attachment-metadata-feedback" class="attachment-metadata__feedback" role="status" aria-live="polite" tabindex="-1" hidden></p>
        <div class="attachment-metadata__footer">
            <button type="button" class="btn btn--danger" id="attachment-metadata-remove" disabled>Remover anexo</button>
            <button type="button" class="btn btn--accent" id="attachment-metadata-close">Fechar</button>
        </div>
    </div>
</div>
</body>
</html>
