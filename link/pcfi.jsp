<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isELIgnored="false" errorPage="erro.jsp"%>
<!DOCTYPE html>
<%@ taglib uri="http://java.sun.com/jstl/core_rt" prefix="c" %>
<%@ taglib prefix="snk" uri="/WEB-INF/tld/sankhyaUtil.tld" %>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#f3f5f6">
    <title>PCFI - Conferência de Pedidos de Compra</title>
    <link rel="preload" href="${BASE_FOLDER}/fonts/ibm-plex-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${BASE_FOLDER}/css/style.css?v=20261202f">
    <script src="${BASE_FOLDER}/javascript/parameter-drawer-guard.js"></script>
    
    <snk:load />
    
</head>
<body>
<a class="skip-link" href="#main-content">Ir para o conteúdo</a>
<snk:load>
<jsp:include page="dados.jsp" />
<div id="app" class="app-shell">
    <header class="topbar">
        <div>
            <p class="eyebrow">PCFI</p>
            <h1 id="pageTitle">Pedidos de Compra Pendentes</h1>
            <p id="pageSubtitle">A grade mostra só as ordens do seu CR e, quando houver, da TOP configurada.</p>
        </div>
        <div class="topbar-aside">
            <div class="topbar-actions">
                <button id="btnVoltar" class="btn btn-ghost hidden" type="button" hidden>Voltar</button>
                <button id="btnAtualizar" class="btn btn-secondary" type="button">Atualizar</button>
            </div>
            <img class="brand-get" src="${BASE_FOLDER}/Logo_Get.jpeg" alt="GET! Grupo" width="148" height="48">
        </div>
    </header>

    <main id="main-content" tabindex="-1">
        <section id="viewLista" class="view">
            <div class="fases" role="group" aria-label="Fases do recebimento">
                <button class="fase" type="button" data-fase="conferencia" aria-pressed="false"><span>Conferência</span><strong id="faseConferencia">0</strong><small>Ordens sem PCFI. Contar, informar a nota e gravar.</small></button>
                <button class="fase" type="button" data-fase="inspecao" aria-pressed="false"><span>Inspeção</span><strong id="faseInspecao">0</strong><small>Aguardando qualidade. Embalagem, divergência e foto.</small></button>
                <button class="fase" type="button" data-fase="aprovacao" aria-pressed="false"><span>Aprovação</span><strong id="faseAprovacao">0</strong><small>Divergência já registrada.</small></button>
            </div>
            <div class="panel">
                <div class="panel-head">
                    <h2>Ordens de compra</h2>
                    <div class="busca-pedido">
                        <label for="buscaPedidos">Buscar pedidos:</label>
                        <input id="buscaPedidos" class="search" name="buscaPedidos" type="search" autocomplete="off" placeholder="Buscar OC, fornecedor ou centro…">
                        <button id="btnSolicitarPrioridade" class="btn btn-secondary" type="button" hidden title="Selecione a ordem na grade e solicite a prioridade">Solicitar prioridade</button>
                    </div>
                </div>
                <form id="filtrosTela" class="filters">
                    <label for="filtroEmpresa">Empresa<select id="filtroEmpresa" name="filtroEmpresa"><option value="">Todas</option></select></label>
                    <label for="filtroInicio">Data inicial<input id="filtroInicio" name="filtroInicio" type="date" autocomplete="off"></label>
                    <label for="filtroFim">Data final<input id="filtroFim" name="filtroFim" type="date" autocomplete="off"></label>
                    <label for="filtroFornecedor">Fornecedor<input id="filtroFornecedor" name="filtroFornecedor" type="search" autocomplete="off" placeholder="Nome ou código…"></label>
                    <label for="filtroNu">Nº único da OC<input id="filtroNu" name="filtroNu" type="search" autocomplete="off" placeholder="OC ou NU…"></label>
                    <label for="filtroStatus">Status<select id="filtroStatus" name="filtroStatus"><option value="">Todos</option><option value="SEM">Aguardando Conferência</option><option value="AI">Aguardando Inspeção</option><option value="AT">Aguardando Aprovação Técnica</option><option value="C">Concluído</option><option value="LIBPARC">Liberada parcial</option><option value="N">Negado</option></select></label>
                </form>
                <div class="table-wrap">
                    <table>
                        <colgroup><col><col><col><col><col><col><col><col><col><col><col><col><col><col><col></colgroup>
                        <thead><tr><th>OC</th><th>OP</th><th>Data</th><th>Data prevista</th><th>Empresa</th><th>Fornecedor</th><th>CR</th><th>Qtd. Itens</th><th>Qtd.</th><th>Qtd. pendente</th><th>Qtd. pendente PCFI</th><th>PCFI</th><th>Status</th><th>Entrada</th><th class="col-conf">Conferência</th></tr></thead>
                        <tbody id="pedidosBody"></tbody>
                    </table>
                </div>
                <div id="paginacaoPedidos" class="footer-actions" hidden>
                    <button id="btnPaginaAnterior" class="btn btn-secondary" type="button">Anterior</button>
                    <span id="paginaPedidos" class="badge"></span>
                    <button id="btnProximaPagina" class="btn btn-secondary" type="button">Próxima</button>
                </div>
                <div id="listaVazia" class="empty hidden">Nenhum pedido pendente encontrado para os filtros.</div>
            </div>
        </section>

        <section id="viewPcfis" class="view hidden" hidden>
            <div class="panel">
                <div id="ocContextPcfis" class="context-card"></div>
                <div class="panel-head"><div><h2>PCFIs da ordem de compra</h2><p>Selecione a PCFI e a etapa disponível.</p></div></div>
                <div id="pcfisContainer" class="pcfi-list"></div>
            </div>
            <div class="footer-actions"><button id="btnVoltarPcfis" class="btn btn-ghost" type="button">Voltar</button></div>
        </section>

        <section id="viewEscolhaInspecao" class="view hidden" hidden></section>

        <section id="viewConferencia" class="view hidden" hidden>
            <form id="formConferencia" aria-labelledby="tituloConferencia">
            <div id="ocContext" class="context-card"></div>
            <div class="panel form-panel">
                <div class="section-title"><div><h2 id="tituloConferencia">Identificação do recebimento</h2><p id="subtituloConferencia">O número da nota fiscal é obrigatório.</p></div><span id="qualBadge" class="badge"></span></div>
                <fieldset id="dadosRecebimento" class="form-grid">
                    <legend>Dados do recebimento</legend>
                    <div class="nf-linha">
                        <label class="field nf"><span>Nota Fiscal *</span><input id="numNotaNf" name="numNotaNf" type="text" maxlength="20" inputmode="numeric" autocomplete="off" spellcheck="false" required></label>
                        <label class="field serie"><span>Série *</span><input id="serieNota" name="serieNota" type="text" maxlength="20" autocomplete="off" spellcheck="false" required></label>
                    </div>
                    <label class="field"><span>Observação</span><textarea id="obsGeral" name="obsGeral" rows="2" maxlength="4000" autocomplete="off"></textarea></label>
                </fieldset>
            </div>
            <fieldset class="item-group">
                <legend>Itens da conferência</legend>
                <div id="itensContainer" aria-live="polite" aria-busy="false"></div>
            </fieldset>
            <div id="historicoPcfi" class="historico-pcfi" hidden></div>
            <div id="negativaPcfi" class="callout-negativa" hidden>
                <p id="negativaPcfiTexto">Confirmar a negativa da PCFI inteira? O cabeçalho fica negado. Os itens recebidos continuam liberados ou pendentes.</p>
                <label for="motivoNegativa">Motivo da negativa<textarea id="motivoNegativa" name="motivoNegativa" rows="3" maxlength="500" autocomplete="off" required></textarea></label>
                <div class="footer-actions">
                    <button id="btnConfirmarNegativa" class="btn btn-danger" type="button">Confirmar negativa</button>
                    <button id="btnCancelarNegativa" class="btn btn-ghost" type="button">Voltar</button>
                </div>
            </div>
            <div id="avisoSalvar" class="aviso-salvar" role="alert" hidden>
                <p id="avisoSalvarTexto"></p>
                <button id="btnCorrigirAviso" type="button">Corrigir</button>
            </div>
            <div id="acoesConferencia" class="footer-actions">
                <button id="btnNegar" class="btn btn-danger" type="button">Negar PCFI</button>
                <button id="btnCancelar" class="btn btn-ghost" type="button">Cancelar</button>
                <button id="btnSalvar" class="btn btn-primary" type="button">Salvar conferência</button>
            </div>
            </form>
        </section>
    </main>
</div>

<div id="loading" class="loading hidden" role="status" aria-live="polite" aria-busy="false" hidden><div class="spinner" aria-hidden="true"></div><p id="loadingText">Carregando…</p></div>
<div id="toast" class="toast hidden" role="status" aria-live="polite" aria-atomic="true" hidden></div>

<div id="modalConfirmacao" class="modal-confirmacao hidden" role="dialog" aria-modal="true" aria-labelledby="modalConfirmacaoTitulo" aria-describedby="modalConfirmacaoMensagem" hidden>
    <div class="modal-confirmacao-card" role="document">
        <h2 id="modalConfirmacaoTitulo">Confirmar ação</h2>
        <p id="modalConfirmacaoMensagem">Deseja continuar?</p>
        <div class="modal-confirmacao-actions">
            <button id="btnConfirmacaoCancelar" class="btn btn-ghost" type="button">Cancelar</button>
            <button id="btnConfirmacaoConfirmar" class="btn btn-primary" type="button">Confirmar</button>
        </div>
    </div>
</div>

<div id="modalAvaliar" class="modal-avaliar hidden" role="dialog" aria-modal="true" aria-labelledby="modalAvaliarTitulo" hidden>
    <div class="modal-avaliar-card" role="document">
        <div class="modal-avaliar-head">
            <h2 id="modalAvaliarTitulo">Avaliar</h2>
            <button id="btnFecharAvaliar" class="btn btn-ghost" type="button">Fechar</button>
        </div>
        <div id="avaliarCorpo"></div>
    </div>
</div>

<div id="modalQualidade" class="modal-qualidade hidden" role="dialog" aria-modal="true" aria-labelledby="modalQualidadeTitulo" aria-describedby="modalQualidadeMensagem" hidden>
    <div class="modal-qualidade-card" role="document">
        <h2 id="modalQualidadeTitulo">Finalizar conferência de qualidade</h2>
        <p id="modalQualidadeMensagem">A divergência leva para Aguardando Aprovação Técnica. Sem divergência, a PCFI conclui. Aprovado com ressalva não existe.</p>
        <div class="modal-qualidade-actions">
            <button id="btnQualidadeAprovar" class="btn btn-primary" type="button">Concluir</button>
            <button id="btnQualidadeNegar" class="btn btn-danger" type="button">Negado</button>
            <button id="btnQualidadeCancelar" class="btn btn-ghost" type="button">Cancelar</button>
        </div>
    </div>
</div>

<div id="modalCamera" class="modal-camera hidden" role="dialog" aria-modal="true" aria-labelledby="modalCameraTitulo" aria-describedby="cameraMensagem" hidden>
    <div class="modal-camera-card" role="document">
        <h2 id="modalCameraTitulo">Capturar foto do item</h2>
        <video id="cameraPreview" autoplay playsinline muted></video>
        <p id="cameraMensagem">Posicione a câmera e capture a foto.</p>
        <div class="modal-camera-actions">
            <button id="btnCapturarFoto" class="btn btn-primary" type="button">Capturar foto</button>
            <button id="btnCancelarCamera" class="btn btn-ghost" type="button">Cancelar</button>
        </div>
    </div>
</div>

<div id="modalFiscal" class="modal-fiscal hidden" role="dialog" aria-modal="true" aria-labelledby="modalFiscalTitulo" aria-describedby="modalFiscalMensagem" hidden>
    <div class="modal-fiscal-card">
        <h2 id="modalFiscalTitulo">Análise fiscal</h2>
        <p id="modalFiscalMensagem">Selecione o resultado da análise desta PCFI.</p>
        <div class="modal-fiscal-actions">
            <button id="btnFiscalAprovar" class="btn btn-primary" type="button">Aprovar</button>
            <button id="btnFiscalNegar" class="btn btn-secondary" type="button">Negar</button>
            <button id="btnFiscalCancelar" class="btn btn-ghost" type="button">Realizar depois</button>
        </div>
    </div>
</div>
<div id="data-root" hidden aria-hidden="true">
    <div id="data-pedidos">
        <c:forEach items="${pcfiPedidosApp.rows}" var="row">
            <span class="data-pedido" data-nunota="<c:out value='${row.NUNOTA}'/>" data-numnota="<c:out value='${row.NUMNOTA}'/>" data-op="<c:out value='${row.OP}'/>" data-dtneg="<c:out value='${row.DTNEG}'/>" data-dtprevent="<c:out value='${row.DTPREVENT}'/>" data-codemp="<c:out value='${row.CODEMP}'/>" data-razao-social="<c:out value='${row.RAZAOSOCIAL}'/>" data-nupcfis="<c:out value='${row.NUPCFIS}'/>" data-codparc="<c:out value='${row.CODPARC}'/>" data-nomeparc="<c:out value='${row.NOMEPARC}'/>" data-codcencus="<c:out value='${row.CODCENCUS}'/>" data-descr-cr="<c:out value='${row.DESCRCR}'/>" data-qtd-itens="<c:out value='${row.QTD_ITENS}'/>" data-qtd-total="<c:out value='${row.QTD_TOTAL}'/>" data-qtd-pendente="<c:out value='${row.QTD_PENDENTE}'/>" data-qtd-saldo="<c:out value='${row.QTD_SALDO}'/>" data-qtd-pcfi="<c:out value='${row.QTD_PCFI}'/>" data-qualpelconf="<c:out value='${row.QUALPELCONF}'/>" data-codusu-logado="<c:out value='${row.CODUSULOGADO}'/>" data-pode-prioridade="<c:out value='${row.PODEPRIORIDADE}'/>" data-pode-qtde="<c:out value='${row.PODEQTDE}'/>" data-pode-qual="<c:out value='${row.PODEQUAL}'/>" data-pode-fisc="<c:out value='${row.PODEFISC}'/>" data-status-oc="<c:out value='${row.STATUSOC}'/>" data-entrada="<c:out value='${row.ENTRADA}'/>" data-status-cor="<c:out value='${row.STATUSCOR}'/>"></span>
        </c:forEach>
    </div>
    <div id="data-pcfis">
        <c:forEach items="${pcfiRegistrosApp.rows}" var="row">
            <span class="data-pcfi" data-nupcfi="<c:out value='${row.NUPCFI}'/>" data-nunotaoc="<c:out value='${row.NUNOTAOC}'/>" data-numnotanf="<c:out value='${row.NUMNOTANF}'/>" data-numserie="<c:out value='${row.NUMSERIE}'/>" data-statuspcfi="<c:out value='${row.STATUSPCFI}'/>" data-prioridade="<c:out value='${row.PRIORIDADE}'/>" data-entregaparcial="<c:out value='${row.ENTREGAPARCIAL}'/>" data-observacao="<c:out value='${row.OBSERVACAO}'/>" data-codusuqtde="<c:out value='${row.CODUSUQTDE}'/>" data-dhconcqtde="<c:out value='${row.DHCONCQTDE}'/>"></span>
        </c:forEach>
    </div>
    <div id="data-itens">
        <c:forEach items="${pcfiItensApp.rows}" var="row">
            <span class="data-item" data-nunota="<c:out value='${row.NUNOTA}'/>" data-sequencia="<c:out value='${row.SEQUENCIA}'/>" data-codprod="<c:out value='${row.CODPROD}'/>" data-descrprod="<c:out value='${row.DESCRPROD}'/>" data-codvol="<c:out value='${row.CODVOL}'/>" data-qtdneg="<c:out value='${row.QTDNEG}'/>" data-qtdpendente="<c:out value='${row.QTDPENDENTE}'/>" data-qtdentregue="<c:out value='${row.QTDENTREGUE}'/>" data-observacao="<c:out value='${row.OBSERVACAO}'/>" data-controle="<c:out value='${row.CONTROLE}'/>" data-tipcontest="<c:out value='${row.TIPCONTEST}'/>" data-titcontest="<c:out value='${row.TITCONTEST}'/>"></span>
        </c:forEach>
    </div>
    <div id="data-opcoes-status">
        <c:forEach items="${pcfiOpcoesStatusApp.rows}" var="row">
            <span class="data-opcao-status" data-valor="<c:out value='${row.VALOR}'/>" data-opcao="<c:out value='${row.OPCAO}'/>"></span>
        </c:forEach>
    </div>
    <div id="data-itens-pcfi">
        <c:forEach items="${pcfiItensRegistradosApp.rows}" var="row">
            <span class="data-item-pcfi" data-nupcfi="<c:out value='${row.NUPCFI}'/>" data-seqpcfiitem="<c:out value='${row.SEQPCFIITEM}'/>" data-nunota="<c:out value='${row.NUNOTAOC}'/>" data-sequencia="<c:out value='${row.SEQITEMOC}'/>" data-codprod="<c:out value='${row.CODPROD}'/>" data-controle="<c:out value='${row.CONTROLE}'/>" data-qtdrecebida="<c:out value='${row.QTDRECEBIDA}'/>" data-improprio="<c:out value='${row.IMPROPRIO}'/>" data-qtdimpropria="<c:out value='${row.QTDIMPROPRIA}'/>" data-divergencia="<c:out value='${row.DIVERGENCIA}'/>" data-statusitem="<c:out value='${row.STATUSITEM}'/>" data-embalagem="<c:out value='${row.EMBALAGEM}'/>" data-materiaprima="<c:out value='${row.MATERIAPRIMA}'/>" data-bem="<c:out value='${row.BEM}'/>" data-observacao="<c:out value='${row.OBSERVACAO}'/>"></span>
        </c:forEach>
    </div>
    <div id="data-travas">
        <c:forEach items="${pcfiTravasApp.rows}" var="row">
            <span class="data-trava" data-nuloc="<c:out value='${row.NULOC}'/>" data-nunotaoc="<c:out value='${row.NUNOTAOC}'/>" data-etapa="<c:out value='${row.ETAPA}'/>" data-nupcfi="<c:out value='${row.NUPCFI}'/>" data-codusu="<c:out value='${row.CODUSU}'/>"></span>
        </c:forEach>
    </div>
</div>

<script>
window.PCFI_CONFIG = {
    codUsu: "<c:out value='${CODUSU_LOG}'/>"
};
</script>
<script src="${BASE_FOLDER}/javascript/pcfi-regras.js?v=20261202f"></script>
<script src="${BASE_FOLDER}/javascript/script.js?v=20261202f"></script>
</snk:load>
</body>
</html>
