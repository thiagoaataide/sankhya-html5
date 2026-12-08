(function () {
    "use strict";

    var rows = [];
    var filteredRows = [];
    var selectedRow = null;
    var activeCell = null;
    var gridPointer = null;
    var selectedDetail = null;
    var editBaseline = null;
    var pendingRowSelection = null;
    var detailRequestSequence = 0;
    var attachmentMetadataSequence = 0;
    var attachmentMetadataLastFocus = null;
    var attachmentMetadataRows = [];
    var attachmentMetadataSelectedNu = "";
    var attachmentMetadataBusy = false;
    var attachmentColumnDragState = { columnId: "" };
    var actionRequestSequence = 0;
    var sortState = { key: "numcontrato", direction: 1 };
    var pageState = { page: 1, pageSize: 15 };
    var manualColumnSort = false;
    var gridRefreshSequence = 0;
    var CLIENT_FILTER_KEY = "facilita-apuracao-faturas:client-filters:v1";
    var SERVER_QUERY_KEY = "facilita-apuracao-faturas:server-query:v1";
    var USER_PREFS_VERSION = 1;
    var USER_PREFS_KEY_PREFIX = "facilita-apuracao-faturas:user-prefs:v1:";
    var LEGACY_COLUMNS_KEY = "facilita-apuracao-faturas:columns:v2";
    var LEGACY_PAGE_SIZE_KEY = "facilita-apuracao-faturas:page-size:v1";
    var pendingClientPreferences = null;
    var savedGridLayouts = [];
    var defaultGridLayoutName = "";
    var gridLayoutBusy = true;
    var USER_PREFS_MAX_BYTES = 131072;
    var GRID_COLUMNS = [
        { id: "nuapuracao", label: "Sequência", kind: "text", visible: true },
        { id: "codconta", label: "Conta", kind: "text", visible: true },
        { id: "numcontrato", label: "Contrato", kind: "text", visible: true },
        { id: "nomeCliente", label: "Nome Cliente", kind: "text", visible: true },
        { id: "razaoCliente", label: "Razão Cliente", kind: "text", visible: true },
        { id: "nomeContaOperadora", label: "Nome da conta na operadora", kind: "text", visible: true },
        { id: "consultor", label: "Consultor de Autorização", kind: "text", visible: true },
        { id: "consultorRel", label: "Consultor de Relacionamento", kind: "text", visible: true },
        { id: "referencia", label: "Referência", kind: "date", visible: true },
        { id: "dtvenc", label: "Vencimento", kind: "date", visible: true },
        { id: "valor", label: "Valor", kind: "money", visible: true },
        { id: "confirmado", label: "Estado", kind: "estado", visible: true },
        { id: "possuiAnexo", label: "Anexo", kind: "flag", visible: true },
        { id: "identificador", label: "Identificador", kind: "text", visible: false },
        { id: "nomeOperadora", label: "Operadora", kind: "text", visible: false },
        { id: "nomeTitular", label: "Titular", kind: "text", visible: false },
        { id: "cgcTitular", label: "CNPJ titular", kind: "cpfCnpj", visible: false },
        { id: "apelidoVend", label: "Consultor", kind: "text", visible: false },
        { id: "nunota", label: "Faturamento", kind: "text", visible: false },
        { id: "sequenciacon", label: "Sequência contratual", kind: "text", visible: false },
        { id: "referenciaadiada", label: "Referência adiada", kind: "date", visible: false },
        { id: "valorref", label: "Valor de referência", kind: "money", visible: false },
        { id: "vlrest", label: "Valor estimado", kind: "money", visible: false },
        { id: "auditoriafinalizada", label: "Auditoria finalizada", kind: "flag", visible: false },
        { id: "emailenviado", label: "E-mail enviado", kind: "flag", visible: false },
        { id: "faturamentoliberado", label: "Faturamento liberado", kind: "flag", visible: false },
        { id: "operadora", label: "Cód. operadora", kind: "text", visible: false },
        { id: "cliente", label: "Cód. cliente", kind: "text", visible: false },
        { id: "codvend", label: "Cód. consultor", kind: "text", visible: false },
        { id: "idinstprn", label: "Fluxo", kind: "text", visible: false },
        { id: "nufila", label: "Fila de e-mail", kind: "text", visible: false },
        { id: "plano", label: "Plano", kind: "text", visible: false },
        { id: "tamanhoAnexo", label: "Tamanho do anexo", kind: "money", visible: false },
        { id: "sequenciaFaturamento", label: "Sequência faturamento", kind: "text", visible: false },
        { id: "cfgDataini", label: "Início da configuração", kind: "date", visible: false },
        { id: "cfgDatafin", label: "Fim da configuração", kind: "date", visible: false },
        { id: "cfgVlrref", label: "Valor ref. configuração", kind: "money", visible: false },
        { id: "cfgVlrfixo", label: "Valor fixo", kind: "money", visible: false },
        { id: "acessoLogin", label: "Login", kind: "text", visible: false },
        { id: "acessoCpf", label: "CPF acesso", kind: "cpf", visible: false },
        { id: "acessoEmail", label: "E-mail acesso", kind: "text", visible: false },
        { id: "acessoCnpj", label: "CNPJ acesso", kind: "cnpj", visible: false },
        { id: "acessoLinha", label: "Linha gestora", kind: "text", visible: false }
    ];
    var visibleColumns = {};
    GRID_COLUMNS.forEach(function (column) {
        visibleColumns[column.id] = column.visible;
    });
    var pinnedColumns = [];
    var columnOrder = GRID_COLUMNS.map(function (column) {
        return column.id;
    });
    var columnWidths = {};
    var COLUMN_WIDTH_MIN = 72;
    var COLUMN_WIDTH_MAX = 720;
    var ATTACHMENT_COLUMNS = [
        { id: "tipo", label: "Tipo" },
        { id: "descricao", label: "Descrição" },
        { id: "arquivo", label: "Arquivo" },
        { id: "inclusao", label: "Inclusão" },
        { id: "criadoEm", label: "Criado em" },
        { id: "alteradoEm", label: "Alterado em" },
        { id: "alteracao", label: "Alteração" },
        { id: "visivel", label: "Visível" },
        { id: "acesso", label: "Acesso" },
        { id: "baixar", label: "Baixar" }
    ];
    var attachmentColumnOrder = ATTACHMENT_COLUMNS.map(function (column) {
        return column.id;
    });
    var columnDragState = { columnId: "" };
    var columnResizeState = null;
    var columnFilters = {};
    var columnValueFilters = {};
    var valueFilterDraft = null;
    var VALUE_FILTER_RENDER_LIMIT = 250;
    var facadeConfig = window.FACILITA_APURACAO_FACADE || {};
    var facadeModuleName = facadeConfig.moduleName || "0bace5b4-6687-4507-9093-a80a82a03bcb";
    var facadeServiceName = facadeConfig.serviceName || "ApuracaoDashboardSP";
    var facadeServicePath = facadeConfig.servicePath || "/mge/service.sbr";
    var numberFormat = new Intl.NumberFormat("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    function sanitizeNuapuracao(value) {
        var text = String(value == null ? "" : value).trim();
        if (text.endsWith(".0")) {
            text = text.slice(0, -2);
        }
        if (!/^[0-9]+$/.test(text) || text === "0") {
            return "";
        }
        return text;
    }

    function decodeBase64Utf8(value) {
        var normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
        var remainder = normalized.length % 4;
        if (remainder) {
            normalized += "====".slice(remainder);
        }
        var binary = atob(normalized);
        try {
            return decodeURIComponent(Array.prototype.map.call(binary, function (char) {
                return "%" + ("00" + char.charCodeAt(0).toString(16)).slice(-2);
            }).join(""));
        } catch (error) {
            return binary;
        }
    }

    function nuapuracaoFromLocation(targetWindow) {
        var hash = "";
        var search = "";
        try {
            hash = targetWindow.location.hash || "";
            search = targetWindow.location.search || "";
        } catch (error) {
            return "";
        }
        var fromSearch = parseServerFilterParams(search).NUAPURACAO;
        if (fromSearch) {
            return fromSearch;
        }
        var match = hash.match(/#app\/[^/]+\/([A-Za-z0-9+/=_-]+)/);
        if (!match) {
            return "";
        }
        try {
            var payload = JSON.parse(decodeBase64Utf8(match[1]));
            if (payload && payload.NUAPURACAO != null) {
                return payload.NUAPURACAO;
            }
        } catch (error) {
            return "";
        }
        return "";
    }

    function readNuapuracaoFromDashboardHash() {
        var windows = [];
        var current = window;
        var depth = 0;
        while (current && depth < 4 && windows.indexOf(current) === -1) {
            windows.push(current);
            try {
                if (!current.parent || current.parent === current) {
                    break;
                }
                current = current.parent;
            } catch (error) {
                break;
            }
            depth += 1;
        }
        var index;
        for (index = 0; index < windows.length; index += 1) {
            var found = nuapuracaoFromLocation(windows[index]);
            if (found) {
                return found;
            }
        }
        return "";
    }

    function resolveLaunchNuapuracao() {
        return sanitizeNuapuracao(window.FACILITA_APURACAO_NUAPURACAO)
            || sanitizeNuapuracao(readNuapuracaoFromDashboardHash());
    }

    var launchNuapuracao = resolveLaunchNuapuracao();

    document.addEventListener("DOMContentLoaded", init);

    function init() {
        try {
            captureServerFilterQuery();
            migrateLegacyUserPreferences();
            seedServerFilterSessionFromPrefsIfEmpty();
            loadUserPreferences();
            syncServerFilterControlsFromQuery(getServerFilterQuery());
            rows = readRows();
            filteredRows = rows.slice();
            buildGridChrome();
            applyColumnPreferencesToDom();
            bindEvents();
            restoreClientFilterState();
            syncSortWithSearchField();
            applySorting();
            applyFilters(true);
            selectLaunchedApuracao();
            if (launchNuapuracao || hasActiveServerFilterSession() || hasPersistedServerFilterPrefs()) {
                refreshGridFromServer(launchNuapuracao, { skipPreferenceSave: true });
            } else {
                setLoading(false);
            }
            loadServerPreferencesAsync();
        } catch (error) {
            showError("A consulta não pôde ser preparada.");
            console.error("[facilita-apuracao] inicialização", error);
        }
    }

    function readRows() {
        var container = document.getElementById("data-container");
        if (!container) {
            throw new Error("data-container ausente");
        }

        return Array.prototype.slice.call(container.querySelectorAll(".data-row")).map(function (element) {
            var data = element.dataset;
            return {
                nuapuracao: data.nuapuracao || "",
                codconta: data.codconta || "",
                numcontrato: data.numcontrato || "",
                nunota: data.nunota || "",
                sequenciacon: data.sequenciacon || "",
                referencia: data.referencia || "",
                referenciaadiada: data.referenciaadiada || "",
                dtvenc: data.dtvenc || "",
                valor: parseNumber(data.valor),
                valorref: parseNumber(data.valorref),
                confirmado: flag(data.confirmado),
                auditoriafinalizada: flag(data.auditoriafinalizada),
                emailenviado: flag(data.emailenviado),
                faturamentoliberado: flag(data.faturamentoliberado),
                operadora: data.operadora || "",
                cliente: data.cliente || "",
                titularidade: data.titularidade || "",
                codvend: data.codvend || "",
                codvendRel: data.codvendRel || "",
                idinstprn: data.idinstprn || "",
                nufila: data.nufila || "",
                plano: data.plano || "",
                tamanhoAnexo: parseNumber(data.tamanhoAnexo),
                sequenciaFaturamento: data.sequenciaFaturamento || "",
                identificador: data.identificador || "",
                nomeOperadora: data.nomeOperadora || "",
                nomeTitular: data.nomeTitular || "",
                nomeCliente: data.nomeCliente || "",
                razaoCliente: data.razaoCliente || "",
                nomeContaOperadora: data.nomeContaOperadora || "",
                cgcTitular: data.cgcTitular || "",
                apelidoVend: data.apelidoVend || "",
                consultor: data.consultor || "",
                consultorRel: data.consultorRel || "",
                vlrest: parseNumber(data.vlrest),
                cfgDataini: data.cfgDataini || "",
                cfgDatafin: data.cfgDatafin || "",
                cfgVlrref: parseNumber(data.cfgVlrref),
                cfgVlrfixo: parseNumber(data.cfgVlrfixo),
                acessoLogin: data.acessoLogin || "",
                acessoCpf: data.acessoCpf || "",
                acessoEmail: data.acessoEmail || "",
                acessoCnpj: data.acessoCnpj || "",
                acessoLinha: data.acessoLinha || "",
                adDhalter: data.adDhalter || "",
                possuiAnexo: flag(data.possuiAnexo)
            };
        });
    }

    function bindEvents() {
        var search = document.getElementById("filter-text");
        var field = document.getElementById("filter-field");
        var refresh = document.getElementById("btn-refresh");
        var exportButton = document.getElementById("btn-export");
        var editForm = document.getElementById("detail-edit");
        var uploadButton = document.getElementById("btn-upload-attachment");

        if (search) {
            search.addEventListener("input", function () {
                saveClientFilterState();
                applyFilters();
            });
        }
        bindGridLayoutControls();
        if (field) {
            field.addEventListener("change", function () {
                manualColumnSort = false;
                saveClientFilterState();
                applyFilters();
            });
        }
        var pageSize = document.getElementById("page-size");
        var pagePrev = document.getElementById("page-prev");
        var pageNext = document.getElementById("page-next");
        if (pageSize) {
            pageSize.addEventListener("change", function () {
                pageState.pageSize = parsePageSize(pageSize.value);
                pageState.page = 1;
                savePagePreferences();
                render();
            });
        }
        if (pagePrev) {
            pagePrev.addEventListener("click", function () {
                if (pageState.page > 1) {
                    pageState.page -= 1;
                    render();
                }
            });
        }
        if (pageNext) {
            pageNext.addEventListener("click", function () {
                if (pageState.page < getTotalPages()) {
                    pageState.page += 1;
                    render();
                }
            });
        }
        if (refresh) {
            refresh.addEventListener("click", function () {
                refreshGridFromServer(selectedRow ? selectedRow.nuapuracao : "");
            });
        }
        var applyServerFilters = document.getElementById("btn-apply-server-filters");
        if (applyServerFilters) {
            applyServerFilters.addEventListener("click", function () {
                reloadWithServerFilters(readServerFilterControls());
            });
        }
        var serverReference = document.getElementById("server-filter-reference");
        if (serverReference) {
            serverReference.addEventListener("keydown", function (event) {
                if (event.key === "Enter") {
                    event.preventDefault();
                    reloadWithServerFilters(readServerFilterControls());
                }
            });
        }
        if (exportButton) {
            exportButton.addEventListener("click", exportCsv);
        }
        if (editForm) {
            editForm.addEventListener("submit", function (event) {
                event.preventDefault();
                updateSelectedApuracao();
            });
            ["edit-dtvenc", "edit-valor"].forEach(function (id) {
                var input = document.getElementById(id);
                if (!input) {
                    return;
                }
                input.addEventListener("input", syncEditDraftHint);
                input.addEventListener("change", syncEditDraftHint);
                if (id === "edit-valor") {
                    input.addEventListener("paste", pasteValor);
                }
            });
        }
        bindDiscardDraftDialog();
        bindGridCellCopy();
        window.addEventListener("beforeunload", function (event) {
            if (!editDraftDirty()) {
                return;
            }
            event.preventDefault();
            event.returnValue = "";
        });
        if (uploadButton) {
            uploadButton.addEventListener("click", uploadSelectedAttachment);
        }
        document.addEventListener("facilita-apuracao:selected", function (event) {
            loadDetail(event.detail);
        });
        document.addEventListener("facilita-apuracao:cleared", clearDetailSelection);
        document.addEventListener("click", closeColumnMenus);
        bindAttachmentMetadataDialog();
        bindColumnValueFilter();
    }

    function bindAttachmentMetadataDialog() {
        var dialog = document.getElementById("attachment-metadata-dialog");
        var close = document.getElementById("attachment-metadata-close");
        var remove = document.getElementById("attachment-metadata-remove");
        var panel = dialog ? dialog.querySelector(".attachment-metadata__panel") : null;
        if (close) {
            close.addEventListener("click", closeAttachmentMetadataDialog);
        }
        if (remove) {
            remove.addEventListener("click", removeSelectedAttachment);
        }
        if (dialog && panel) {
            dialog.addEventListener("click", function (event) {
                if (event.target === dialog) {
                    closeAttachmentMetadataDialog();
                }
            });
            panel.addEventListener("click", function (event) {
                event.stopPropagation();
            });
        }
        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape") {
                return;
            }
            if (dialog && !dialog.hidden) {
                event.preventDefault();
                closeAttachmentMetadataDialog();
            }
        });
    }

    function closeColumnMenus() {
        Array.prototype.forEach.call(document.querySelectorAll(".col-menu"), function (menu) {
            menu.hidden = true;
        });
        Array.prototype.forEach.call(document.querySelectorAll("th.is-menu-open"), function (cell) {
            cell.classList.remove("is-menu-open");
        });
    }

    function buildGridChrome() {
        var head = document.getElementById("grid-apuracoes-head");
        var menu = document.getElementById("column-picker-menu");
        if (!head || !menu) {
            return;
        }
        head.textContent = "";
        menu.textContent = "";
        menu.appendChild(buildColumnPickerSearch());
        menu.appendChild(buildSelectAllLabel());
        var columnPickerList = document.createElement("div");
        columnPickerList.className = "column-picker__list";
        columnPickerList.id = "column-picker-list";
        var columnPickerEmpty = document.createElement("p");
        columnPickerEmpty.className = "column-picker__empty";
        columnPickerEmpty.id = "column-picker-empty";
        columnPickerEmpty.hidden = true;
        columnPickerEmpty.textContent = "Nenhuma coluna corresponde à busca.";
        orderedColumns().forEach(function (column) {
            var th = document.createElement("th");
            var dragHandle = document.createElement("button");
            var sortButton = document.createElement("button");
            var marker = document.createElement("span");
            var pinButton = document.createElement("button");
            var label = document.createElement("label");
            var pickerRow = document.createElement("div");
            pickerRow.className = "column-picker__item";
            pickerRow.setAttribute("data-column-label", column.label);
            var checkbox = document.createElement("input");
            th.scope = "col";
            th.setAttribute("data-column", column.id);
            if (column.kind === "money") {
                th.className = "num";
            }
            dragHandle.type = "button";
            dragHandle.className = "col-drag-handle";
            dragHandle.draggable = true;
            dragHandle.setAttribute("aria-label", "Reordenar coluna " + column.label);
            dragHandle.title = "Arraste para reordenar";
            dragHandle.textContent = "\u2261";
            dragHandle.addEventListener("dragstart", function (event) {
                columnDragState.columnId = column.id;
                event.dataTransfer.setData("text/plain", column.id);
                event.dataTransfer.effectAllowed = "move";
                th.classList.add("is-column-dragging");
            });
            dragHandle.addEventListener("dragend", function () {
                columnDragState.columnId = "";
                th.classList.remove("is-column-dragging");
                clearColumnDropTargets();
            });
            th.addEventListener("dragover", function (event) {
                if (!columnDragState.columnId || columnDragState.columnId === column.id) {
                    return;
                }
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                th.classList.add("is-column-drop-target");
            });
            th.addEventListener("dragleave", function (event) {
                if (event.currentTarget.contains(event.relatedTarget)) {
                    return;
                }
                th.classList.remove("is-column-drop-target");
            });
            th.addEventListener("drop", function (event) {
                event.preventDefault();
                th.classList.remove("is-column-drop-target");
                var dragId = event.dataTransfer.getData("text/plain") || columnDragState.columnId;
                if (!dragId || dragId === column.id) {
                    return;
                }
                moveColumnInOrder(dragId, column.id);
            });
            sortButton.type = "button";
            sortButton.className = "sort-trigger";
            sortButton.setAttribute("data-sort", column.id);
            sortButton.appendChild(document.createTextNode(column.label + " "));
            marker.setAttribute("aria-hidden", "true");
            sortButton.appendChild(marker);
            sortButton.addEventListener("click", function () {
                sortBy(column.id);
            });
            pinButton.type = "button";
            pinButton.className = "col-menu-trigger";
            pinButton.setAttribute("data-pin", column.id);
            pinButton.setAttribute("aria-haspopup", "menu");
            pinButton.setAttribute("aria-label", "Opções de " + column.label);
            pinButton.textContent = "\u22EE";
            var columnMenu = document.createElement("div");
            var pinItem = document.createElement("button");
            columnMenu.className = "col-menu";
            columnMenu.hidden = true;
            columnMenu.setAttribute("role", "menu");
            pinItem.type = "button";
            pinItem.className = "col-menu__item";
            pinItem.setAttribute("role", "menuitem");
            pinItem.setAttribute("data-pin-action", column.id);
            pinItem.textContent = "Fixar coluna";
            var filterItem = document.createElement("button");
            filterItem.type = "button";
            filterItem.className = "col-menu__item";
            filterItem.setAttribute("role", "menuitem");
            filterItem.setAttribute("data-value-filter", column.id);
            filterItem.textContent = "Filtrar";
            filterItem.addEventListener("click", function (event) {
                event.stopPropagation();
                closeColumnMenus();
                openColumnValueFilter(column.id, pinButton);
            });
            pinButton.addEventListener("click", function (event) {
                event.stopPropagation();
                var willOpen = columnMenu.hidden;
                closeColumnMenus();
                if (!willOpen) {
                    return;
                }
                var box = pinButton.getBoundingClientRect();
                th.classList.add("is-menu-open");
                columnMenu.hidden = false;
                columnMenu.style.position = "fixed";
                columnMenu.style.top = (box.bottom + 4) + "px";
                columnMenu.style.left = Math.max(8, box.right - 168) + "px";
            });
            pinItem.addEventListener("click", function (event) {
                event.stopPropagation();
                var index = pinnedColumns.indexOf(column.id);
                if (index >= 0) {
                    pinnedColumns.splice(index, 1);
                } else {
                    pinnedColumns.push(column.id);
                }
                columnMenu.hidden = true;
                saveColumnPreferences();
                syncColumnPickerOrder();
                placePinnedColumn();
                render();
            });
            columnMenu.appendChild(filterItem);
            columnMenu.appendChild(pinItem);
            th.appendChild(dragHandle);
            th.appendChild(sortButton);
            th.appendChild(pinButton);
            th.appendChild(columnMenu);
            th.appendChild(buildColumnResizeHandle(th, column));
            head.appendChild(th);

            checkbox.type = "checkbox";
            checkbox.setAttribute("data-column", column.id);
            checkbox.checked = visibleColumns[column.id];
            checkbox.addEventListener("change", function () {
                var checkedColumns = document.querySelectorAll(".column-picker input[data-column]:checked");
                if (!checkbox.checked && checkedColumns.length === 0) {
                    checkbox.checked = true;
                    return;
                }
                visibleColumns[column.id] = checkbox.checked;
                if (!checkbox.checked) {
                    var pinnedIndex = pinnedColumns.indexOf(column.id);
                    if (pinnedIndex >= 0) {
                        pinnedColumns.splice(pinnedIndex, 1);
                    }
                }
                syncSelectAll();
                saveColumnPreferences();
                syncColumnPickerOrder();
                placePinnedColumn();
                render();
            });
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(" " + column.label));
            pickerRow.appendChild(label);
            pickerRow.appendChild(buildColumnOrderButton(column, -1));
            pickerRow.appendChild(buildColumnOrderButton(column, 1));
            columnPickerList.appendChild(pickerRow);
        });
        columnPickerList.appendChild(columnPickerEmpty);
        menu.appendChild(columnPickerList);
        syncColumnPickerOrder();
        filterColumnPickerList();
        buildColumnFilterRow();
        syncSelectAll();
    }

    function buildColumnFilterRow() {
        var filterHead = document.getElementById("grid-apuracoes-filter-head");
        if (!filterHead) {
            return;
        }
        filterHead.textContent = "";
        orderedColumns().forEach(function (column) {
            var th = document.createElement("th");
            var control = document.createElement("div");
            var input = document.createElement("input");
            var valueButton = document.createElement("button");
            th.scope = "col";
            th.className = "col-filter-cell" + (column.kind === "money" ? " num" : "");
            th.setAttribute("data-column", column.id);
            control.className = "col-filter";
            input.type = "search";
            input.className = "col-filter-input";
            input.setAttribute("data-column-filter", column.id);
            input.setAttribute("aria-label", "Pesquisar na coluna " + column.label);
            input.placeholder = "Filtrar";
            input.autocomplete = "off";
            input.spellcheck = false;
            input.value = columnFilters[column.id] || "";
            input.addEventListener("input", function () {
                syncColumnFiltersFromDom();
                saveClientFilterState();
                applyFilters();
            });
            input.addEventListener("mousedown", function (event) {
                event.stopPropagation();
            });
            valueButton.type = "button";
            valueButton.className = "col-value-filter";
            valueButton.setAttribute("data-value-filter", column.id);
            valueButton.setAttribute("aria-haspopup", "dialog");
            valueButton.setAttribute("aria-pressed", "false");
            valueButton.setAttribute("aria-label", "Filtrar valores de " + column.label);
            valueButton.title = "Filtrar valores";
            valueButton.appendChild(buildValueFilterIcon());
            valueButton.addEventListener("mousedown", function (event) {
                event.stopPropagation();
            });
            valueButton.addEventListener("click", function (event) {
                event.stopPropagation();
                closeColumnMenus();
                openColumnValueFilter(column.id, valueButton);
            });
            control.appendChild(input);
            control.appendChild(valueButton);
            th.appendChild(control);
            filterHead.appendChild(th);
        });
        applyColumnVisibility();
        applyPinnedColumn();
    }

    function syncColumnFiltersFromDom() {
        columnFilters = {};
        Array.prototype.forEach.call(
            document.querySelectorAll("#grid-apuracoes-filter-head input[data-column-filter]"),
            function (input) {
                var id = input.getAttribute("data-column-filter");
                var value = String(input.value || "").trim();
                if (value) {
                    columnFilters[id] = value;
                }
            }
        );
    }

    function restoreColumnFilterInputs() {
        Array.prototype.forEach.call(
            document.querySelectorAll("#grid-apuracoes-filter-head input[data-column-filter]"),
            function (input) {
                var id = input.getAttribute("data-column-filter");
                input.value = columnFilters[id] || "";
            }
        );
    }

    function buildValueFilterIcon() {
        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        svg.setAttribute("viewBox", "0 0 16 16");
        svg.setAttribute("width", "14");
        svg.setAttribute("height", "14");
        svg.setAttribute("aria-hidden", "true");
        path.setAttribute("fill", "currentColor");
        path.setAttribute("d", "M1.5 2.5h13l-5 6.1V13l-3 1.2V8.6z");
        svg.appendChild(path);
        return svg;
    }

    function foldFilterText(value) {
        return String(value == null ? "" : value)
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function compareValueFilterLabels(left, right) {
        if (left === "—" && right !== "—") {
            return -1;
        }
        if (right === "—" && left !== "—") {
            return 1;
        }
        return left.localeCompare(right, "pt-BR", { numeric: true, sensitivity: "base" });
    }

    function columnHasValueFilter(columnId) {
        return Object.prototype.hasOwnProperty.call(columnValueFilters, columnId);
    }

    function columnValueFilterAccepts(filter, label) {
        if (!filter || !Array.isArray(filter.values)) {
            return true;
        }
        var listed = filter.values.indexOf(label) !== -1;
        return filter.mode === "exclude" ? !listed : listed;
    }

    function cloneColumnValueFilters(source) {
        var clone = {};
        Object.keys(source || {}).forEach(function (id) {
            var filter = source[id];
            if (!filter || (filter.mode !== "include" && filter.mode !== "exclude") || !Array.isArray(filter.values)) {
                return;
            }
            clone[id] = { mode: filter.mode, values: filter.values.slice() };
        });
        return clone;
    }

    function normalizeColumnValueFilters(source) {
        var next = {};
        Object.keys(source || {}).forEach(function (id) {
            var filter = source[id];
            if (!columnById(id) || !filter || (filter.mode !== "include" && filter.mode !== "exclude") || !Array.isArray(filter.values)) {
                return;
            }
            var seen = {};
            var values = [];
            filter.values.forEach(function (value) {
                var label = String(value);
                if (seen[label]) {
                    return;
                }
                seen[label] = true;
                values.push(label);
            });
            if (filter.mode === "exclude" && !values.length) {
                return;
            }
            next[id] = { mode: filter.mode, values: values };
        });
        return next;
    }

    function syncColumnValueFilterIndicators() {
        Array.prototype.forEach.call(document.querySelectorAll(".col-menu-trigger"), function (button) {
            var id = button.getAttribute("data-pin");
            var active = columnHasValueFilter(id);
            button.classList.toggle("is-value-filtered", active);
            var item = button.parentNode.querySelector("[data-value-filter]");
            if (item) {
                item.classList.toggle("is-value-filtered", active);
            }
        });
        Array.prototype.forEach.call(document.querySelectorAll(".col-value-filter"), function (button) {
            var active = columnHasValueFilter(button.getAttribute("data-value-filter"));
            button.setAttribute("aria-pressed", String(active));
        });
        Array.prototype.forEach.call(document.querySelectorAll("#grid-apuracoes-filter-head .col-filter-cell"), function (cell) {
            cell.classList.toggle("is-value-filtered", columnHasValueFilter(cell.getAttribute("data-column")));
        });
    }

    function ensureColumnValueFilterDialog() {
        var dialog = document.getElementById("column-value-filter");
        if (dialog) {
            return dialog;
        }
        dialog = document.createElement("div");
        dialog.id = "column-value-filter";
        dialog.className = "value-filter";
        dialog.hidden = true;
        dialog.innerHTML = ""
            + '<div class="value-filter__panel" role="dialog" aria-modal="true" aria-labelledby="column-value-filter-title">'
            + '<div class="value-filter__header">'
            + '<h2 id="column-value-filter-title"></h2>'
            + '<button type="button" class="value-filter__close" id="column-value-filter-close" aria-label="Fechar filtro">×</button>'
            + "</div>"
            + '<div class="value-filter__tabs" role="tablist" aria-label="Valores do filtro">'
            + '<button type="button" class="value-filter__tab" id="column-value-filter-tab-all" role="tab" aria-selected="true" aria-controls="column-value-filter-panel" tabindex="0">Todos</button>'
            + '<button type="button" class="value-filter__tab" id="column-value-filter-tab-selected" role="tab" aria-selected="false" aria-controls="column-value-filter-panel" tabindex="-1">Filtrados [<span id="column-value-filter-selected-count">0</span>]</button>'
            + "</div>"
            + '<div class="value-filter__search">'
            + '<label class="value-filter__all"><input type="checkbox" id="column-value-filter-all"><span class="visually-hidden">Selecionar os valores visíveis</span></label>'
            + '<input type="search" class="value-filter__query" id="column-value-filter-query" aria-label="Buscar valor" placeholder="Buscar valor…" autocomplete="off" spellcheck="false">'
            + "</div>"
            + '<div class="value-filter__panel-body" id="column-value-filter-panel" role="tabpanel" aria-labelledby="column-value-filter-tab-all" tabindex="-1">'
            + '<div id="column-value-filter-list" class="value-filter__list"></div>'
            + '<p id="column-value-filter-empty" class="value-filter__empty" hidden>Nenhum valor corresponde à busca.</p>'
            + "</div>"
            + '<p id="column-value-filter-status" class="value-filter__status" aria-live="polite"></p>'
            + '<div class="value-filter__actions">'
            + '<button type="button" class="btn btn--accent btn--compact" id="column-value-filter-apply">Aplicar</button>'
            + '<button type="button" class="btn btn--quiet btn--compact" id="column-value-filter-cancel">Cancelar</button>'
            + '<button type="button" class="btn btn--quiet btn--compact" id="column-value-filter-clear">Limpar</button>'
            + "</div>"
            + "</div>";
        document.body.appendChild(dialog);
        return dialog;
    }

    function valueFilterFocusable() {
        var root = document.getElementById("column-value-filter");
        if (!root || root.hidden) {
            return [];
        }
        return Array.prototype.filter.call(root.querySelectorAll("button, input, [tabindex]"), function (element) {
            if (element.disabled || element.hidden) {
                return false;
            }
            if (element.closest("[hidden]")) {
                return false;
            }
            return element.getAttribute("tabindex") !== "-1";
        });
    }

    function rowsMatchingFiltersExceptColumn(columnId) {
        var search = document.getElementById("filter-text");
        var field = document.getElementById("filter-field");
        var query = search ? search.value.trim().toLowerCase() : "";
        var selectedField = field ? field.value : "T";
        return rows.filter(function (row) {
            if (launchNuapuracao && row.nuapuracao !== launchNuapuracao) {
                return false;
            }
            if (!launchNuapuracao && query && !searchableValues(row, selectedField).some(function (value) {
                return matchesSearchToken(value, query);
            })) {
                return false;
            }
            return rowMatchesColumnFilters(row, columnId) && rowMatchesColumnValueFilters(row, columnId);
        });
    }

    function collectValueFilterEntries(column, sourceRows) {
        var counts = {};
        var labels = [];
        sourceRows.forEach(function (row) {
            var label = formatColumnValue(column, row);
            if (!Object.prototype.hasOwnProperty.call(counts, label)) {
                counts[label] = 0;
                labels.push(label);
            }
            counts[label] += 1;
        });
        var filter = columnValueFilters[column.id];
        if (filter && Array.isArray(filter.values)) {
            filter.values.forEach(function (label) {
                if (!Object.prototype.hasOwnProperty.call(counts, label)) {
                    counts[label] = 0;
                    labels.push(label);
                }
            });
        }
        labels.sort(compareValueFilterLabels);
        return labels.map(function (label) {
            var listed = filter && filter.values.indexOf(label) !== -1;
            var checked = !filter || (filter.mode === "exclude" ? !listed : listed);
            return { label: label, count: counts[label], checked: checked };
        });
    }

    function checkedValueFilterEntries() {
        if (!valueFilterDraft) {
            return [];
        }
        return valueFilterDraft.entries.filter(function (entry) {
            return entry.checked;
        });
    }

    function visibleValueFilterEntries() {
        var draft = valueFilterDraft;
        var query = foldFilterText(draft.query).trim();
        return draft.entries.filter(function (entry) {
            if (draft.tab === "selected" && !entry.checked) {
                return false;
            }
            if (!query) {
                return true;
            }
            return foldFilterText(entry.label).indexOf(query) !== -1;
        });
    }

    function selectedValueFilterRowCount() {
        var total = 0;
        if (!valueFilterDraft) {
            return 0;
        }
        valueFilterDraft.entries.forEach(function (entry) {
            if (entry.checked) {
                total += entry.count;
            }
        });
        return total;
    }

    function setValueFilterTab(tab) {
        if (!valueFilterDraft) {
            return;
        }
        valueFilterDraft.tab = tab === "selected" ? "selected" : "all";
        var allTab = document.getElementById("column-value-filter-tab-all");
        var selectedTab = document.getElementById("column-value-filter-tab-selected");
        var panel = document.getElementById("column-value-filter-panel");
        var selected = valueFilterDraft.tab === "selected";
        allTab.setAttribute("aria-selected", String(!selected));
        selectedTab.setAttribute("aria-selected", String(selected));
        allTab.tabIndex = selected ? -1 : 0;
        selectedTab.tabIndex = selected ? 0 : -1;
        panel.setAttribute("aria-labelledby", selected ? selectedTab.id : allTab.id);
        renderColumnValueFilterList();
    }

    function updateColumnValueFilterChrome() {
        if (!valueFilterDraft) {
            return;
        }
        var visible = visibleValueFilterEntries();
        var checkedVisible = visible.filter(function (entry) {
            return entry.checked;
        }).length;
        var selectAll = document.getElementById("column-value-filter-all");
        var count = document.getElementById("column-value-filter-selected-count");
        var status = document.getElementById("column-value-filter-status");
        var marked = checkedValueFilterEntries().length;
        selectAll.checked = visible.length > 0 && checkedVisible === visible.length;
        selectAll.indeterminate = checkedVisible > 0 && checkedVisible < visible.length;
        selectAll.disabled = visible.length === 0;
        count.textContent = String(marked);
        var shown = Math.min(visible.length, VALUE_FILTER_RENDER_LIMIT);
        var records = selectedValueFilterRowCount();
        if (!valueFilterDraft.entries.length) {
            status.textContent = "Esta coluna não tem valores na lista atual.";
        } else if (visible.length > VALUE_FILTER_RENDER_LIMIT) {
            status.textContent = "Mostrando " + shown + " de " + visible.length + " valores. Continue a busca para reduzir a lista. "
                + records + " registros marcados.";
        } else if (valueFilterDraft.tab === "selected") {
            status.textContent = marked + " valores marcados · " + records + " registros.";
        } else if (valueFilterDraft.query) {
            status.textContent = visible.length + " valores na busca · " + records + " registros marcados.";
        } else {
            status.textContent = valueFilterDraft.entries.length + " valores distintos · " + records + " registros marcados.";
        }
    }

    function renderColumnValueFilterList() {
        var list = document.getElementById("column-value-filter-list");
        var empty = document.getElementById("column-value-filter-empty");
        var visible = visibleValueFilterEntries();
        var shown = visible.slice(0, VALUE_FILTER_RENDER_LIMIT);
        list.textContent = "";
        shown.forEach(function (entry) {
            var option = document.createElement("label");
            var input = document.createElement("input");
            var text = document.createElement("span");
            option.className = "value-filter__option";
            input.type = "checkbox";
            input.checked = entry.checked;
            input.addEventListener("change", function () {
                var options;
                var index;
                var nextInput;
                entry.checked = input.checked;
                if (valueFilterDraft && valueFilterDraft.tab === "selected" && !entry.checked) {
                    options = list.querySelectorAll("input");
                    index = Array.prototype.indexOf.call(options, input);
                    renderColumnValueFilterList();
                    options = list.querySelectorAll("input");
                    nextInput = options[Math.min(index, options.length - 1)];
                    if (nextInput) {
                        nextInput.focus();
                    } else {
                        document.getElementById("column-value-filter-query").focus();
                    }
                    return;
                }
                updateColumnValueFilterChrome();
            });
            text.textContent = entry.label;
            option.appendChild(input);
            option.appendChild(text);
            list.appendChild(option);
        });
        empty.hidden = shown.length > 0;
        list.hidden = shown.length === 0;
        updateColumnValueFilterChrome();
    }

    function closeColumnValueFilter(restoreFocus) {
        var dialog = document.getElementById("column-value-filter");
        var returnFocus = valueFilterDraft && valueFilterDraft.returnFocus;
        valueFilterDraft = null;
        if (dialog) {
            dialog.hidden = true;
        }
        if (restoreFocus && returnFocus && returnFocus.focus) {
            returnFocus.focus();
        }
    }

    function applyColumnValueFilter() {
        var draft = valueFilterDraft;
        var checked = [];
        var unchecked = [];
        if (!draft) {
            return;
        }
        draft.entries.forEach(function (entry) {
            (entry.checked ? checked : unchecked).push(entry.label);
        });
        if (!unchecked.length) {
            delete columnValueFilters[draft.columnId];
        } else if (!checked.length || checked.length <= unchecked.length) {
            columnValueFilters[draft.columnId] = { mode: "include", values: checked };
        } else {
            columnValueFilters[draft.columnId] = { mode: "exclude", values: unchecked };
        }
        closeColumnValueFilter(true);
        saveClientFilterState();
        applyFilters();
    }

    function clearColumnValueFilter() {
        if (!valueFilterDraft) {
            return;
        }
        delete columnValueFilters[valueFilterDraft.columnId];
        closeColumnValueFilter(true);
        saveClientFilterState();
        applyFilters();
    }

    function openColumnValueFilter(columnId, returnFocus) {
        var column = columnById(columnId);
        var dialog = ensureColumnValueFilterDialog();
        var sourceRows;
        var query;
        if (!column) {
            return;
        }
        sourceRows = rowsMatchingFiltersExceptColumn(columnId);
        valueFilterDraft = {
            columnId: columnId,
            column: column,
            returnFocus: returnFocus || null,
            rows: sourceRows,
            entries: collectValueFilterEntries(column, sourceRows),
            tab: "all",
            query: ""
        };
        document.getElementById("column-value-filter-title").textContent = "Filtro para a coluna “" + column.label + "”";
        query = document.getElementById("column-value-filter-query");
        query.value = "";
        setValueFilterTab("all");
        dialog.hidden = false;
        query.focus();
    }

    function bindColumnValueFilter() {
        var dialog = ensureColumnValueFilterDialog();
        var panel = dialog.querySelector(".value-filter__panel");
        var query = document.getElementById("column-value-filter-query");
        var selectAll = document.getElementById("column-value-filter-all");
        var allTab = document.getElementById("column-value-filter-tab-all");
        var selectedTab = document.getElementById("column-value-filter-tab-selected");
        dialog.addEventListener("click", function (event) {
            if (event.target === dialog) {
                closeColumnValueFilter(true);
            }
        });
        panel.addEventListener("click", function (event) {
            event.stopPropagation();
        });
        document.getElementById("column-value-filter-close").addEventListener("click", function () {
            closeColumnValueFilter(true);
        });
        document.getElementById("column-value-filter-cancel").addEventListener("click", function () {
            closeColumnValueFilter(true);
        });
        document.getElementById("column-value-filter-apply").addEventListener("click", applyColumnValueFilter);
        document.getElementById("column-value-filter-clear").addEventListener("click", clearColumnValueFilter);
        allTab.addEventListener("click", function () {
            setValueFilterTab("all");
        });
        selectedTab.addEventListener("click", function () {
            setValueFilterTab("selected");
        });
        [allTab, selectedTab].forEach(function (tab) {
            tab.addEventListener("keydown", function (event) {
                var next;
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                    return;
                }
                event.preventDefault();
                next = event.key === "ArrowRight"
                    ? (tab === allTab ? selectedTab : allTab)
                    : (tab === allTab ? selectedTab : allTab);
                setValueFilterTab(next === selectedTab ? "selected" : "all");
                next.focus();
            });
        });
        query.addEventListener("input", function () {
            if (!valueFilterDraft) {
                return;
            }
            valueFilterDraft.query = query.value;
            renderColumnValueFilterList();
        });
        query.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                applyColumnValueFilter();
            }
        });
        selectAll.addEventListener("change", function () {
            var want = selectAll.checked;
            visibleValueFilterEntries().forEach(function (entry) {
                entry.checked = want;
            });
            renderColumnValueFilterList();
            selectAll.focus();
        });
        document.addEventListener("keydown", function (event) {
            var items;
            var first;
            var last;
            if (!valueFilterDraft) {
                return;
            }
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeColumnValueFilter(true);
                return;
            }
            if (event.key !== "Tab") {
                return;
            }
            items = valueFilterFocusable();
            if (!items.length) {
                event.preventDefault();
                return;
            }
            first = items[0];
            last = items[items.length - 1];
            if (items.indexOf(document.activeElement) === -1) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
                return;
            }
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }, true);
    }

    function normalizeColumnOrder(order) {
        var seen = {};
        var normalized = [];
        (order || []).forEach(function (id) {
            if (!columnById(id) || seen[id]) {
                return;
            }
            seen[id] = true;
            normalized.push(id);
        });
        GRID_COLUMNS.forEach(function (column) {
            if (!seen[column.id]) {
                normalized.push(column.id);
            }
        });
        return normalized;
    }

    function orderedColumns() {
        var order = normalizeColumnOrder(columnOrder);
        var pinned = [];
        var rest = [];
        order.forEach(function (id) {
            var column = columnById(id);
            if (!column) {
                return;
            }
            if (pinnedColumns.indexOf(id) >= 0) {
                pinned.push(column);
            } else {
                rest.push(column);
            }
        });
        return pinned.concat(rest);
    }

    function moveColumnInOrder(dragId, targetId) {
        columnOrder = normalizeColumnOrder(columnOrder);
        var fromIndex = columnOrder.indexOf(dragId);
        var targetIndex = columnOrder.indexOf(targetId);
        if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) {
            return;
        }
        columnOrder.splice(fromIndex, 1);
        if (fromIndex < targetIndex) {
            targetIndex -= 1;
        }
        columnOrder.splice(targetIndex, 0, dragId);
        manualColumnSort = true;
        saveColumnPreferences();
        syncColumnPickerOrder();
        placePinnedColumn();
        render();
    }

    function clampColumnWidth(width) {
        var value = Math.round(Number(width));
        if (!isFinite(value)) {
            return 0;
        }
        if (value < COLUMN_WIDTH_MIN) {
            return COLUMN_WIDTH_MIN;
        }
        if (value > COLUMN_WIDTH_MAX) {
            return COLUMN_WIDTH_MAX;
        }
        return value;
    }

    function normalizeColumnWidths(raw) {
        var widths = {};
        if (!raw || typeof raw !== "object") {
            return widths;
        }
        Object.keys(raw).forEach(function (id) {
            if (!columnById(id)) {
                return;
            }
            var value = clampColumnWidth(raw[id]);
            if (value) {
                widths[id] = value;
            }
        });
        return widths;
    }

    function buildColumnOrderButton(column, direction) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn--quiet column-picker__move";
        button.setAttribute("data-column-move", String(direction));
        var title = (direction < 0 ? "Subir " : "Descer ") + column.label;
        button.setAttribute("aria-label", title);
        button.title = title;
        button.textContent = direction < 0 ? "↑" : "↓";
        button.addEventListener("click", function () {
            var columns = orderedColumns();
            var index = columns.findIndex(function (item) { return item.id === column.id; });
            var neighbor = columns[index + direction];
            if (!canSwapPickerColumns(column, neighbor)) {
                return;
            }
            columnOrder = normalizeColumnOrder(columnOrder);
            var from = columnOrder.indexOf(column.id);
            var to = columnOrder.indexOf(neighbor.id);
            columnOrder[from] = neighbor.id;
            columnOrder[to] = column.id;
            saveColumnPreferences();
            syncColumnPickerOrder();
            placePinnedColumn();
            render();
            var focusTarget = button.disabled
                ? button.parentNode.querySelector('[data-column-move="' + (-direction) + '"]')
                : button;
            focusTarget.focus();
        });
        return button;
    }

    function canSwapPickerColumns(column, neighbor) {
        return !!neighbor && (pinnedColumns.indexOf(neighbor.id) >= 0) === (pinnedColumns.indexOf(column.id) >= 0);
    }

    function syncColumnPickerOrder() {
        var list = document.getElementById("column-picker-list");
        if (!list) {
            return;
        }
        var empty = document.getElementById("column-picker-empty");
        var columns = orderedColumns();
        columns.forEach(function (column, index) {
            var input = list.querySelector('input[data-column="' + column.id + '"]');
            if (!input) {
                return;
            }
            var row = input.closest(".column-picker__item");
            row.querySelector('[data-column-move="-1"]').disabled = !canSwapPickerColumns(column, columns[index - 1]);
            row.querySelector('[data-column-move="1"]').disabled = !canSwapPickerColumns(column, columns[index + 1]);
            list.insertBefore(row, empty);
        });
    }

    function columnHeaderCell(id) {
        var head = document.getElementById("grid-apuracoes-head");
        return head ? head.querySelector('[data-column="' + id + '"]') : null;
    }

    function ensureColumnGroup(table) {
        var group = table.querySelector("colgroup");
        if (!group) {
            group = document.createElement("colgroup");
            table.insertBefore(group, table.firstChild);
        }
        return group;
    }

    function visibleColumnIds() {
        var ids = [];
        orderedColumns().forEach(function (column) {
            if (visibleColumns[column.id]) {
                ids.push(column.id);
            }
        });
        return ids;
    }

    function sumVisibleWidths() {
        var total = 0;
        visibleColumnIds().forEach(function (id) {
            if (columnWidths[id]) {
                total += columnWidths[id];
            }
        });
        return total;
    }

    function writeColumnWidth(id, px) {
        var table = document.getElementById("grid-apuracoes");
        if (!table || !px) {
            return;
        }
        var col = table.querySelector('col[data-column="' + id + '"]');
        if (col) {
            col.style.width = px + "px";
        }
        var header = columnHeaderCell(id);
        if (header) {
            header.style.width = px + "px";
            header.style.minWidth = px + "px";
            header.style.maxWidth = px + "px";
        }
    }

    function applyLockedTableWidth() {
        var table = document.getElementById("grid-apuracoes");
        if (!table) {
            return;
        }
        var ids = visibleColumnIds();
        var locked = ids.length > 0 && ids.every(function (id) {
            return !!columnWidths[id];
        });
        if (!locked) {
            table.classList.remove("has-column-widths");
            table.style.width = "";
            table.style.minWidth = "";
            return;
        }
        var total = sumVisibleWidths();
        table.classList.add("has-column-widths");
        table.style.width = total + "px";
        table.style.minWidth = total + "px";
    }

    function syncColumnGroup() {
        var table = document.getElementById("grid-apuracoes");
        if (!table) {
            return;
        }
        var group = ensureColumnGroup(table);
        var ids = visibleColumnIds();
        var existing = {};
        Array.prototype.forEach.call(group.querySelectorAll("col"), function (col) {
            existing[col.getAttribute("data-column")] = col;
        });
        ids.forEach(function (id) {
            var col = existing[id];
            if (!col) {
                col = document.createElement("col");
                col.setAttribute("data-column", id);
            }
            if (columnWidths[id]) {
                col.style.width = columnWidths[id] + "px";
            }
            group.appendChild(col);
            delete existing[id];
        });
        Object.keys(existing).forEach(function (id) {
            group.removeChild(existing[id]);
        });
        ids.forEach(function (id) {
            writeColumnWidth(id, columnWidths[id]);
        });
    }

    function applyColumnWidths() {
        syncColumnGroup();
        applyLockedTableWidth();
        syncResizeHandleValues();
    }

    function ensureColumnWidths() {
        if (columnResizeState) {
            return;
        }
        var missing = [];
        visibleColumnIds().forEach(function (id) {
            if (!columnWidths[id]) {
                missing.push(id);
            }
        });
        if (!missing.length) {
            applyColumnWidths();
            return;
        }
        var table = document.getElementById("grid-apuracoes");
        if (table) {
            table.classList.remove("has-column-widths");
            table.style.width = "";
            table.style.minWidth = "";
        }
        missing.forEach(function (id) {
            var cell = columnHeaderCell(id);
            var measured = cell ? cell.offsetWidth : 0;
            if (measured >= COLUMN_WIDTH_MIN) {
                columnWidths[id] = clampColumnWidth(measured);
            }
        });
        applyColumnWidths();
    }

    function syncResizeHandleValues() {
        Array.prototype.forEach.call(document.querySelectorAll(".col-resize-handle"), function (handle) {
            var id = handle.getAttribute("data-column");
            var width = columnWidths[id];
            handle.setAttribute("aria-valuemin", String(COLUMN_WIDTH_MIN));
            handle.setAttribute("aria-valuemax", String(COLUMN_WIDTH_MAX));
            if (width) {
                handle.setAttribute("aria-valuenow", String(width));
                handle.setAttribute("aria-valuetext", width + " pixels");
            } else {
                handle.removeAttribute("aria-valuenow");
                handle.removeAttribute("aria-valuetext");
            }
        });
    }

    function setColumnWidth(id, width) {
        var next = clampColumnWidth(width);
        if (!next || !columnById(id)) {
            return;
        }
        columnWidths[id] = next;
        writeColumnWidth(id, next);
        applyLockedTableWidth();
        var handle = document.querySelector('#grid-apuracoes-head .col-resize-handle[data-column="' + id + '"]');
        if (handle) {
            handle.setAttribute("aria-valuenow", String(next));
            handle.setAttribute("aria-valuetext", next + " pixels");
        }
        applyPinnedColumn();
    }

    function autoFitColumn(id) {
        var max = COLUMN_WIDTH_MIN;
        var probe = document.createElement("span");
        probe.style.position = "absolute";
        probe.style.visibility = "hidden";
        probe.style.whiteSpace = "nowrap";
        probe.style.font = "inherit";
        document.body.appendChild(probe);
        var cells = document.querySelectorAll('#grid-apuracoes [data-column="' + id + '"]');
        Array.prototype.forEach.call(cells, function (cell) {
            if (cell.hidden) {
                return;
            }
            probe.textContent = cell.textContent || "";
            var needed = probe.offsetWidth + 36;
            if (needed > max) {
                max = needed;
            }
        });
        document.body.removeChild(probe);
        setColumnWidth(id, max);
        saveColumnPreferences();
    }

    function finishColumnResize() {
        Array.prototype.forEach.call(document.querySelectorAll("#grid-apuracoes-head th.is-resizing"), function (cell) {
            cell.classList.remove("is-resizing");
        });
        document.body.classList.remove("is-column-resizing");
        if (!columnResizeState) {
            return;
        }
        var moved = columnResizeState.moved;
        columnResizeState = null;
        if (moved) {
            saveColumnPreferences();
        }
    }

    function buildColumnResizeHandle(th, column) {
        var handle = document.createElement("div");
        handle.className = "col-resize-handle";
        handle.tabIndex = 0;
        handle.setAttribute("data-column", column.id);
        handle.setAttribute("role", "separator");
        handle.setAttribute("aria-label", "Redimensionar coluna " + column.label);
        handle.setAttribute("aria-orientation", "vertical");
        handle.setAttribute("aria-valuemin", String(COLUMN_WIDTH_MIN));
        handle.setAttribute("aria-valuemax", String(COLUMN_WIDTH_MAX));
        handle.title = "Arraste para ajustar a largura. Duplo clique ajusta ao conteúdo.";
        handle.addEventListener("pointerdown", function (event) {
            if (event.button !== 0 || columnResizeState) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            ensureColumnWidths();
            var startWidth = columnWidths[column.id] || th.offsetWidth;
            columnResizeState = {
                id: column.id,
                pointerId: event.pointerId,
                startX: event.clientX,
                startWidth: startWidth,
                moved: false
            };
            th.classList.add("is-resizing");
            document.body.classList.add("is-column-resizing");
            if (handle.setPointerCapture) {
                handle.setPointerCapture(event.pointerId);
            }
        });
        handle.addEventListener("pointermove", function (event) {
            if (!columnResizeState || columnResizeState.id !== column.id || columnResizeState.pointerId !== event.pointerId) {
                return;
            }
            var next = columnResizeState.startWidth + (event.clientX - columnResizeState.startX);
            if (next !== columnWidths[column.id]) {
                columnResizeState.moved = true;
            }
            setColumnWidth(column.id, next);
        });
        handle.addEventListener("pointerup", finishColumnResize);
        handle.addEventListener("pointercancel", finishColumnResize);
        handle.addEventListener("dblclick", function (event) {
            event.preventDefault();
            event.stopPropagation();
            autoFitColumn(column.id);
        });
        handle.addEventListener("keydown", function (event) {
            var delta = 0;
            if (event.key === "ArrowRight") {
                delta = 8;
            } else if (event.key === "ArrowLeft") {
                delta = -8;
            }
            if (!delta) {
                return;
            }
            event.preventDefault();
            ensureColumnWidths();
            setColumnWidth(column.id, (columnWidths[column.id] || th.offsetWidth) + delta);
            saveColumnPreferences();
        });
        return handle;
    }

    function clearColumnDropTargets() {
        Array.prototype.forEach.call(document.querySelectorAll("#grid-apuracoes-head th.is-column-drop-target"), function (cell) {
            cell.classList.remove("is-column-drop-target");
        });
    }

    function placePinnedColumn() {
        var head = document.getElementById("grid-apuracoes-head");
        var filterHead = document.getElementById("grid-apuracoes-filter-head");
        orderedColumns().forEach(function (column) {
            [head, filterHead].forEach(function (row) {
                if (!row) {
                    return;
                }
                var cell = row.querySelector('[data-column="' + column.id + '"]');
                if (cell) {
                    row.appendChild(cell);
                }
            });
        });
    }

    function buildColumnPickerSearch() {
        var wrap = document.createElement("div");
        var input = document.createElement("input");
        wrap.className = "column-picker__search";
        input.type = "search";
        input.id = "column-picker-filter";
        input.className = "column-picker__search-input";
        input.setAttribute("autocomplete", "off");
        input.setAttribute("enterkeyhint", "search");
        input.setAttribute("aria-controls", "column-picker-list");
        input.setAttribute("aria-label", "Buscar coluna por nome");
        input.placeholder = "Buscar coluna…";
        input.addEventListener("input", filterColumnPickerList);
        input.addEventListener("click", function (event) {
            event.stopPropagation();
        });
        input.addEventListener("keydown", function (event) {
            event.stopPropagation();
            if (event.key === "Escape") {
                event.preventDefault();
                input.value = "";
                filterColumnPickerList();
            }
        });
        wrap.appendChild(input);
        return wrap;
    }

    function filterColumnPickerList() {
        var input = document.getElementById("column-picker-filter");
        var list = document.getElementById("column-picker-list");
        var empty = document.getElementById("column-picker-empty");
        if (!input || !list) {
            return;
        }
        var query = input.value.trim().toLowerCase();
        var visibleCount = 0;
        Array.prototype.forEach.call(list.querySelectorAll(".column-picker__item"), function (label) {
            var name = (label.getAttribute("data-column-label") || label.textContent || "").trim().toLowerCase();
            var match = !query || matchesSearchToken(name, query);
            label.hidden = !match;
            if (match) {
                visibleCount += 1;
            }
        });
        if (empty) {
            empty.hidden = visibleCount > 0 || !query;
        }
    }

    function buildSelectAllLabel() {
        var label = document.createElement("label");
        var checkbox = document.createElement("input");
        label.className = "column-picker__all";
        checkbox.type = "checkbox";
        checkbox.id = "column-select-all";
        checkbox.addEventListener("change", function () {
            GRID_COLUMNS.forEach(function (column) {
                visibleColumns[column.id] = checkbox.checked || column.id === "nuapuracao";
            });
            pinnedColumns = pinnedColumns.filter(function (id) {
                return visibleColumns[id];
            });
            Array.prototype.forEach.call(document.querySelectorAll(".column-picker input[data-column]"), function (item) {
                item.checked = visibleColumns[item.getAttribute("data-column")];
            });
            syncSelectAll();
            saveColumnPreferences();
            syncColumnPickerOrder();
            placePinnedColumn();
            render();
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(" Selecionar todos"));
        return label;
    }

    function syncSelectAll() {
        var checkbox = document.getElementById("column-select-all");
        if (!checkbox) {
            return;
        }
        var total = GRID_COLUMNS.length;
        var marked = GRID_COLUMNS.filter(function (column) {
            return visibleColumns[column.id];
        }).length;
        checkbox.checked = marked === total;
        checkbox.indeterminate = marked > 0 && marked < total;
    }

    function applyFilters(preservePage) {
        var search = document.getElementById("filter-text");
        var field = document.getElementById("filter-field");
        var query = search ? search.value.trim().toLowerCase() : "";
        var selectedField = field ? field.value : "T";
        var previousPage = pageState.page;

        if (launchNuapuracao) {
            filteredRows = rows.filter(function (row) {
                return row.nuapuracao === launchNuapuracao;
            });
        } else {
            filteredRows = rows.filter(function (row) {
                if (query && !searchableValues(row, selectedField).some(function (value) {
                    return matchesSearchToken(value, query);
                })) {
                    return false;
                }
                return rowMatchesColumnFilters(row) && rowMatchesColumnValueFilters(row);
            });
        }
        if (preservePage) {
            pageState.page = previousPage;
            clampPage();
        } else {
            pageState.page = 1;
        }
        syncSortWithSearchField();
        applySorting();

        if (selectedRow && !filteredRows.some(function (row) {
            return row.nuapuracao === selectedRow.nuapuracao;
        })) {
            selectedRow = null;
            document.dispatchEvent(new CustomEvent("facilita-apuracao:cleared"));
        }
        render();
    }

    function getPreferencesStorage() {
        var candidates = [window, window.top];
        for (var i = 0; i < candidates.length; i++) {
            try {
                var storage = candidates[i].localStorage;
                var probe = "__facilita_apuracao_storage_probe__";
                storage.setItem(probe, "1");
                storage.removeItem(probe);
                return storage;
            } catch (error) {
                /* armazenamento bloqueado ou janela de outra origem */
            }
        }
        return null;
    }

    function getUsuarioKey() {
        var user = window.FACILITA_APURACAO_USER;
        if (!user || user.codusu == null) {
            return null;
        }
        var codusu = String(user.codusu).trim();
        return /^\d+$/.test(codusu) ? codusu : null;
    }

    function userPrefsStorageKey() {
        var codusu = getUsuarioKey();
        return USER_PREFS_KEY_PREFIX + (codusu == null ? "anon" : codusu);
    }

    function syncUsuarioFromServerPayload(payload) {
        if (!payload || payload.codusu == null || !/^\d+$/.test(String(payload.codusu).trim())) {
            return;
        }
        window.FACILITA_APURACAO_USER = window.FACILITA_APURACAO_USER || {};
        window.FACILITA_APURACAO_USER.codusu = String(payload.codusu).trim();
    }

    function readUserPreferencesFromStorage() {
        var storage = getPreferencesStorage();
        if (!storage) {
            return null;
        }
        try {
            var raw = storage.getItem(userPrefsStorageKey());
            if (!raw) {
                return null;
            }
            var prefs = JSON.parse(raw);
            if (!prefs || prefs.version !== USER_PREFS_VERSION) {
                return null;
            }
            return prefs;
        } catch (error) {
            console.warn("[facilita-apuracao] preferências do usuário indisponíveis", error);
            return null;
        }
    }

    function buildUserPreferencesSnapshot(serverOverride) {
        var search = document.getElementById("filter-text");
        var field = document.getElementById("filter-field");
        syncColumnFiltersFromDom();
        var server = serverOverride || readAuthoritativeServerFilters();
        return {
            version: USER_PREFS_VERSION,
            savedAt: new Date().toISOString(),
            server: {
                P_REFERENCIA: server.P_REFERENCIA,
                P_SOMENTE_PENDENTES: server.P_SOMENTE_PENDENTES,
                P_POSSUI_ANEXO: server.P_POSSUI_ANEXO
            },
            client: {
                search: search ? search.value : "",
                field: field ? field.value : "T",
                page: pageState.page,
                columnFilters: Object.assign({}, columnFilters),
                columnValueFilters: cloneColumnValueFilters(columnValueFilters)
            },
            grid: {
                pageSize: pageState.pageSize,
                columns: Object.assign({}, visibleColumns),
                pinned: pinnedColumns.slice(),
                order: normalizeColumnOrder(columnOrder),
                widths: normalizeColumnWidths(columnWidths),
                sortKey: sortState.key,
                sortDirection: sortState.direction,
                manualColumnSort: manualColumnSort
            },
            attachmentGrid: {
                order: normalizeAttachmentColumnOrder(attachmentColumnOrder)
            }
        };
    }

    function getPrefsCrudConfig() {
        return window.FACILITA_APURACAO_PREFS || {
            rootEntity: "AD_APURACAOCONF",
            confField: "CONF"
        };
    }

    function writeUserPreferencesToLocalStorage(snapshot) {
        var storage = getPreferencesStorage();
        if (!storage || !snapshot) {
            return;
        }
        try {
            storage.setItem(userPrefsStorageKey(), JSON.stringify(snapshot));
        } catch (error) {
            console.warn("[facilita-apuracao] preferências locais não persistidas", error);
        }
    }

    function buildServerFilterSearch(resolved) {
        var values = resolveServerFilterValues(resolved || {});
        return "?"
            + "P_REFERENCIA=" + encodeURIComponent(values.P_REFERENCIA)
            + "&P_SOMENTE_PENDENTES=" + encodeURIComponent(values.P_SOMENTE_PENDENTES)
            + "&P_POSSUI_ANEXO=" + encodeURIComponent(values.P_POSSUI_ANEXO);
    }

    function setServerFilterQueryInSession(resolved) {
        var search = buildServerFilterSearch(resolved);
        try {
            window.sessionStorage.setItem(SERVER_QUERY_KEY, search);
        } catch (error) {
            console.warn("[facilita-apuracao] não foi possível guardar parâmetros do gadget", error);
        }
        return search;
    }

    function hasPersistedServerFilterPrefs() {
        var prefs = readUserPreferencesFromStorage();
        return !!(prefs && prefs.server);
    }

    function hasActiveServerFilterSession() {
        try {
            var stored = window.sessionStorage.getItem(SERVER_QUERY_KEY);
            if (stored) {
                var params = parseServerFilterParams(stored);
                if (params.P_REFERENCIA || params.P_SOMENTE_PENDENTES || params.P_POSSUI_ANEXO) {
                    return true;
                }
            }
        } catch (error) {
            /* ignore */
        }
        var locationParams = parseServerFilterParams(window.location.search);
        return !!(locationParams.P_REFERENCIA || locationParams.P_SOMENTE_PENDENTES || locationParams.P_POSSUI_ANEXO);
    }

    function serverFiltersFromSessionOrPrefs() {
        var fromQuery = resolveServerFilterValues(parseServerFilterParams(getServerFilterQuery()));
        if (hasActiveServerFilterSession()) {
            return fromQuery;
        }
        var prefs = readUserPreferencesFromStorage();
        if (prefs && prefs.server) {
            return resolveServerFilterValues(prefs.server);
        }
        return fromQuery;
    }

    function readAuthoritativeServerFilters() {
        if (document.getElementById("server-filter-reference")) {
            return resolveServerFilterValues(readServerFilterControls());
        }
        return serverFiltersFromSessionOrPrefs();
    }

    function seedServerFilterSessionFromPrefsIfEmpty() {
        if (hasActiveServerFilterSession()) {
            return;
        }
        var prefs = readUserPreferencesFromStorage();
        if (prefs && prefs.server) {
            setServerFilterQueryInSession(prefs.server);
        }
    }

    function tryUpdateLocationServerParams(resolved) {
        try {
            var values = resolveServerFilterValues(resolved || {});
            var targetUrl = new URL(window.location.href);
            targetUrl.searchParams.set("P_REFERENCIA", values.P_REFERENCIA);
            targetUrl.searchParams.set("P_SOMENTE_PENDENTES", values.P_SOMENTE_PENDENTES);
            targetUrl.searchParams.set("P_POSSUI_ANEXO", values.P_POSSUI_ANEXO);
            window.history.replaceState(null, "", targetUrl.toString());
        } catch (error) {
            /* ignore */
        }
    }

    function readServerPreferences() {
        var base = window.FACILITA_APURACAO_BASE || "";
        return fetch(base + "/prefs_payload.jsp", {
            credentials: "same-origin",
            cache: "no-store",
            headers: { Accept: "application/json" }
        }).then(function (response) {
            if (response.status === 401) {
                throw new Error("Sessão Sankhya indisponível. Reabra o dashboard.");
            }
            if (!response.ok) {
                throw new Error("Falha ao consultar as configurações no Sankhya (HTTP " + response.status + ").");
            }
            return response.json();
        }).then(function (payload) {
            if (!payload || typeof payload.exists !== "boolean" || payload.codusu == null
                    || !/^\d+$/.test(String(payload.codusu))) {
                throw new Error("O Sankhya não retornou a identificação da sessão.");
            }
            var prefs = payload.conf ? JSON.parse(payload.conf) : null;
            if (payload.conf && (!prefs || prefs.version !== USER_PREFS_VERSION)) {
                throw new Error("A configuração existente usa um formato desconhecido.");
            }
            return { exists: payload.exists, codusu: String(payload.codusu), prefs: prefs };
        });
    }

    function loadServerPreferencesAsync() {
        return readServerPreferences().then(function (remote) {
            syncUsuarioFromServerPayload(remote);
            var local = readUserPreferencesFromStorage();
            var prefs = remote.prefs;
            updateGridLayouts(prefs);
            var defaultLayout = findGridLayout(savedGridLayouts, defaultGridLayoutName);
            var selectedPrefs = !local || (prefs && Date.parse(prefs.savedAt) > (Date.parse(local.savedAt) || 0))
                ? prefs : local;
            applyUserPreferencesObject(selectedPrefs);
            restoreClientFilterState();
            if (defaultLayout) {
                applySavedGridLayout(defaultLayout);
            } else if (selectedPrefs) {
                applyColumnPreferencesToDom();
                applyFilters(true);
            }
        }).catch(function (error) {
            setText("grid-layout-feedback", error.message);
            console.warn("[facilita-apuracao] preferências do servidor indisponíveis", error);
        }).finally(function () {
            gridLayoutBusy = false;
            syncGridLayoutButtons();
        });
    }

    function findGridLayout(layouts, name) {
        return layouts.find(function (layout) { return layout && layout.name === name; });
    }

    function updateGridLayouts(prefs, selectedName) {
        savedGridLayouts = prefs && Array.isArray(prefs.layouts) ? prefs.layouts.filter(function (layout) {
            return layout && typeof layout.name === "string" && layout.grid;
        }) : [];
        defaultGridLayoutName = prefs && findGridLayout(savedGridLayouts, prefs.defaultLayout)
            ? prefs.defaultLayout : "";
        var select = document.getElementById("grid-layout-select");
        select.options.length = 1;
        savedGridLayouts.forEach(function (layout) {
            var option = document.createElement("option");
            option.value = layout.name;
            option.textContent = layout.name + (layout.name === defaultGridLayoutName ? " (padrão)" : "");
            select.appendChild(option);
        });
        select.value = selectedName === undefined ? defaultGridLayoutName : selectedName;
        syncGridLayoutButtons();
    }

    function syncGridLayoutButtons() {
        var select = document.getElementById("grid-layout-select");
        select.disabled = gridLayoutBusy || !savedGridLayouts.length;
        document.getElementById("grid-layout-save").disabled = gridLayoutBusy;
        document.getElementById("grid-layout-delete").disabled = gridLayoutBusy || !select.value;
        document.getElementById("grid-layout-delete-confirm").disabled = gridLayoutBusy;
        document.getElementById("grid-layout-delete-cancel").disabled = gridLayoutBusy;
        document.getElementById("grid-layout-close").disabled =
            document.getElementById("grid-layout-form").getAttribute("aria-busy") === "true";
        document.getElementById("grid-layout-name").disabled = gridLayoutBusy;
        document.getElementById("grid-layout-default").disabled = gridLayoutBusy;
    }

    function applySavedGridLayout(layout) {
        pageState.page = 1;
        applyUserPreferencesObject({ grid: layout.grid, attachmentGrid: layout.attachmentGrid });
        applyColumnPreferencesToDom();
        applyFilters(true);
        saveUserPreferences();
    }

    function bindGridLayoutControls() {
        var select = document.getElementById("grid-layout-select");
        var dialog = document.getElementById("column-picker");
        var form = document.getElementById("grid-layout-form");
        var nameInput = document.getElementById("grid-layout-name");
        var defaultInput = document.getElementById("grid-layout-default");
        var deletion = document.getElementById("grid-layout-deletion");
        var deleteButton = document.getElementById("grid-layout-delete");
        var confirmDelete = document.getElementById("grid-layout-delete-confirm");
        select.addEventListener("change", function () {
            var layout = findGridLayout(savedGridLayouts, select.value);
            if (layout) {
                applySavedGridLayout(layout);
            }
            syncGridLayoutButtons();
        });
        deleteButton.addEventListener("click", function () {
            var message = 'Excluir a configuração "' + select.value + '"?';
            if (select.value === defaultGridLayoutName) {
                message += " Ela também deixará de ser o padrão.";
            }
            setText("grid-layout-deletion-question", message);
            deletion.hidden = false;
            document.getElementById("grid-layout-delete-cancel").focus();
        });
        document.getElementById("grid-layout-delete-cancel").addEventListener("click", function () {
            deletion.hidden = true;
            deleteButton.focus();
        });
        confirmDelete.addEventListener("click", function () {
            if (!gridLayoutBusy && select.value) {
                persistGridLayout(select.value, null, false).then(function (removed) {
                    if (removed || !select.value) {
                        deletion.hidden = true;
                        nameInput.value = "";
                        defaultInput.checked = false;
                        nameInput.focus();
                    }
                });
            }
        });
        document.getElementById("grid-layout-open").addEventListener("click", function () {
            deletion.hidden = true;
            nameInput.value = select.value;
            defaultInput.checked = !!select.value && select.value === defaultGridLayoutName;
            var filter = document.getElementById("column-picker-filter");
            if (filter) {
                filter.value = "";
                filterColumnPickerList();
            }
            dialog.showModal();
        });
        document.getElementById("grid-layout-close").addEventListener("click", function () {
            dialog.close();
        });
        dialog.addEventListener("cancel", function (event) {
            if (form.getAttribute("aria-busy") === "true") {
                event.preventDefault();
            }
        });
        form.addEventListener("keydown", function (event) {
            if (event.key === "Enter" && event.target.id === "column-picker-filter") {
                event.preventDefault();
            }
        });
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            if (gridLayoutBusy || !deletion.hidden) {
                return;
            }
            var name = nameInput.value.trim();
            if (!name || name.length > 80) {
                setText("grid-layout-feedback", "Informe um nome de até 80 caracteres.");
                nameInput.focus();
                return;
            }
            persistGridLayout(name, buildUserPreferencesSnapshot(), defaultInput.checked);
        });
    }

    function persistGridLayout(name, snapshot, makeDefault) {
        gridLayoutBusy = true;
        var form = document.getElementById("grid-layout-form");
        form.setAttribute("aria-busy", "true");
        syncGridLayoutButtons();
        setText("grid-layout-feedback", snapshot ? "Salvando no Sankhya…" : "Excluindo do Sankhya…");
        var codusu;
        var expected;
        return readServerPreferences().then(function (remote) {
            codusu = remote.codusu;
            syncUsuarioFromServerPayload(remote);
            var prefs = Object.assign({}, remote.prefs || buildUserPreferencesSnapshot());
            prefs.layouts = Array.isArray(prefs.layouts) ? prefs.layouts.slice() : [];
            if (!snapshot && !findGridLayout(prefs.layouts, name)) {
                updateGridLayouts(prefs, "");
                throw new Error("A configuração já foi removida.");
            }
            prefs.layouts = prefs.layouts.filter(function (layout) { return layout && layout.name !== name; });
            if (snapshot) {
                prefs.layouts.push({ name: name, grid: snapshot.grid, attachmentGrid: snapshot.attachmentGrid });
                if (!prefs.defaultLayout) {
                    Object.assign(prefs, snapshot);
                }
            }
            if (makeDefault) {
                prefs.defaultLayout = name;
            } else if (prefs.defaultLayout === name) {
                delete prefs.defaultLayout;
            }
            prefs.savedAt = new Date().toISOString();
            expected = JSON.stringify(prefs);
            if (expected.length > USER_PREFS_MAX_BYTES) {
                throw new Error("As configurações excederam o tamanho que o dashboard consegue ler.");
            }
            var now = new Date();
            var pad = function (value) { return String(value).padStart(2, "0"); };
            var timestamp = [pad(now.getDate()), pad(now.getMonth() + 1), now.getFullYear()].join("/")
                + " " + [pad(now.getHours()), pad(now.getMinutes()), pad(now.getSeconds())].join(":");
            var cfg = getPrefsCrudConfig();
            var fields = { DHALTER: timestamp };
            fields[cfg.confField || "CONF"] = expected;
            return savePreferencesRecord(fields, cfg.rootEntity, codusu, remote.exists);
        }).then(readServerPreferences).then(function (confirmed) {
            if (confirmed.codusu !== codusu || JSON.stringify(confirmed.prefs) !== expected) {
                throw new Error("O Sankhya não confirmou a gravação da configuração.");
            }
            updateGridLayouts(confirmed.prefs, snapshot ? name : "");
            var message = makeDefault ? "Configuração salva e definida como padrão." : "Configuração salva no Sankhya.";
            setText("grid-layout-feedback", snapshot ? message : "Configuração excluída.");
            return true;
        }).catch(function (error) {
            setText("grid-layout-feedback", (snapshot ? "Não foi possível salvar. " : "Não foi possível excluir. ") + error.message);
            return false;
        }).finally(function () {
            gridLayoutBusy = false;
            form.removeAttribute("aria-busy");
            syncGridLayoutButtons();
        });
    }

    function applyUserPreferencesObject(prefs) {
        if (!prefs || typeof prefs !== "object") {
            return;
        }
        if (prefs.grid) {
            applyGridPreferences(prefs.grid);
            var pageSize = document.getElementById("page-size");
            if (pageSize) {
                pageSize.value = String(pageState.pageSize);
            }
        }
        if (prefs.client && typeof prefs.client === "object") {
            pendingClientPreferences = prefs.client;
            if (prefs.client.page) {
                pageState.page = Math.max(1, parseInt(prefs.client.page, 10) || 1);
            }
        }
        if (prefs.attachmentGrid && typeof prefs.attachmentGrid === "object") {
            applyAttachmentGridPreferences(prefs.attachmentGrid);
            refreshOpenAttachmentMetadataTable();
        }
    }

    function crudSaveRecord(localFields, rootEntity, primaryKey, options) {
        var fieldNames = Object.keys(localFields || {});
        var localFieldsPayload = {};
        fieldNames.forEach(function (key) {
            var value = localFields[key];
            if (value !== null && value !== undefined && value !== "") {
                localFieldsPayload[key.toUpperCase()] = { $: String(value) };
            }
        });
        var dataRow = { localFields: localFieldsPayload };
        if (options && options.explicitPreferences) {
            dataRow.entity = { fieldset: { list: fieldNames.join(",") } };
        }
        if (primaryKey) {
            dataRow.key = {};
            Object.keys(primaryKey).forEach(function (key) {
                dataRow.key[key.toUpperCase()] = { $: String(primaryKey[key]) };
            });
        }
        var body = {
            serviceName: "CRUDServiceProvider.saveRecord",
            requestBody: {
                dataSet: {
                    rootEntity: rootEntity,
                    includePresentationFields: "N",
                    dataRow: dataRow,
                    entity: {
                        fieldset: {
                            list: fieldNames.map(function (key) {
                                return key.toUpperCase();
                            }).join(",")
                        }
                    }
                }
            }
        };
        var url = window.location.origin + "/mge/service.sbr?serviceName=CRUDServiceProvider.saveRecord&outputType=json";
        return fetch(url, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json;charset=UTF-8" },
            body: JSON.stringify(body),
            keepalive: !(options && options.explicitPreferences)
        }).then(function (response) {
            if (!options || !options.explicitPreferences || response.ok) {
                return response.json();
            }
            return response.json().catch(function () { return {}; }).then(function (data) {
                throw new Error(data.statusMessage || data.message
                    || "O Sankhya recusou a gravação (HTTP " + response.status + ").");
            });
        }).then(function (data) {
            if (String(data.status) !== "1") {
                throw new Error(data.statusMessage || (data.responseBody && data.responseBody.message) || "Falha ao gravar preferências");
            }
            return data;
        });
    }

    function prefsErrorMessage(error) {
        return String(error && error.message || "");
    }

    function isPrefsDuplicateError(error) {
        var message = prefsErrorMessage(error);
        return message.indexOf("ORA-00001") !== -1
            || message.indexOf("PK_AD_APURACAOCONF") !== -1
            || /restri[cç][aã]o exclusiva/i.test(message)
            || /unique constraint/i.test(message)
            || /duplicate key/i.test(message)
            || /PRIMARY KEY/i.test(message);
    }

    function savePreferencesRecord(fields, rootEntity, codusu, exists) {
        var options = { explicitPreferences: true };
        var key = { CODUSU: codusu };
        var insertFields = Object.assign({}, fields, key);
        if (exists) {
            return crudSaveRecord(fields, rootEntity, key, options);
        }
        return crudSaveRecord(insertFields, rootEntity, null, options).catch(function (error) {
            if (!isPrefsDuplicateError(error)) {
                throw error;
            }
            throw new Error("As configurações foram criadas em outra aba. Reabra o dashboard e tente novamente.");
        });
    }

    function saveUserPreferences(serverOverride) {
        writeUserPreferencesToLocalStorage(buildUserPreferencesSnapshot(serverOverride));
    }

    function migrateLegacyUserPreferences() {
        var storage = getPreferencesStorage();
        if (!storage) {
            return;
        }
        var snapshot = {
            version: USER_PREFS_VERSION,
            server: null,
            client: null,
            grid: null
        };
        try {
            if (storage.getItem(userPrefsStorageKey())) {
                return;
            }
            var legacyColumns = storage.getItem(LEGACY_COLUMNS_KEY);
            if (legacyColumns) {
                var columnsPrefs = JSON.parse(legacyColumns);
                snapshot.grid = {
                    pageSize: pageState.pageSize,
                    columns: columnsPrefs.columns || {},
                    pinned: columnsPrefs.pinned || [],
                    order: columnsPrefs.order || [],
                    sortKey: sortState.key,
                    sortDirection: sortState.direction,
                    manualColumnSort: manualColumnSort
                };
            }
            var legacyPageSize = storage.getItem(LEGACY_PAGE_SIZE_KEY);
            if (legacyPageSize) {
                if (!snapshot.grid) {
                    snapshot.grid = {
                        pageSize: parsePageSize(legacyPageSize),
                        columns: visibleColumns,
                        pinned: pinnedColumns.slice(),
                        order: normalizeColumnOrder(columnOrder),
                        sortKey: sortState.key,
                        sortDirection: sortState.direction,
                        manualColumnSort: manualColumnSort
                    };
                } else {
                    snapshot.grid.pageSize = parsePageSize(legacyPageSize);
                }
            }
            if (snapshot.grid) {
                storage.setItem(userPrefsStorageKey(), JSON.stringify(snapshot));
            }
        } catch (error) {
            console.warn("[facilita-apuracao] migração de preferências legadas", error);
        }
    }

    function applyGridPreferences(grid) {
        if (!grid || typeof grid !== "object") {
            return;
        }
        if (grid.columns && typeof grid.columns === "object") {
            Object.keys(visibleColumns).forEach(function (id) {
                if (typeof grid.columns[id] === "boolean") {
                    visibleColumns[id] = grid.columns[id];
                }
            });
            if (!Object.keys(visibleColumns).some(function (id) { return visibleColumns[id]; })) {
                visibleColumns.nuapuracao = true;
            }
        }
        var storedPins = grid.pinned;
        if (typeof storedPins === "string") {
            storedPins = storedPins ? [storedPins] : [];
        }
        if (Array.isArray(storedPins)) {
            pinnedColumns = storedPins.filter(function (id) {
                return visibleColumns[id] && columnById(id);
            });
        }
        if (grid.order && grid.order.length) {
            columnOrder = normalizeColumnOrder(grid.order);
        }
        if (grid.widths && typeof grid.widths === "object") {
            columnWidths = normalizeColumnWidths(grid.widths);
        }
        if (grid.pageSize) {
            pageState.pageSize = parsePageSize(String(grid.pageSize));
        }
        if (grid.sortKey) {
            sortState.key = grid.sortKey;
        }
        if (grid.sortDirection === 1 || grid.sortDirection === -1) {
            sortState.direction = grid.sortDirection;
        }
        if (typeof grid.manualColumnSort === "boolean") {
            manualColumnSort = grid.manualColumnSort;
        }
    }

    function loadUserPreferences() {
        applyUserPreferencesObject(readUserPreferencesFromStorage());
    }

    function captureServerFilterQuery() {
        var search = window.location.search;
        if (search && search.length > 1) {
            try {
                window.sessionStorage.setItem(SERVER_QUERY_KEY, search);
            } catch (error) {
                console.warn("[facilita-apuracao] não foi possível guardar parâmetros do gadget", error);
            }
        }
    }

    function withLaunchNuapuracao(search) {
        if (!launchNuapuracao) {
            return search || "";
        }
        var params = parseServerFilterParams(search);
        params.NUAPURACAO = launchNuapuracao;
        return "?" + Object.keys(params).map(function (key) {
            return encodeURIComponent(key) + "=" + encodeURIComponent(params[key] == null ? "" : params[key]);
        }).join("&");
    }

    function selectLaunchedApuracao() {
        if (!launchNuapuracao) {
            return;
        }
        var match = null;
        rows.forEach(function (row) {
            if (row.nuapuracao === launchNuapuracao) {
                match = row;
            }
        });
        if (match) {
            selectRow(match);
        }
    }

    function getServerFilterQuery() {
        var fromLocation = parseServerFilterParams(window.location.search);
        if (fromLocation.P_REFERENCIA || fromLocation.P_SOMENTE_PENDENTES || fromLocation.P_POSSUI_ANEXO) {
            captureServerFilterQuery();
            return window.location.search;
        }
        try {
            var stored = window.sessionStorage.getItem(SERVER_QUERY_KEY);
            if (stored) {
                return stored;
            }
        } catch (error) {
            console.warn("[facilita-apuracao] parâmetros do gadget indisponíveis", error);
        }
        if (window.location.search && window.location.search.length > 1) {
            captureServerFilterQuery();
            return window.location.search;
        }
        return "";
    }

    function parseServerFilterParams(search) {
        var params = {};
        var raw = String(search || "").replace(/^\?/, "");
        if (!raw) {
            return params;
        }
        raw.split("&").forEach(function (pair) {
            if (!pair) {
                return;
            }
            var parts = pair.split("=");
            var key = decodeURIComponent(parts[0] || "");
            var value = decodeURIComponent((parts[1] || "").replace(/\+/g, " "));
            if (key) {
                params[key] = value;
            }
        });
        return params;
    }

    function currentMonthReferenceIso() {
        var now = new Date();
        var year = now.getFullYear();
        var month = now.getMonth() + 1;
        return year + "-" + (month < 10 ? "0" : "") + month + "-01";
    }

    function monthInputFromReference(value) {
        if (!value) {
            return currentMonthReferenceIso().slice(0, 7);
        }
        var iso = String(value).trim();
        if (/^\d{4}-\d{2}/.test(iso)) {
            return iso.slice(0, 7);
        }
        var br = iso.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (br) {
            return br[3] + "-" + br[2];
        }
        return currentMonthReferenceIso().slice(0, 7);
    }

    function referenceFromMonthInput(monthValue) {
        if (!monthValue || !/^\d{4}-\d{2}$/.test(monthValue)) {
            return currentMonthReferenceIso();
        }
        return monthValue + "-01";
    }

    function defaultServerFilterValues() {
        return {
            P_REFERENCIA: currentMonthReferenceIso(),
            P_SOMENTE_PENDENTES: "S",
            P_POSSUI_ANEXO: "N"
        };
    }

    function resolveServerFilterValues(params) {
        var defaults = defaultServerFilterValues();
        var resolved = {
            P_REFERENCIA: params.P_REFERENCIA || defaults.P_REFERENCIA,
            P_SOMENTE_PENDENTES: params.P_SOMENTE_PENDENTES || defaults.P_SOMENTE_PENDENTES,
            P_POSSUI_ANEXO: params.P_POSSUI_ANEXO || defaults.P_POSSUI_ANEXO
        };
        if (resolved.P_SOMENTE_PENDENTES !== "S") {
            resolved.P_SOMENTE_PENDENTES = "N";
        }
        if (resolved.P_POSSUI_ANEXO !== "S") {
            resolved.P_POSSUI_ANEXO = "N";
        }
        return resolved;
    }

    function mergeServerFilterParams(search, values) {
        var merged = parseServerFilterParams(search);
        var resolved = resolveServerFilterValues(values || {});
        merged.P_REFERENCIA = resolved.P_REFERENCIA;
        merged.P_SOMENTE_PENDENTES = resolved.P_SOMENTE_PENDENTES;
        merged.P_POSSUI_ANEXO = resolved.P_POSSUI_ANEXO;
        return merged;
    }

    function syncServerFilterControlsFromQuery(search) {
        var resolved = resolveServerFilterValues(parseServerFilterParams(search));
        var monthInput = document.getElementById("server-filter-reference");
        var pendingInput = document.getElementById("server-filter-pending");
        var attachmentInput = document.getElementById("server-filter-attachment");
        if (monthInput) {
            monthInput.value = monthInputFromReference(resolved.P_REFERENCIA);
        }
        if (pendingInput) {
            pendingInput.checked = resolved.P_SOMENTE_PENDENTES === "S";
        }
        if (attachmentInput) {
            attachmentInput.checked = resolved.P_POSSUI_ANEXO === "S";
        }
    }

    function readServerFilterControls() {
        var monthInput = document.getElementById("server-filter-reference");
        var pendingInput = document.getElementById("server-filter-pending");
        var attachmentInput = document.getElementById("server-filter-attachment");
        return {
            P_REFERENCIA: referenceFromMonthInput(monthInput ? monthInput.value : ""),
            P_SOMENTE_PENDENTES: pendingInput && pendingInput.checked ? "S" : "N",
            P_POSSUI_ANEXO: attachmentInput && attachmentInput.checked ? "S" : "N"
        };
    }

    function reloadWithServerFilters(values) {
        launchNuapuracao = "";
        var resolved = resolveServerFilterValues(values || {});
        saveUserPreferences(resolved);
        setServerFilterQueryInSession(resolved);
        tryUpdateLocationServerParams(resolved);
        syncServerFilterControlsFromQuery(getServerFilterQuery());
        saveClientFilterState();
        refreshGridFromServer();
    }

    function saveClientFilterState() {
        var search = document.getElementById("filter-text");
        var field = document.getElementById("filter-field");
        syncColumnFiltersFromDom();
        try {
            window.sessionStorage.setItem(CLIENT_FILTER_KEY, JSON.stringify({
                search: search ? search.value : "",
                field: field ? field.value : "T",
                page: pageState.page,
                columnFilters: columnFilters,
                columnValueFilters: cloneColumnValueFilters(columnValueFilters)
            }));
        } catch (error) {
            console.warn("[facilita-apuracao] não foi possível guardar filtros locais", error);
        }
        saveUserPreferences();
    }

    function restoreClientFilterState() {
        try {
            var raw = window.sessionStorage.getItem(CLIENT_FILTER_KEY);
            var state = null;
            if (raw) {
                state = JSON.parse(raw);
            } else if (pendingClientPreferences) {
                state = pendingClientPreferences;
            }
            if (!state) {
                return;
            }
            var search = document.getElementById("filter-text");
            var field = document.getElementById("filter-field");
            if (search && state.search != null) {
                search.value = state.search;
            }
            if (field && state.field) {
                field.value = state.field;
            }
            if (state.page) {
                pageState.page = Math.max(1, parseInt(state.page, 10) || 1);
            }
            if (state.columnFilters && typeof state.columnFilters === "object") {
                columnFilters = state.columnFilters;
                restoreColumnFilterInputs();
            }
            if (state.columnValueFilters && typeof state.columnValueFilters === "object") {
                columnValueFilters = normalizeColumnValueFilters(state.columnValueFilters);
            }
        } catch (error) {
            console.warn("[facilita-apuracao] filtros locais inválidos", error);
        }
    }

    function refreshGridFromServer(selectedNuapuracao, options) {
        var requestId = ++gridRefreshSequence;
        if (!options || !options.skipPreferenceSave) {
            saveClientFilterState();
        }
        setLoading(true);
        var base = window.FACILITA_APURACAO_BASE || "";
        var url = base + "/dados.jsp" + withLaunchNuapuracao(getServerFilterQuery());
        fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                return response.text();
            })
            .then(function (html) {
                if (requestId !== gridRefreshSequence) {
                    return;
                }
                var documentResponse = new DOMParser().parseFromString(html, "text/html");
                var newContainer = documentResponse.getElementById("data-container");
                var currentContainer = document.getElementById("data-container");
                if (!newContainer || !currentContainer) {
                    throw new Error("data-container ausente na resposta");
                }
                currentContainer.innerHTML = newContainer.innerHTML;
                rows = readRows();
                restoreClientFilterState();
                applyFilters(true);
                var targetId = selectedNuapuracao || (selectedRow && selectedRow.nuapuracao) || "";
                if (targetId) {
                    var match = filteredRows.find(function (row) {
                        return row.nuapuracao === targetId;
                    });
                    if (match) {
                        selectRow(match);
                    } else {
                        selectedRow = null;
                        clearDetailSelection();
                        document.dispatchEvent(new CustomEvent("facilita-apuracao:cleared"));
                    }
                }
            })
            .catch(function (error) {
                if (requestId !== gridRefreshSequence) {
                    return;
                }
                showError("Não foi possível atualizar a lista.");
                console.error("[facilita-apuracao] atualização da grade", error);
            })
            .finally(function () {
                if (requestId === gridRefreshSequence) {
                    setLoading(false);
                }
            });
    }

    function matchesSearchToken(value, query) {
        return String(value).toLowerCase().indexOf(query) !== -1;
    }

    function dateSearchVariants(isoValue) {
        if (!isoValue) {
            return [];
        }
        var iso = String(isoValue).trim();
        var variants = [iso];
        var br = formatDate(iso);
        if (br !== "—") {
            variants.push(br);
        }
        return variants;
    }

    function columnFilterSearchValues(row, column) {
        var values = [];
        if (column.kind === "estado") {
            values.push(row.confirmado === "S" ? "Confirmada" : "Pendente");
            values.push(row.confirmado === "S" ? "confirmada" : "pendente");
            return values;
        }
        if (column.kind === "flag") {
            values.push(row[column.id] === "S" ? "Sim" : "Não");
            values.push(row[column.id] === "S" ? "sim" : "nao");
            values.push(row[column.id] || "");
            return values;
        }
        var formatted = formatColumnValue(column, row);
        if (formatted && formatted !== "—") {
            values.push(formatted);
        }
        var raw = row[column.id];
        if (raw != null && raw !== "") {
            values.push(String(raw));
        }
        if (column.kind === "date") {
            values = values.concat(dateSearchVariants(row[column.id]));
        }
        if (column.kind === "money") {
            values.push(numberFormat.format(row[column.id] || 0));
        }
        return values;
    }

    function rowMatchesColumnFilters(row, exceptColumnId) {
        var keys = Object.keys(columnFilters);
        if (!keys.length) {
            return true;
        }
        for (var i = 0; i < keys.length; i++) {
            var columnId = keys[i];
            var query = String(columnFilters[columnId] || "").trim().toLowerCase();
            if (!query || columnId === exceptColumnId) {
                continue;
            }
            var column = columnById(columnId);
            if (!column || !visibleColumns[columnId]) {
                continue;
            }
            var matches = columnFilterSearchValues(row, column).some(function (value) {
                return matchesSearchToken(value, query);
            });
            if (!matches) {
                return false;
            }
        }
        return true;
    }

    function rowMatchesColumnValueFilters(row, exceptColumnId) {
        var keys = Object.keys(columnValueFilters);
        var index;
        for (index = 0; index < keys.length; index += 1) {
            var columnId = keys[index];
            var column = columnById(columnId);
            if (columnId === exceptColumnId || !column || !visibleColumns[columnId]) {
                continue;
            }
            if (!columnValueFilterAccepts(columnValueFilters[columnId], formatColumnValue(column, row))) {
                return false;
            }
        }
        return true;
    }

    function searchableValues(row, selectedField) {
        var fields = {
            NUAPURACAO: [row.nuapuracao],
            CODCONTA: [row.codconta],
            NUMCONTRATO: [row.numcontrato],
            NOMECLIENTE: [row.nomeCliente],
            RAZAOCLIENTE: [row.razaoCliente],
            NOMETITULAR: [row.nomeTitular],
            NOMEOPERADORA: [row.nomeOperadora],
            NOMECONTAOPERADORA: [row.nomeContaOperadora],
            APELIDOVEND: [row.apelidoVend],
            CONSULTOR: [row.consultor],
            CONSULTORREL: [row.consultorRel],
            CLIENTE: [row.cliente],
            OPERADORA: [row.operadora],
            TITULARIDADE: [row.titularidade],
            NUNOTA: [row.nunota],
            VALOR: [numberFormat.format(row.valor)],
            DTVENC: dateSearchVariants(row.dtvenc),
            REFERENCIA: dateSearchVariants(row.referencia)
        };

        if (selectedField !== "T" && fields[selectedField]) {
            return fields[selectedField];
        }
        return [
            row.nuapuracao,
            row.codconta,
            row.numcontrato,
            row.nomeCliente,
            row.razaoCliente,
            row.consultor,
            row.consultorRel,
            row.nunota,
            numberFormat.format(row.valor)
        ].concat(dateSearchVariants(row.dtvenc)).concat(dateSearchVariants(row.referencia));
    }

    function render() {
        renderGrid();
        renderCounters();
        updateSortIndicators();
        syncColumnValueFilterIndicators();
    }

    function renderGrid() {
        var body = document.getElementById("grid-apuracoes-body");
        var empty = document.getElementById("grid-empty");
        if (!body) {
            return;
        }

        body.textContent = "";
        clampPage();
        getPageRows().forEach(function (row) {
            var tr = document.createElement("tr");
            tr.tabIndex = 0;
            tr.setAttribute("role", "button");
            tr.setAttribute("aria-label", "Selecionar apuração " + row.nuapuracao);
            tr.setAttribute("aria-selected", String(isSelected(row)));
            tr.className = isSelected(row) ? "is-selected" : "";
            tr.addEventListener("mousedown", function (event) {
                if (event.button !== 0) {
                    return;
                }
                gridPointer = { x: event.clientX, y: event.clientY };
            });
            tr.addEventListener("click", function (event) {
                if (gridClickDragged(event)) {
                    return;
                }
                var columnCell = gridCellFromEvent(event);
                if (columnCell) {
                    activeCell = {
                        nuapuracao: row.nuapuracao,
                        columnId: columnCell.getAttribute("data-column")
                    };
                }
                if (selectedRow && selectedRow.nuapuracao === row.nuapuracao) {
                    markActiveCell();
                    return;
                }
                requestSelectRow(row);
            });
            tr.addEventListener("dblclick", function () {
                requestSelectRow(row, function () {
                    openTask(row);
                });
            });
            tr.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    requestSelectRow(row);
                }
            });

            orderedColumns().forEach(function (column) {
                var cell = column.kind === "estado" ? statusCell(row) : textCell(formatColumnValue(column, row));
                if (column.kind === "money") {
                    cell.className = "num";
                }
                cell.setAttribute("data-column", column.id);
                if (activeCell && activeCell.nuapuracao === row.nuapuracao && activeCell.columnId === column.id) {
                    cell.classList.add("is-active");
                }
                if (cell.textContent && cell.textContent !== "—") {
                    cell.title = cell.textContent;
                }
                tr.appendChild(cell);
            });
            body.appendChild(tr);
        });
        applyColumnVisibility();
        ensureColumnWidths();
        applyPinnedColumn();

        if (empty) {
            empty.hidden = filteredRows.length !== 0;
        }
        updatePaginationControls();
    }

    function renderCounters() {
        setText("row-count", String(filteredRows.length));
        setText("pending-count", String(filteredRows.filter(function (row) {
            return row.confirmado !== "S";
        }).length));
        setText("attachment-count", String(filteredRows.filter(function (row) {
            return row.possuiAnexo === "S";
        }).length));
    }

    function gridClickDragged(event) {
        if (!gridPointer) {
            return false;
        }
        return Math.abs(event.clientX - gridPointer.x) > 4 || Math.abs(event.clientY - gridPointer.y) > 4;
    }

    function gridCellFromEvent(event) {
        var node = event.target;
        while (node && node !== event.currentTarget) {
            if (node.getAttribute && node.getAttribute("data-column")) {
                return node;
            }
            node = node.parentNode;
        }
        return null;
    }

    function markActiveCell() {
        var current = document.querySelectorAll("#grid-apuracoes tbody td.is-active");
        Array.prototype.forEach.call(current, function (cell) {
            cell.classList.remove("is-active");
        });
        if (!activeCell) {
            return;
        }
        var row = document.querySelector("#grid-apuracoes tbody tr.is-selected");
        if (!row) {
            return;
        }
        var cell = row.querySelector('td[data-column="' + activeCell.columnId + '"]');
        if (cell) {
            cell.classList.add("is-active");
        }
    }

    function bindGridCellCopy() {
        document.addEventListener("keydown", function (event) {
            var copyKey = event.code === "KeyC" || event.key === "c" || event.key === "C";
            if (!copyKey || !(event.ctrlKey || event.metaKey) || event.altKey) {
                return;
            }
            if (isTypingTarget(event.target) || hasTextSelection()) {
                return;
            }
            var cell = document.querySelector("#grid-apuracoes tbody td.is-active");
            if (!cell) {
                return;
            }
            var text = String(cell.textContent || "").trim();
            if (!text || text === "—") {
                return;
            }
            event.preventDefault();
            copyTextToClipboard(text).then(function () {
                setGridCopyStatus("Célula copiada");
            }).catch(function () {
                setGridCopyStatus("Não foi possível copiar a célula");
            });
        });
    }

    function isTypingTarget(target) {
        if (!target || !target.tagName) {
            return false;
        }
        var tag = target.tagName;
        return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    }

    function hasTextSelection() {
        var selection = window.getSelection ? window.getSelection() : null;
        return !!(selection && !selection.isCollapsed && String(selection.toString() || "").trim());
    }

    function setGridCopyStatus(message) {
        var status = document.getElementById("grid-copy-status");
        if (!status) {
            status = document.createElement("span");
            status.id = "grid-copy-status";
            status.className = "visually-hidden";
            status.setAttribute("aria-live", "polite");
            status.setAttribute("aria-atomic", "true");
            document.body.appendChild(status);
        }
        status.textContent = message;
        window.setTimeout(function () {
            if (status.textContent === message) {
                status.textContent = "";
            }
        }, 2000);
    }

    function selectRow(row) {
        selectedRow = row;
        renderGrid();
        document.dispatchEvent(new CustomEvent("facilita-apuracao:selected", {
            detail: row
        }));
    }

    function requestSelectRow(row, afterSelect) {
        if (!row) {
            return;
        }
        if (selectedRow && selectedRow.nuapuracao === row.nuapuracao) {
            if (afterSelect) {
                afterSelect();
            }
            return;
        }
        if (editDraftDirty()) {
            openDiscardDraftDialog(row, afterSelect);
            return;
        }
        selectRow(row);
        if (afterSelect) {
            afterSelect();
        }
    }

    function editDraftDirty() {
        if (!editBaseline) {
            return false;
        }
        var dateInput = document.getElementById("edit-dtvenc");
        var valorInput = document.getElementById("edit-valor");
        if (!dateInput || !valorInput) {
            return false;
        }
        if (String(dateInput.value || "") !== editBaseline.dtvenc) {
            return true;
        }
        return editValorChanged(String(valorInput.value || "").trim(), {
            valorRaw: editBaseline.valor,
            valor: null
        });
    }

    function syncEditDraftHint() {
        var hint = document.getElementById("edit-draft-hint");
        if (!hint) {
            return;
        }
        hint.hidden = !editDraftDirty();
    }

    function captureEditBaseline(detail) {
        editBaseline = detail ? {
            nuapuracao: detail.nuapuracao,
            dtvenc: detail.dtvenc || "",
            valor: formatValorForInput(detail)
        } : null;
        syncEditDraftHint();
    }

    function setAttachmentStatus(message) {
        var status = document.getElementById("attachment-status");
        if (!status) {
            return;
        }
        status.hidden = !message;
        status.textContent = message || "";
    }

    function focusEditDraftField() {
        var valorDirty = editBaseline && editValorChanged(getInputValue("edit-valor"), {
            valorRaw: editBaseline.valor,
            valor: null
        });
        var field = document.getElementById(valorDirty ? "edit-valor" : "edit-dtvenc");
        if (field) {
            field.focus();
        }
    }

    function openDiscardDraftDialog(row, afterSelect) {
        var dialog = document.getElementById("discard-draft-dialog");
        var cancel = document.getElementById("discard-draft-cancel");
        if (!dialog || !cancel) {
            selectRow(row);
            if (afterSelect) {
                afterSelect();
            }
            return;
        }
        pendingRowSelection = {
            row: row,
            afterSelect: afterSelect || null
        };
        dialog.hidden = false;
        cancel.focus();
    }

    function closeDiscardDraftDialog(confirmed) {
        var dialog = document.getElementById("discard-draft-dialog");
        var pending = pendingRowSelection;
        pendingRowSelection = null;
        if (dialog) {
            dialog.hidden = true;
        }
        if (!pending) {
            return;
        }
        if (confirmed) {
            selectRow(pending.row);
            if (pending.afterSelect) {
                pending.afterSelect();
            }
            return;
        }
        focusEditDraftField();
    }

    function bindDiscardDraftDialog() {
        var dialog = document.getElementById("discard-draft-dialog");
        var cancel = document.getElementById("discard-draft-cancel");
        var confirm = document.getElementById("discard-draft-confirm");
        if (!dialog || !cancel || !confirm) {
            return;
        }
        cancel.addEventListener("click", function () {
            closeDiscardDraftDialog(false);
        });
        confirm.addEventListener("click", function () {
            closeDiscardDraftDialog(true);
        });
        dialog.addEventListener("click", function (event) {
            if (event.target === dialog) {
                closeDiscardDraftDialog(false);
            }
        });
        dialog.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeDiscardDraftDialog(false);
                return;
            }
            if (event.key !== "Tab") {
                return;
            }
            var buttons = [cancel, confirm];
            var index = buttons.indexOf(document.activeElement);
            event.preventDefault();
            if (index < 0) {
                cancel.focus();
                return;
            }
            var next = event.shiftKey ? (index + buttons.length - 1) % buttons.length : (index + 1) % buttons.length;
            buttons[next].focus();
        });
    }

    function loadDetail(row) {
        var sequence = ++detailRequestSequence;
        var panel = document.getElementById("detail-panel");
        var empty = document.getElementById("detail-empty");
        if (!panel || !empty) {
            return;
        }
        selectedDetail = null;
        empty.hidden = true;
        panel.hidden = false;
        setText("detail-title", "Apuração " + row.nuapuracao);
        setText("detail-state", "Carregando");
        clearAccess();
        setDetailActions(null);
        clearDetailMessage();
        setAttachmentStatus("");

        var base = window.FACILITA_APURACAO_BASE || "";
        var url = base + "/detalhe_payload.jsp?nuapuracao=" + encodeURIComponent(row.nuapuracao);
        fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                return response.text();
            })
            .then(function (html) {
                if (sequence !== detailRequestSequence) {
                    return;
                }
                var documentResponse = new DOMParser().parseFromString(html, "text/html");
                var detailElement = documentResponse.querySelector(".detail-row");
                if (!detailElement) {
                    throw new Error("Apuração não encontrada");
                }
                selectedDetail = readDetail(detailElement);
                renderDetail(selectedDetail);
            })
            .catch(function (error) {
                if (sequence !== detailRequestSequence) {
                    return;
                }
                setText("detail-state", "Indisponível");
                setDetailMessage("A consulta do detalhe falhou. Código: FA-D" + Date.now());
                console.error("[facilita-apuracao] detalhe", error);
            });
    }

    function clearDetailSelection() {
        detailRequestSequence += 1;
        closeAttachmentMetadataDialog();
        selectedDetail = null;
        var panel = document.getElementById("detail-panel");
        var empty = document.getElementById("detail-empty");
        if (panel) {
            panel.hidden = true;
        }
        if (empty) {
            empty.hidden = false;
        }
        clearAccess();
        editBaseline = null;
        syncEditDraftHint();
        setAttachmentStatus("");
    }

    function clearAccess() {
        var access = document.getElementById("access-body");
        if (access) {
            access.textContent = "";
        }
    }

    function readDetail(element) {
        var data = element.dataset;
        return {
            nuapuracao: data.nuapuracao || "",
            codconta: data.codconta || "",
            numcontrato: data.numcontrato || "",
            nunota: data.nunota || "",
            sequenciacon: data.sequenciacon || "",
            referencia: data.referencia || "",
            referenciaadiada: data.referenciaadiada || "",
            dtvenc: data.dtvenc || "",
            valorRaw: data.valor != null ? String(data.valor).trim() : "",
            valor: data.valor != null && String(data.valor).trim() !== "" ? parseNumber(data.valor) : null,
            valorref: parseNumber(data.valorref),
            confirmado: flag(data.confirmado),
            auditoriafinalizada: flag(data.auditoriafinalizada),
            emailenviado: flag(data.emailenviado),
            faturamentoliberado: flag(data.faturamentoliberado),
            idinstprn: data.idinstprn || "",
            nufila: data.nufila || "",
            plano: data.plano || "",
            adDhalter: data.adDhalter || "",
            possuiAnexo: flag(data.possuiAnexo),
            acessoLogin: data.acessoLogin || "",
            acessoSenha: data.acessoSenha || "",
            acessoCpf: data.acessoCpf || "",
            acessoCnpj: data.acessoCnpj || "",
            acessoEmail: data.acessoEmail || "",
            acessoLinha: data.acessoLinha || ""
        };
    }

    function renderDetail(detail) {
        renderAccess(detail);
        setInputValue("edit-dtvenc", detail.dtvenc);
        setInputValue("edit-valor", formatValorForInput(detail));
        captureEditBaseline(detail);
        setText("detail-state", detail.confirmado === "S" ? "Confirmada" : "Pendente");
        setDetailActions(detail);
    }

    function renderAccess(detail) {
        var body = document.getElementById("access-body");
        if (!body) {
            return;
        }
        body.textContent = "";
        [
            ["Login", detail.acessoLogin],
            ["CPF", detail.acessoCpf],
            ["E-mail", detail.acessoEmail],
            ["CNPJ", detail.acessoCnpj],
            ["Linha gestora", detail.acessoLinha]
        ].forEach(function (entry) {
            appendDetailItem(body, entry[0], entry[1] || "não definido");
        });
        appendSecretItem(body, detail.acessoSenha || "");
    }

    function appendDetailItem(body, labelText, valueText) {
        var item = document.createElement("div");
        var label = document.createElement("span");
        var value = document.createElement("strong");
        item.className = "detail-grid__item";
        label.className = "detail-grid__label";
        value.className = "detail-grid__value";
        label.textContent = labelText;
        value.textContent = valueText || "—";
        item.appendChild(label);
        item.appendChild(value);
        body.appendChild(item);
    }

    function copyTextToClipboard(text) {
        if (!text) {
            return Promise.reject(new Error("empty"));
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            var textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.left = "-9999px";
            document.body.appendChild(textarea);
            textarea.select();
            try {
                var ok = document.execCommand("copy");
                document.body.removeChild(textarea);
                if (ok) {
                    resolve();
                } else {
                    reject(new Error("copy failed"));
                }
            } catch (error) {
                document.body.removeChild(textarea);
                reject(error);
            }
        });
    }

    function appendSecretItem(body, senha) {
        var item = document.createElement("div");
        var label = document.createElement("span");
        var row = document.createElement("div");
        var value = document.createElement("strong");
        var button = document.createElement("button");
        var copyLabel = "Copiar senha";
        item.className = "detail-grid__item";
        label.className = "detail-grid__label";
        row.className = "access-secret";
        value.className = "detail-grid__value access-secret__value";
        label.textContent = "Senha";
        value.textContent = senha || "não definido";
        button.type = "button";
        button.className = "btn btn--quiet btn--copy";
        button.hidden = !senha;
        button.setAttribute("aria-label", copyLabel);
        button.title = copyLabel;
        button.innerHTML = "<svg aria-hidden=\"true\" class=\"btn--copy__icon\" width=\"14\" height=\"14\" viewBox=\"0 0 16 16\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M5.5 3.5h7a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 12V5a1.5 1.5 0 0 1 1.5-1.5Z\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M3 6.5h-.5A1.5 1.5 0 0 1 1 5V2.5A1.5 1.5 0 0 1 2.5 1H5a1.5 1.5 0 0 1 1.5 1.5V3\" stroke=\"currentColor\" stroke-width=\"1.25\"/></svg>";
        var copyStatus = document.createElement("span");
        copyStatus.className = "visually-hidden";
        copyStatus.setAttribute("aria-live", "polite");
        copyStatus.setAttribute("aria-atomic", "true");
        button.addEventListener("click", function () {
            copyTextToClipboard(senha).then(function () {
                button.setAttribute("aria-label", "Senha copiada");
                button.title = "Senha copiada";
                copyStatus.textContent = "Senha copiada";
                window.setTimeout(function () {
                    button.setAttribute("aria-label", copyLabel);
                    button.title = copyLabel;
                    copyStatus.textContent = "";
                }, 2000);
            }).catch(function (error) {
                copyStatus.textContent = "Não foi possível copiar a senha";
                console.warn("[facilita-apuracao] copiar senha", error);
            });
        });
        row.appendChild(value);
        row.appendChild(button);
        row.appendChild(copyStatus);
        item.appendChild(label);
        item.appendChild(row);
        body.appendChild(item);
    }

    function setDetailActions(detail) {
        var task = document.getElementById("btn-open-task");
        var attachment = document.getElementById("btn-view-attachment");
        var confirm = document.getElementById("btn-confirm");
        var save = document.getElementById("btn-save-edit");
        var upload = document.getElementById("btn-upload-attachment");
        if (task) {
            task.disabled = !detail || !detail.idinstprn;
            task.title = detail && detail.idinstprn ? "Consultar tarefa pendente" : "Sem processo de workflow";
            task.onclick = function () {
                openTask(detail);
            };
        }
        if (attachment) {
            attachment.disabled = !detail || detail.possuiAnexo !== "S";
            attachment.onclick = function () {
                viewSelectedAttachments();
            };
        }
        var metadata = document.getElementById("btn-attachment-metadata");
        if (metadata) {
            metadata.disabled = !detail || detail.possuiAnexo !== "S";
            metadata.onclick = function () {
                openAttachmentMetadataDialog();
            };
        }
        if (confirm) {
            confirm.disabled = !detail;
            confirm.textContent = detail && detail.confirmado === "S" ? "Solicitar nova auditoria" : "Confirmar";
            confirm.title = detail && detail.confirmado === "S" ? "Solicitar nova auditoria" : "Confirmar apuração";
            confirm.onclick = function () {
                confirmSelectedApuracao();
            };
        }
        if (save) {
            save.disabled = !detail;
        }
        if (upload) {
            upload.disabled = !detail;
        }
        keepDueDateEditable(detail);
    }

    function keepDueDateEditable(detail) {
        var dueDate = document.getElementById("edit-dtvenc");
        if (!dueDate || !detail) {
            return;
        }
        dueDate.disabled = false;
        dueDate.readOnly = false;
        dueDate.removeAttribute("min");
        dueDate.removeAttribute("max");
    }

    function resolveFacadeServiceName(operation) {
        if (facadeConfig.servicePrefix) {
            return facadeConfig.servicePrefix + "." + operation;
        }
        return facadeModuleName + "@" + facadeServiceName + "." + operation;
    }

    function resolveFacadeServiceUrl(serviceName) {
        if (facadeConfig.servicePrefix) {
            return window.location.origin + "/mge/service.sbr?serviceName="
                + encodeURIComponent(serviceName) + "&outputType=json";
        }
        return window.location.origin + facadeServicePath + "?serviceName="
            + encodeURIComponent(serviceName) + "&outputType=json";
    }

    function chamarServicoMge(serviceName, requestBody, fallbackMessage) {
        return fetch(window.location.origin + "/mge/service.sbr?serviceName=" + serviceName + "&outputType=json", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json;charset=UTF-8", Accept: "application/json" },
            body: JSON.stringify({ serviceName: serviceName, requestBody: requestBody })
        }).then(function (response) {
            return response.text().then(function (text) {
                if (text && /^\s*</.test(text)) {
                    throw createFacadeError(
                        "Resposta não é JSON (sessão expirada ou serviço indisponível).",
                        "INTEGRATION"
                    );
                }
                var data;
                try {
                    data = text ? JSON.parse(text) : {};
                } catch (error) {
                    throw createFacadeError("O serviço retornou uma resposta inválida.", "INTEGRATION");
                }
                var status = String(data.status);
                if (status !== "1" && status !== "2") {
                    throw createFacadeError(
                        data.statusMessage || fallbackMessage || "Não foi possível associar o anexo.",
                        "INTEGRATION"
                    );
                }
                return data;
            });
        });
    }

    function acionarBotaoJava(dados, idBotao, linha) {
        var parametros = Object.keys(dados).map(function (chave) {
            return {
                type: "S",
                paramName: chave,
                $: dados[chave] == null ? "" : String(dados[chave])
            };
        });
        var campos = [];
        if (linha) {
            Object.keys(linha).forEach(function (chave) {
                if (linha[chave] != null && linha[chave] !== "") {
                    campos.push({ fieldName: chave, $: String(linha[chave]) });
                }
            });
        }
        var javaCall = {
            actionID: idBotao,
            params: { param: parametros }
        };
        if (campos.length) {
            javaCall.rows = { row: { field: campos } };
        }
        var serviceName = "ActionButtonsSP.executeJava";
        var requestBody = { javaCall: javaCall };
        if (window.ServiceProxy && typeof window.ServiceProxy.callService === "function") {
            return new Promise(function (resolve, reject) {
                window.ServiceProxy.callService(serviceName, requestBody).then(function (response) {
                    try {
                        var data = response && response.responseBody ? response : { status: "1", statusMessage: response };
                        var status = String(data.status == null ? "1" : data.status);
                        var mensagem = data.statusMessage || (response && response.statusMessage) || "";
                        if (!mensagem && response && response.responseBody) {
                            mensagem = response.responseBody.statusMessage || response.responseBody.$ || "";
                        }
                        if (status !== "1" && status !== "2") {
                            throw createFacadeError(
                                data.statusMessage || "Não foi possível executar o botão de ação.",
                                "INTEGRATION"
                            );
                        }
                        resolve(mensagem || "Valor e vencimento atualizados.");
                    } catch (error) {
                        reject(error);
                    }
                }, function (error) {
                    var mensagem = error && (error.statusMessage || error.message) || "Não foi possível executar o botão de ação.";
                    reject(createFacadeError(mensagem, "INTEGRATION"));
                });
            });
        }
        return fetch(window.location.origin + "/mge/service.sbr?serviceName=" + serviceName + "&outputType=json", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json;charset=UTF-8", Accept: "application/json" },
            body: JSON.stringify({
                serviceName: serviceName,
                requestBody: requestBody
            })
        }).then(function (response) {
            return response.text().then(function (text) {
                if (text && /^\s*</.test(text)) {
                    throw createFacadeError(
                        "Resposta não é JSON (sessão expirada ou serviço indisponível).",
                        "INTEGRATION"
                    );
                }
                var data;
                try {
                    data = text ? JSON.parse(text) : {};
                } catch (error) {
                    throw createFacadeError("O botão de ação retornou uma resposta inválida.", "INTEGRATION");
                }
                var status = String(data.status);
                var mensagem = data.statusMessage || "Valor e vencimento atualizados.";
                if (status !== "1" && status !== "2") {
                    throw createFacadeError(
                        data.statusMessage || "Não foi possível salvar as alterações.",
                        "INTEGRATION"
                    );
                }
                return mensagem;
            });
        });
    }

    function callFacade(operation, payload) {
        var serviceName = resolveFacadeServiceName(operation);
        var requestBody = { request: payload || {} };
        if (window.ServiceProxy && typeof window.ServiceProxy.callService === "function") {
            return new Promise(function (resolve, reject) {
                window.ServiceProxy.callService(serviceName, requestBody).then(function (response) {
                    try {
                        resolve(readFacadeResponse(response));
                    } catch (error) {
                        reject(error);
                    }
                }, reject);
            });
        }

        var url = resolveFacadeServiceUrl(serviceName);
        return fetch(url, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json;charset=UTF-8", Accept: "application/json" },
            body: JSON.stringify({ serviceName: serviceName, requestBody: requestBody })
        }).then(function (response) {
            return response.text().then(function (text) {
                if (text && /^\s*</.test(text)) {
                    throw createFacadeError(
                        "Resposta não é JSON (sessão expirada ou serviço indisponível).",
                        "INTEGRATION"
                    );
                }
                var data;
                try {
                    data = text ? JSON.parse(text) : {};
                } catch (error) {
                    throw createFacadeError("A fachada retornou uma resposta inválida.", "INTEGRATION");
                }
                if (!response.ok) {
                    throw createFacadeError("Não foi possível concluir a operação.", "INTEGRATION", data.correlationId);
                }
                return readFacadeResponse(data);
            });
        });
    }

    function readFacadeResponse(response) {
        var data = response || {};
        if (data.status !== undefined && String(data.status) !== "1") {
            throw createFacadeError(data.statusMessage || "A fachada recusou a operação.", "INTEGRATION", data.correlationId);
        }
        var body = data.responseBody !== undefined ? data.responseBody : data;
        if (body && body.ok === false) {
            throw createFacadeError(body.error && body.error.message || "A operação foi recusada.", body.error && body.error.code, body.correlationId);
        }
        if (body && body.ok === true) {
            return body.data;
        }
        if (body && body.data !== undefined && body.error === null) {
            return body.data;
        }
        return body && body.response !== undefined ? body.response : body;
    }

    function observedEditionVersion(detail) {
        if (!detail) {
            return null;
        }
        if (detail.adDhalter) {
            return detail.adDhalter;
        }
        var valueToken = detail.valor == null || !isFinite(detail.valor) ? "" : String(detail.valor);
        var dueToken = detail.dtvenc || "";
        return valueToken + "|" + dueToken;
    }

    function createFacadeError(message, code, correlationId) {
        var error = new Error(message || "Falha na fachada transacional.");
        error.code = code || "INTERNAL";
        error.correlationId = correlationId || "FA-" + Date.now();
        return error;
    }

    function updateSelectedApuracao() {
        if (!selectedDetail) {
            return;
        }
        var date = getInputValue("edit-dtvenc");
        var valorParsed = parseEditValorInput(getInputValue("edit-valor"));
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            setDetailMessage("Informe um vencimento válido.");
            return;
        }
        if (!valorParsed.empty && valorParsed.invalid) {
            setDetailMessage("Informe um valor maior ou igual a zero.");
            return;
        }
        if (!valorParsed.empty && valorParsed.value < 0) {
            setDetailMessage("Informe um valor maior ou igual a zero.");
            return;
        }
        var valorInput = getInputValue("edit-valor");
        var valorChanged = editValorChanged(valorInput, selectedDetail);
        if (!valorChanged && !date) {
            setDetailMessage("Informe o valor ou o vencimento.");
            return;
        }
        var idBotao = Number(facadeConfig.atualizarBotaoId);
        if (!idBotao) {
            setDetailMessage("O botão de ação de valor e vencimento ainda não está configurado.");
            return;
        }
        var requestId = ++actionRequestSequence;
        var payload = {
            NUAPURACAO: String(selectedDetail.nuapuracao)
        };
        if (valorChanged) {
            if (valorParsed.empty) {
                payload.VALOR = "";
                payload.LIMPARVALOR = "S";
            } else {
                payload.VALOR = valorParsed.text;
            }
        }
        /* DTVENC segue em qualquer estado: Pendente, Confirmada, auditoria, faturamento ou e-mail. */
        if (date) {
            payload.DTVENC = date;
        }
        setActionBusy(true, "Salvando alterações…");
        acionarBotaoJava(payload, idBotao).then(function (mensagem) {
            if (requestId !== actionRequestSequence) {
                return;
            }
            clearDetailMessage();
            showSuccessDialog(mensagem);
        }).catch(function (error) {
            if (requestId === actionRequestSequence) {
                showActionError(error, "Não foi possível salvar as alterações.");
            }
        }).finally(function () {
            setActionBusy(false);
        });
    }

    function confirmSelectedApuracao() {
        if (!selectedDetail) {
            return;
        }
        var operation = selectedDetail.confirmado === "S" ? "solicitarNovaAuditoria" : "confirmar";
        var message = selectedDetail.confirmado === "S"
            ? "Solicitar nova auditoria para esta apuração?"
            : "Confirmar esta apuração?";
        if (!window.confirm(message)) {
            return;
        }
        var idBotao = Number(facadeConfig.confirmarBotaoId);
        if (!idBotao) {
            setDetailMessage("O botão de confirmar ainda não está configurado.");
            return;
        }
        var requestId = ++actionRequestSequence;
        setActionBusy(true, "Processando operação…");
        acionarBotaoJava({
            NUAPURACAO: String(selectedDetail.nuapuracao)
        }, idBotao, {
            NUAPURACAO: String(selectedDetail.nuapuracao)
        }).then(function (mensagem) {
            if (requestId !== actionRequestSequence) {
                return;
            }
            clearDetailMessage();
            showSuccessDialog(mensagem, selectedDetail.confirmado === "S"
                ? "Nova auditoria solicitada"
                : "Apuração confirmada");
        }).catch(function (error) {
            if (requestId === actionRequestSequence) {
                showActionError(error, "Não foi possível concluir a operação.");
            }
        }).finally(function () {
            setActionBusy(false);
        });
    }

    function uploadSelectedAttachment() {
        if (!selectedDetail) {
            return;
        }
        var fileInput = document.getElementById("attachment-file");
        var typeInput = document.getElementById("attachment-type");
        var file = fileInput && fileInput.files ? fileInput.files[0] : null;
        var type = typeInput ? typeInput.value : "";
        if (!file) {
            setDetailMessage("Selecione um arquivo antes de enviar.");
            return;
        }
        if (!type) {
            setDetailMessage("Selecione o tipo do anexo antes de enviar.");
            return;
        }
        var sessionKey = "ANEXO_SISTEMA_bhApuracao_" + selectedDetail.nuapuracao;
        var formData = new FormData();
        formData.append("arquivo", file, file.name || "anexo");
        setActionBusy(true, "Enviando anexo…");
        fetch(window.location.origin + "/mge/sessionUpload.mge?sessionkey=" + encodeURIComponent(sessionKey) + "&fitem=S&salvar=S&useCache=N", {
            method: "POST",
            credentials: "same-origin",
            body: formData
        }).then(function (response) {
            if (!response.ok) {
                throw createFacadeError("O upload do arquivo foi recusado.", "INTEGRATION");
            }
            return chamarServicoMge("AnexoSistemaSP.salvar", {
                params: {
                    pkEntity: String(selectedDetail.nuapuracao),
                    keySession: sessionKey,
                    nameEntity: "bhApuracao",
                    description: type,
                    keyAttach: "",
                    typeAcess: "ALL",
                    typeApres: "GLO",
                    nuAttach: "",
                    nameAttach: file.name || "anexo",
                    fileSelect: 1,
                    oldFile: file.name || "anexo"
                }
            });
        }).then(function () {
            if (fileInput) {
                fileInput.value = "";
            }
            clearDetailMessage();
            syncPossuiAnexoLocal("S");
            gravarPossuiAnexo("S");
            setAttachmentStatus("Anexo enviado.");
        }).catch(function (error) {
            showActionError(error, "Não foi possível associar o anexo.");
        }).finally(function () {
            setActionBusy(false);
        });
    }

    function fetchAnexoRows(nuapuracao) {
        var base = window.FACILITA_APURACAO_BASE || "";
        var url = base + "/anexos_payload.jsp?nuapuracao=" + encodeURIComponent(nuapuracao);
        return fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                return response.text();
            })
            .then(function (html) {
                if (html && /^\s*</.test(html) && html.toLowerCase().indexOf("<html") >= 0 && html.indexOf("anexos-container") < 0) {
                    throw createFacadeError(
                        "Resposta não é JSON (sessão expirada ou serviço indisponível).",
                        "INTEGRATION"
                    );
                }
                var documentResponse = new DOMParser().parseFromString(html, "text/html");
                var container = documentResponse.getElementById("anexos-container");
                if (!container || container.getAttribute("data-valid-key") === "N") {
                    throw new Error("Consulta de anexos inválida.");
                }
                return readAnexoRows(container);
            });
    }

    function viewSelectedAttachments() {
        if (!selectedDetail || selectedDetail.possuiAnexo !== "S" || !selectedDetail.nuapuracao) {
            return;
        }
        var url = "/facilitatelecom/visualizadorArquivos.facilita?nuApuracao="
            + encodeURIComponent(selectedDetail.nuapuracao);
        var popup = window.open(url, "_blank");
        if (!popup) {
            showErrorDialog("O navegador bloqueou a nova aba. Permita pop-ups deste site e tente de novo.");
        }
    }

    function openAttachmentMetadataDialog() {
        if (!selectedDetail || selectedDetail.possuiAnexo !== "S" || !selectedDetail.nuapuracao) {
            return;
        }
        var dialog = document.getElementById("attachment-metadata-dialog");
        var body = document.getElementById("attachment-metadata-body");
        var subtitle = document.getElementById("attachment-metadata-subtitle");
        var close = document.getElementById("attachment-metadata-close");
        if (!dialog || !body) {
            return;
        }
        var sequence = ++attachmentMetadataSequence;
        attachmentMetadataRows = [];
        attachmentMetadataSelectedNu = "";
        setAttachmentMetadataBusy(false);
        attachmentMetadataLastFocus = document.activeElement;
        setAttachmentMetadataFeedback("", false);
        syncAttachmentRemoveButton();
        if (subtitle) {
            subtitle.textContent = "Apuração " + selectedDetail.nuapuracao;
        }
        body.innerHTML = "<p class=\"attachment-metadata__status\" id=\"attachment-metadata-status\">Carregando…</p>";
        dialog.hidden = false;
        if (close) {
            close.focus();
        }
        fetchAnexoRows(selectedDetail.nuapuracao)
            .then(function (anexos) {
                if (sequence !== attachmentMetadataSequence) {
                    return;
                }
                attachmentMetadataRows = anexos;
                renderAttachmentMetadataTable(attachmentMetadataRows, body);
                if (close) {
                    close.focus();
                }
            })
            .catch(function (error) {
                if (sequence !== attachmentMetadataSequence) {
                    return;
                }
                body.innerHTML = "";
                var message = document.createElement("p");
                message.className = "attachment-metadata__status";
                message.textContent = (error && error.message) || "Não foi possível carregar os dados do anexo.";
                body.appendChild(message);
                var code = document.createElement("p");
                code.className = "attachment-metadata__status";
                code.textContent = "Código: FA-ANX" + Date.now();
                body.appendChild(code);
                console.error("[facilita-apuracao] metadados anexo", error);
                if (close) {
                    close.focus();
                }
            });
    }

    function closeAttachmentMetadataDialog() {
        attachmentMetadataSequence += 1;
        setAttachmentMetadataBusy(false);
        var dialog = document.getElementById("attachment-metadata-dialog");
        if (dialog) {
            dialog.hidden = true;
        }
        if (attachmentMetadataLastFocus && typeof attachmentMetadataLastFocus.focus === "function") {
            attachmentMetadataLastFocus.focus();
        }
        attachmentMetadataLastFocus = null;
    }

    function readAnexoRows(container) {
        return Array.prototype.map.call(container.querySelectorAll(".anexo-row"), function (element) {
            return {
                nuattach: element.getAttribute("data-nuattach") || "",
                tipo: element.getAttribute("data-tipo") || "",
                descricao: element.getAttribute("data-descricao") || "",
                nomeArquivo: element.getAttribute("data-nome-arquivo") || "",
                codusuInc: element.getAttribute("data-codusu-inc") || "",
                nomeUsuInc: element.getAttribute("data-nome-usu-inc") || "",
                dhcad: element.getAttribute("data-dhcad") || "",
                dhalter: element.getAttribute("data-dhalter") || "",
                codusuAlt: element.getAttribute("data-codusu-alt") || "",
                nomeUsuAlt: element.getAttribute("data-nome-usu-alt") || "",
                tipoApres: element.getAttribute("data-tipo-apres") || "",
                tipoAcesso: element.getAttribute("data-tipo-acesso") || "",
                tipoApresOpcao: element.getAttribute("data-tipo-apres-opcao") || "",
                tipoAcessoOpcao: element.getAttribute("data-tipo-acesso-opcao") || "",
                chaveArquivo: element.getAttribute("data-chave-arquivo") || "",
                link: element.getAttribute("data-link") || ""
            };
        });
    }

    function formatAnexoUsuario(codigo, nome) {
        var cod = String(codigo || "").trim();
        var nom = String(nome || "").trim();
        if (cod && nom) {
            return cod + " — " + nom;
        }
        return nom || cod || "—";
    }

    function attachmentColumnById(id) {
        var found = null;
        ATTACHMENT_COLUMNS.forEach(function (column) {
            if (column.id === id) {
                found = column;
            }
        });
        return found;
    }

    function normalizeAttachmentColumnOrder(order) {
        var seen = {};
        var normalized = [];
        (order || []).forEach(function (id) {
            if (!attachmentColumnById(id) || seen[id]) {
                return;
            }
            seen[id] = true;
            normalized.push(id);
        });
        ATTACHMENT_COLUMNS.forEach(function (column) {
            if (!seen[column.id]) {
                normalized.push(column.id);
            }
        });
        return normalized;
    }

    function orderedAttachmentColumns() {
        return normalizeAttachmentColumnOrder(attachmentColumnOrder).map(function (id) {
            return attachmentColumnById(id);
        }).filter(function (column) {
            return !!column;
        });
    }

    function applyAttachmentGridPreferences(grid) {
        if (!grid || !grid.order || !grid.order.length) {
            return;
        }
        attachmentColumnOrder = normalizeAttachmentColumnOrder(grid.order);
    }

    function refreshOpenAttachmentMetadataTable() {
        var dialog = document.getElementById("attachment-metadata-dialog");
        var body = document.getElementById("attachment-metadata-body");
        if (!dialog || dialog.hidden || !body || !attachmentMetadataRows.length) {
            return;
        }
        renderAttachmentMetadataTable(attachmentMetadataRows, body);
    }

    function focusAttachmentColumnHandle(columnId) {
        var body = document.getElementById("attachment-metadata-body");
        if (!body) {
            return;
        }
        var handle = body.querySelector("th[data-attachment-column=\"" + columnId + "\"] .col-drag-handle");
        if (handle) {
            handle.focus();
        }
    }

    function moveAttachmentColumn(dragId, targetId) {
        var order = normalizeAttachmentColumnOrder(attachmentColumnOrder);
        var fromIndex = order.indexOf(dragId);
        var targetIndex = order.indexOf(targetId);
        if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) {
            return;
        }
        var moved = order.splice(fromIndex, 1)[0];
        order.splice(targetIndex, 0, moved);
        attachmentColumnOrder = order;
        saveUserPreferences();
        var body = document.getElementById("attachment-metadata-body");
        if (body) {
            renderAttachmentMetadataTable(attachmentMetadataRows, body);
            focusAttachmentColumnHandle(dragId);
        }
    }

    function clearAttachmentColumnDropTargets() {
        Array.prototype.forEach.call(
            document.querySelectorAll("#attachment-metadata-body th.is-column-drop-target"),
            function (cell) {
                cell.classList.remove("is-column-drop-target");
            }
        );
    }

    function buildAttachmentHeaderCell(column) {
        var th = document.createElement("th");
        var handle = document.createElement("button");
        var label = document.createElement("span");
        th.scope = "col";
        th.setAttribute("data-attachment-column", column.id);
        handle.type = "button";
        handle.className = "col-drag-handle";
        handle.draggable = true;
        handle.disabled = attachmentMetadataBusy;
        handle.setAttribute("aria-label", "Reordenar coluna " + column.label);
        handle.title = "Arraste para reordenar. Com o foco, use as setas esquerda e direita.";
        handle.textContent = "\u2261";
        handle.addEventListener("dragstart", function (event) {
            if (attachmentMetadataBusy) {
                event.preventDefault();
                return;
            }
            attachmentColumnDragState.columnId = column.id;
            event.dataTransfer.setData("text/plain", column.id);
            event.dataTransfer.effectAllowed = "move";
            th.classList.add("is-column-dragging");
        });
        handle.addEventListener("dragend", function () {
            attachmentColumnDragState.columnId = "";
            th.classList.remove("is-column-dragging");
            clearAttachmentColumnDropTargets();
        });
        handle.addEventListener("keydown", function (event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                return;
            }
            event.preventDefault();
            var order = normalizeAttachmentColumnOrder(attachmentColumnOrder);
            var index = order.indexOf(column.id);
            var nextIndex = index + (event.key === "ArrowRight" ? 1 : -1);
            if (index < 0 || nextIndex < 0 || nextIndex >= order.length) {
                return;
            }
            moveAttachmentColumn(column.id, order[nextIndex]);
        });
        th.addEventListener("dragover", function (event) {
            if (!attachmentColumnDragState.columnId || attachmentColumnDragState.columnId === column.id) {
                return;
            }
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            th.classList.add("is-column-drop-target");
        });
        th.addEventListener("dragleave", function (event) {
            if (event.currentTarget.contains(event.relatedTarget)) {
                return;
            }
            th.classList.remove("is-column-drop-target");
        });
        th.addEventListener("drop", function (event) {
            event.preventDefault();
            th.classList.remove("is-column-drop-target");
            var dragId = event.dataTransfer.getData("text/plain") || attachmentColumnDragState.columnId;
            if (!dragId || dragId === column.id) {
                return;
            }
            moveAttachmentColumn(dragId, column.id);
        });
        label.textContent = column.label;
        th.appendChild(handle);
        th.appendChild(label);
        return th;
    }

    function attachmentCellText(anexo, columnId) {
        if (columnId === "tipo") {
            return anexo.tipo || "—";
        }
        if (columnId === "descricao") {
            return anexo.descricao || "—";
        }
        if (columnId === "arquivo") {
            return anexo.nomeArquivo || "—";
        }
        if (columnId === "inclusao") {
            return formatAnexoUsuario(anexo.codusuInc, anexo.nomeUsuInc);
        }
        if (columnId === "criadoEm") {
            return anexo.dhcad || "—";
        }
        if (columnId === "alteradoEm") {
            return anexo.dhalter || "—";
        }
        if (columnId === "alteracao") {
            return formatAnexoUsuario(anexo.codusuAlt, anexo.nomeUsuAlt);
        }
        if (columnId === "visivel") {
            return anexo.tipoApresOpcao || anexo.tipoApres || "—";
        }
        if (columnId === "acesso") {
            return anexo.tipoAcessoOpcao || anexo.tipoAcesso || "—";
        }
        return "—";
    }

    function isHttpLink(value) {
        return /^https?:\/\//i.test(String(value || "").trim());
    }

    function anexoCanDownload(anexo) {
        return !!(anexo && (anexo.chaveArquivo || isHttpLink(anexo.link)));
    }

    function selectAttachmentMetadataRow(nuattach) {
        attachmentMetadataSelectedNu = nuattach || "";
        var body = document.getElementById("attachment-metadata-body");
        if (body) {
            Array.prototype.forEach.call(body.querySelectorAll("tbody tr"), function (row) {
                var selected = row.getAttribute("data-nuattach") === attachmentMetadataSelectedNu;
                row.classList.toggle("is-selected", selected);
                row.setAttribute("aria-selected", selected ? "true" : "false");
            });
        }
        syncAttachmentRemoveButton();
    }

    function syncAttachmentRemoveButton() {
        var remove = document.getElementById("attachment-metadata-remove");
        if (!remove) {
            return;
        }
        remove.disabled = attachmentMetadataBusy || !attachmentMetadataSelectedNu;
    }

    function setAttachmentMetadataFeedback(message, isError) {
        var feedback = document.getElementById("attachment-metadata-feedback");
        if (!feedback) {
            return;
        }
        feedback.textContent = message || "";
        feedback.hidden = !message;
        feedback.className = "attachment-metadata__feedback" + (isError ? " is-error" : "");
        feedback.setAttribute("aria-live", isError ? "assertive" : "polite");
        if (isError) {
            feedback.focus();
        }
    }

    function setAttachmentMetadataBusy(busy) {
        attachmentMetadataBusy = busy;
        var dialog = document.getElementById("attachment-metadata-dialog");
        var panel = dialog ? dialog.querySelector(".attachment-metadata__panel") : null;
        if (panel) {
            panel.setAttribute("aria-busy", busy ? "true" : "false");
        }
        syncAttachmentRemoveButton();
        var body = document.getElementById("attachment-metadata-body");
        if (!body) {
            return;
        }
        Array.prototype.forEach.call(body.querySelectorAll(".attachment-metadata-table__download, .col-drag-handle"), function (control) {
            if (busy) {
                control.disabled = true;
                return;
            }
            if (control.classList.contains("col-drag-handle")) {
                control.disabled = false;
                return;
            }
            var nuattach = control.getAttribute("data-nuattach");
            var anexo = null;
            attachmentMetadataRows.forEach(function (item) {
                if (item.nuattach === nuattach) {
                    anexo = item;
                }
            });
            control.disabled = !anexoCanDownload(anexo);
        });
    }

    function attachmentServiceParams(anexo, nuapuracao) {
        return {
            nuAttach: anexo.nuattach,
            pkEntity: String(nuapuracao || (selectedDetail && selectedDetail.nuapuracao) || ""),
            nameEntity: "bhApuracao",
            nameAttach: anexo.nomeArquivo || "",
            keyAttach: anexo.chaveArquivo || ""
        };
    }

    function readAnexoSessionKey(data) {
        var responseBody = data && data.responseBody;
        var chave = responseBody && responseBody.chave;
        if (!chave) {
            return "";
        }
        if (typeof chave === "string") {
            return chave.trim();
        }
        var valor = chave.valor || chave["@valor"] || "";
        if (valor && typeof valor === "object") {
            valor = valor.$ || "";
        }
        return String(valor || "").trim();
    }

    function syncPossuiAnexoLocal(valor) {
        var nuapuracao = selectedDetail && selectedDetail.nuapuracao;
        if (!nuapuracao) {
            return;
        }
        if (selectedDetail) {
            selectedDetail.possuiAnexo = valor;
        }
        if (selectedRow && selectedRow.nuapuracao === nuapuracao) {
            selectedRow.possuiAnexo = valor;
        }
        rows.forEach(function (row) {
            if (row.nuapuracao === nuapuracao) {
                row.possuiAnexo = valor;
            }
        });
        render();
        setDetailActions(selectedDetail);
    }

    function gravarPossuiAnexo(valor) {
        if (!selectedDetail || !selectedDetail.nuapuracao) {
            return Promise.resolve();
        }
        return crudSaveRecord(
            { POSSUIANEXO: valor },
            "bhApuracao",
            { NUAPURACAO: selectedDetail.nuapuracao }
        ).catch(function (error) {
            console.warn("[facilita-apuracao] indicador de anexo não atualizado", error);
        });
    }

    function downloadAttachment(anexo) {
        if (!anexo || attachmentMetadataBusy || !selectedDetail) {
            return;
        }
        if (isHttpLink(anexo.link) && !anexo.chaveArquivo) {
            window.open(anexo.link, "_blank", "noopener");
            return;
        }
        if (!anexo.chaveArquivo) {
            setAttachmentMetadataFeedback("Este anexo não tem arquivo para baixar.", true);
            return;
        }
        var popup = window.open("", "_blank");
        if (!popup) {
            setAttachmentMetadataFeedback("O navegador bloqueou a nova aba. Permita pop-ups deste site e baixe de novo.", true);
            return;
        }
        var sequence = attachmentMetadataSequence;
        setAttachmentMetadataBusy(true);
        setAttachmentMetadataFeedback("Preparando download…", false);
        chamarServicoMge("AnexoSistemaSP.baixar", {
            paramsDown: attachmentServiceParams(anexo)
        }, "Não foi possível baixar o anexo.").then(function (data) {
            if (sequence !== attachmentMetadataSequence) {
                popup.close();
                return;
            }
            var chave = readAnexoSessionKey(data);
            if (!chave) {
                throw createFacadeError("O serviço não devolveu o arquivo para download. Tente de novo.", "INTEGRATION");
            }
            popup.location.href = window.location.origin
                + "/mge/visualizadorArquivos.mge?chaveArquivo="
                + encodeURIComponent(chave)
                + "&forcarDownload=S";
            try {
                popup.opener = null;
            } catch (ignore) {
                /* a aba já navegou */
            }
            setAttachmentMetadataFeedback("", false);
        }).catch(function (error) {
            popup.close();
            if (sequence !== attachmentMetadataSequence) {
                return;
            }
            setAttachmentMetadataFeedback(
                (error && error.message) || "Não foi possível baixar o anexo. Tente de novo.",
                true
            );
        }).finally(function () {
            if (sequence === attachmentMetadataSequence) {
                setAttachmentMetadataBusy(false);
            }
        });
    }

    function removeSelectedAttachment() {
        if (attachmentMetadataBusy || !selectedDetail) {
            return;
        }
        var anexo = null;
        attachmentMetadataRows.forEach(function (item) {
            if (item.nuattach === attachmentMetadataSelectedNu) {
                anexo = item;
            }
        });
        if (!anexo) {
            setAttachmentMetadataFeedback("Selecione o anexo que deseja remover.", true);
            return;
        }
        var nome = anexo.nomeArquivo || anexo.descricao || anexo.nuattach;
        if (!window.confirm("Remover o anexo " + nome + "? O arquivo deixa de ficar disponível nesta apuração.")) {
            return;
        }
        var sequence = attachmentMetadataSequence;
        setAttachmentMetadataBusy(true);
        setAttachmentMetadataFeedback("Removendo anexo…", false);
        chamarServicoMge("AnexoSistemaSP.excluir", {
            paramsDelete: attachmentServiceParams(anexo)
        }, "Não foi possível remover o anexo.").then(function () {
            if (sequence !== attachmentMetadataSequence) {
                return;
            }
            attachmentMetadataRows = attachmentMetadataRows.filter(function (item) {
                return item.nuattach !== anexo.nuattach;
            });
            attachmentMetadataSelectedNu = attachmentMetadataRows.length ? attachmentMetadataRows[0].nuattach : "";
            var body = document.getElementById("attachment-metadata-body");
            if (body) {
                renderAttachmentMetadataTable(attachmentMetadataRows, body);
            }
            if (!attachmentMetadataRows.length) {
                syncPossuiAnexoLocal("N");
                setAttachmentMetadataFeedback("Anexo removido. Esta apuração não tem mais arquivos.", false);
                return gravarPossuiAnexo("N");
            }
            setAttachmentMetadataFeedback("Anexo removido.", false);
        }).catch(function (error) {
            if (sequence !== attachmentMetadataSequence) {
                return;
            }
            setAttachmentMetadataFeedback(
                (error && error.message) || "Não foi possível remover o anexo. Tente de novo.",
                true
            );
        }).finally(function () {
            if (sequence === attachmentMetadataSequence) {
                setAttachmentMetadataBusy(false);
            }
        });
    }

    function renderAttachmentMetadataTable(anexos, body) {
        body.textContent = "";
        if (!anexos.length) {
            attachmentMetadataSelectedNu = "";
            syncAttachmentRemoveButton();
            var empty = document.createElement("p");
            empty.className = "attachment-metadata__status";
            empty.textContent = "Nenhum anexo encontrado para esta apuração.";
            body.appendChild(empty);
            return;
        }
        var stillSelected = anexos.some(function (anexo) {
            return anexo.nuattach === attachmentMetadataSelectedNu;
        });
        if (!stillSelected) {
            attachmentMetadataSelectedNu = anexos[0].nuattach;
        }
        var columns = orderedAttachmentColumns();
        var table = document.createElement("table");
        table.className = "attachment-metadata-table";
        var caption = document.createElement("caption");
        caption.className = "visually-hidden";
        caption.textContent = "Metadados dos anexos da apuração";
        table.appendChild(caption);
        var thead = document.createElement("thead");
        var headRow = document.createElement("tr");
        columns.forEach(function (column) {
            headRow.appendChild(buildAttachmentHeaderCell(column));
        });
        thead.appendChild(headRow);
        table.appendChild(thead);
        var tbody = document.createElement("tbody");
        anexos.forEach(function (anexo) {
            var tr = document.createElement("tr");
            var selected = anexo.nuattach === attachmentMetadataSelectedNu;
            tr.tabIndex = 0;
            tr.setAttribute("data-nuattach", anexo.nuattach);
            tr.setAttribute("aria-selected", selected ? "true" : "false");
            tr.className = selected ? "is-selected" : "";
            tr.addEventListener("click", function (event) {
                if (event.target && event.target.closest && event.target.closest("button")) {
                    return;
                }
                selectAttachmentMetadataRow(anexo.nuattach);
            });
            tr.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    if (event.target !== tr) {
                        return;
                    }
                    event.preventDefault();
                    selectAttachmentMetadataRow(anexo.nuattach);
                }
            });
            columns.forEach(function (column) {
                var td = document.createElement("td");
                if (column.id === "baixar") {
                    var button = document.createElement("button");
                    td.className = "attachment-metadata-table__action";
                    button.type = "button";
                    button.className = "btn btn--quiet attachment-metadata-table__download";
                    button.textContent = "Baixar";
                    button.setAttribute("data-nuattach", anexo.nuattach);
                    button.disabled = attachmentMetadataBusy || !anexoCanDownload(anexo);
                    if (!anexoCanDownload(anexo)) {
                        button.title = "Este anexo não tem arquivo para baixar.";
                    }
                    button.addEventListener("click", function () {
                        selectAttachmentMetadataRow(anexo.nuattach);
                        downloadAttachment(anexo);
                    });
                    td.appendChild(button);
                } else {
                    td.textContent = attachmentCellText(anexo, column.id);
                    if (column.id === "arquivo") {
                        td.className = "attachment-metadata-table__file";
                        td.title = anexo.nomeArquivo || "";
                    }
                }
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        body.appendChild(table);
        syncAttachmentRemoveButton();
    }

    function openTask(row) {
        var alvo = row || selectedDetail;
        if (!alvo || !alvo.idinstprn) {
            setDetailMessage("Não há processo de workflow para esta apuração.");
            return;
        }
        var idBotao = Number(facadeConfig.tarefaBotaoId);
        if (!idBotao) {
            setDetailMessage("O botão de ação da tarefa ainda não está configurado.");
            return;
        }
        setActionBusy(true, "Consultando tarefa…");
        acionarBotaoJava({
            NUAPURACAO: String(alvo.nuapuracao)
        }, idBotao, {
            NUAPURACAO: String(alvo.nuapuracao)
        }).then(function (mensagem) {
            var taskId = String(mensagem || "").trim();
            if (!/^\d+$/.test(taskId) || taskId === "0") {
                throw createFacadeError("Não há tarefa pendente para esta apuração.", "BUSINESS_RULE");
            }
            var openApp = typeof window.openApp === "function"
                ? window.openApp
                : window.parent && typeof window.parent.openApp === "function" ? window.parent.openApp.bind(window.parent) : null;
            if (!openApp) {
                throw createFacadeError("A abertura de tarefas não está disponível neste contexto.", "INTEGRATION");
            }
            openApp("br.com.sankhya.workflow.listatarefa", {
                IDINSTPRN: alvo.idinstprn,
                IDINSTTAR: taskId
            });
        }).catch(function (error) {
            showActionError(error, "Não foi possível abrir a tarefa.");
        }).finally(function () {
            setActionBusy(false);
        });
    }

    function setActionBusy(busy, message) {
        ["btn-open-task", "btn-view-attachment", "btn-attachment-metadata", "btn-confirm", "btn-save-edit", "btn-upload-attachment"].forEach(function (id) {
            var button = document.getElementById(id);
            if (button) {
                button.dataset.actionDisabled = busy ? "S" : "N";
                if (busy) {
                    button.disabled = true;
                }
            }
        });
        if (!busy) {
            setDetailActions(selectedDetail);
        }
        if (message) {
            setDetailMessage(message);
        }
    }

    function showActionError(error, fallback) {
        var message = error && error.message ? error.message : fallback;
        clearDetailMessage();
        showErrorDialog(message);
        console.error("[facilita-apuracao] operação transacional", error);
    }

    function mensagemVisivel(texto) {
        var limpo = String(texto || "").replace(/<[^>]+>/g, " ");
        limpo = limpo.replace(/Regra Personalizada:\s*/gi, "");
        limpo = limpo.replace(/\s+/g, " ").trim();
        if (/nenhuma tarefa pendente para a apura/i.test(limpo)) {
            return "Nenhuma tarefa pendente para a apuração.";
        }
        return limpo;
    }

    function showErrorDialog(message) {
        var dialog = document.getElementById("error-dialog");
        var text = document.getElementById("error-dialog-message");
        var close = document.getElementById("error-dialog-close");
        if (!dialog || !text || !close) {
            window.alert(message || "Não foi possível concluir a operação.");
            return;
        }
        text.textContent = mensagemVisivel(message) || "Não foi possível concluir a operação.";
        dialog.hidden = false;
        close.onclick = function () {
            dialog.hidden = true;
        };
        close.focus();
    }

    function showSuccessDialog(message, title) {
        var dialog = document.getElementById("success-dialog");
        var text = document.getElementById("success-dialog-message");
        var heading = document.getElementById("success-dialog-title");
        var close = document.getElementById("success-dialog-close");
        if (!dialog || !text || !close) {
            window.alert(message || "Valor e vencimento atualizados.");
            reloadAfterAction();
            return;
        }
        var selectedNuapuracao = selectedDetail ? selectedDetail.nuapuracao : "";
        if (heading) {
            heading.textContent = title || "Alterações salvas";
        }
        text.textContent = message || "Valor e vencimento atualizados.";
        dialog.hidden = false;
        close.onclick = function () {
            dialog.hidden = true;
            reloadAfterAction(selectedNuapuracao);
        };
        close.focus();
    }

    function reloadAfterAction(selectedNuapuracao) {
        window.setTimeout(function () {
            refreshGridFromServer(selectedNuapuracao || "");
        }, 200);
    }

    function getInputValue(id) {
        var input = document.getElementById(id);
        return input ? String(input.value || "").trim() : "";
    }

    function setInputValue(id, value) {
        var input = document.getElementById(id);
        if (input) {
            input.value = value == null ? "" : String(value);
        }
    }

    function formatValorForInput(detail) {
        if (!detail) {
            return "";
        }
        if (detail.valorRaw !== undefined && detail.valorRaw !== "") {
            return String(detail.valorRaw).replace(",", ".");
        }
        if (detail.valor == null || !isFinite(detail.valor)) {
            return "";
        }
        return String(detail.valor);
    }

    function pasteValor(event) {
        var clipboard = event.clipboardData || window.clipboardData;
        var text = clipboard ? clipboard.getData("text") : "";
        if (!String(text || "").trim()) {
            return;
        }
        var parsed = parseEditValorInput(extractValorColado(text));
        event.preventDefault();
        if (parsed.empty) {
            event.target.value = "";
        } else if (parsed.invalid || parsed.value < 0) {
            setDetailMessage("Informe um valor maior ou igual a zero.");
            return;
        } else {
            clearDetailMessage();
            event.target.value = parsed.text;
        }
        event.target.dispatchEvent(new Event("input", { bubbles: true }));
        event.target.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function extractValorColado(text) {
        var source = String(text || "").replace(/\u00a0/g, " ");
        var brasileiro = source.match(/\d{1,3}(?:\.\d{3})+,\d{1,2}|\d+,\d{1,2}/);
        if (brasileiro) {
            return brasileiro[0];
        }
        var simples = source.match(/\d+(?:\.\d+)?/);
        return simples ? simples[0] : source;
    }

    function parseEditValorInput(valueText) {
        var raw = String(valueText || "").replace(/\s/g, "").replace(/R\$/gi, "");
        if (!/\d/.test(raw)) {
            return { empty: true };
        }
        var normalized = raw;
        var lastComma = normalized.lastIndexOf(",");
        var lastDot = normalized.lastIndexOf(".");
        if (lastComma >= 0 && lastDot >= 0) {
            normalized = lastComma > lastDot
                ? normalized.replace(/\./g, "").replace(",", ".")
                : normalized.replace(/,/g, "");
        } else if (lastComma >= 0) {
            normalized = normalized.replace(",", ".");
        }
        if (normalized.charAt(normalized.length - 1) === ".") {
            normalized = normalized.slice(0, -1);
        }
        var value = Number(normalized);
        if (!isFinite(value)) {
            return { empty: false, invalid: true };
        }
        return { empty: false, invalid: false, value: value, text: value.toFixed(2) };
    }

    function editValorChanged(currentText, detail) {
        var current = parseEditValorInput(currentText);
        var original = parseEditValorInput(formatValorForInput(detail));
        if (current.empty && original.empty) {
            return false;
        }
        if (current.empty !== original.empty) {
            return true;
        }
        if (current.invalid || original.invalid) {
            return true;
        }
        return current.value !== original.value;
    }

    function setDetailMessage(message) {
        var element = document.getElementById("detail-message");
        if (element) {
            element.hidden = false;
            element.textContent = message;
        }
    }

    function clearDetailMessage() {
        var element = document.getElementById("detail-message");
        if (element) {
            element.hidden = true;
            element.textContent = "";
        }
    }

    function statusCell(row) {
        var cell = document.createElement("td");
        var badge = document.createElement("span");
        badge.className = "badge " + (row.confirmado === "S" ? "badge--ok" : "badge--pending");
        badge.textContent = row.confirmado === "S" ? "Confirmada" : "Pendente";
        cell.appendChild(badge);
        return cell;
    }

    function textCell(value) {
        var cell = document.createElement("td");
        cell.textContent = value || "—";
        return cell;
    }

    function numberCell(value) {
        var cell = textCell(numberFormat.format(value || 0));
        cell.className = "num";
        return cell;
    }

    function sortKeyForSearchField(fieldValue) {
        var map = {
            T: "numcontrato",
            NUAPURACAO: "nuapuracao",
            CODCONTA: "codconta",
            NUMCONTRATO: "numcontrato",
            NOMECLIENTE: "nomeCliente",
            RAZAOCLIENTE: "razaoCliente",
            NOMETITULAR: "nomeTitular",
            NOMEOPERADORA: "nomeOperadora",
            NOMECONTAOPERADORA: "nomeContaOperadora",
            APELIDOVEND: "apelidoVend",
            CONSULTOR: "consultor",
            CONSULTORREL: "consultorRel",
            CLIENTE: "cliente",
            OPERADORA: "operadora",
            TITULARIDADE: "titularidade",
            NUNOTA: "nunota",
            VALOR: "valor",
            DTVENC: "dtvenc"
        };
        return map[fieldValue] || "numcontrato";
    }

    function syncSortWithSearchField() {
        if (manualColumnSort) {
            return;
        }
        var field = document.getElementById("filter-field");
        sortState.key = sortKeyForSearchField(field ? field.value : "T");
        sortState.direction = 1;
    }

    function parsePageSize(value) {
        var parsed = parseInt(String(value || "15"), 10);
        if (!isFinite(parsed) || parsed <= 0) {
            return 15;
        }
        return parsed;
    }

    function getTotalPages() {
        if (filteredRows.length === 0) {
            return 1;
        }
        return Math.ceil(filteredRows.length / pageState.pageSize);
    }

    function clampPage() {
        var totalPages = getTotalPages();
        if (pageState.page > totalPages) {
            pageState.page = totalPages;
        }
        if (pageState.page < 1) {
            pageState.page = 1;
        }
    }

    function getPageRows() {
        clampPage();
        var start = (pageState.page - 1) * pageState.pageSize;
        return filteredRows.slice(start, start + pageState.pageSize);
    }

    function updatePaginationControls() {
        var totalPages = getTotalPages();
        var totalRows = filteredRows.length;
        var start = totalRows === 0 ? 0 : (pageState.page - 1) * pageState.pageSize + 1;
        var end = totalRows === 0 ? 0 : Math.min(pageState.page * pageState.pageSize, totalRows);
        setText("page-status", totalRows === 0
            ? "Nenhum registro"
            : "Página " + pageState.page + " de " + totalPages + " (" + start + "–" + end + " de " + totalRows + ")");
        var prev = document.getElementById("page-prev");
        var next = document.getElementById("page-next");
        if (prev) {
            prev.disabled = pageState.page <= 1 || totalRows === 0;
        }
        if (next) {
            next.disabled = pageState.page >= totalPages || totalRows === 0;
        }
    }

    function savePagePreferences() {
        saveUserPreferences();
    }

    function sortBy(key) {
        manualColumnSort = true;
        if (sortState.key === key) {
            sortState.direction *= -1;
        } else {
            sortState.key = key;
            sortState.direction = 1;
        }
        applySorting();
        renderGrid();
        updateSortIndicators();
        saveUserPreferences();
    }

    function applySorting() {
        if (!sortState.key) {
            sortState.key = "numcontrato";
        }
        filteredRows.sort(function (left, right) {
            var a = sortableValue(left, sortState.key);
            var b = sortableValue(right, sortState.key);
            if (a < b) {
                return -1 * sortState.direction;
            }
            if (a > b) {
                return 1 * sortState.direction;
            }
            return 0;
        });
    }

    function columnById(id) {
        for (var i = 0; i < GRID_COLUMNS.length; i++) {
            if (GRID_COLUMNS[i].id === id) {
                return GRID_COLUMNS[i];
            }
        }
        return null;
    }

    function documentDigits(text) {
        return String(text || "").replace(/\D/g, "");
    }

    function formatCpf(text) {
        var digits = documentDigits(text);
        if (!digits) {
            return "";
        }
        if (digits.length !== 11) {
            return String(text || "").trim() || "—";
        }
        return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
    }

    function formatCnpj(text) {
        var digits = documentDigits(text);
        if (!digits) {
            return "";
        }
        if (digits.length !== 14) {
            return String(text || "").trim() || "—";
        }
        return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
    }

    function formatCpfCnpj(text) {
        var digits = documentDigits(text);
        if (!digits) {
            return "—";
        }
        if (digits.length === 11) {
            return formatCpf(digits);
        }
        if (digits.length === 14) {
            return formatCnpj(digits);
        }
        return String(text || "").trim() || "—";
    }

    function formatColumnValue(column, row) {
        var value = row[column.id];
        if (column.kind === "date") {
            return formatDate(value);
        }
        if (column.kind === "money") {
            return numberFormat.format(value || 0);
        }
        if (column.kind === "flag") {
            return value === "S" ? "Sim" : "Não";
        }
        if (column.kind === "estado") {
            return value === "S" ? "Confirmada" : "Pendente";
        }
        if (column.kind === "cpf") {
            return formatCpf(value) || "—";
        }
        if (column.kind === "cnpj") {
            return formatCnpj(value) || "—";
        }
        if (column.kind === "cpfCnpj") {
            return formatCpfCnpj(value);
        }
        return value || "—";
    }

    function sortableValue(row, key) {
        var column = columnById(key);
        if (column && column.kind === "money") {
            return row[key] || 0;
        }
        if (column && column.kind === "date") {
            return String(row[key] || "");
        }
        if (column && (column.kind === "cpf" || column.kind === "cnpj" || column.kind === "cpfCnpj")) {
            return documentDigits(row[key]);
        }
        if (key === "nuapuracao" || key === "codconta" || key === "numcontrato" || key === "nunota") {
            var numeric = parseInt(String(row[key] || "0"), 10);
            return isFinite(numeric) ? numeric : 0;
        }
        return String(row[key] || "").toLowerCase();
    }

    function updateSortIndicators() {
        Array.prototype.forEach.call(document.querySelectorAll(".sort-trigger"), function (trigger) {
            var marker = trigger.querySelector("span");
            if (!marker) {
                return;
            }
            if (trigger.getAttribute("data-sort") !== sortState.key) {
                marker.textContent = "";
                trigger.removeAttribute("aria-label");
                return;
            }
            var directionLabel = sortState.direction === 1 ? "crescente" : "decrescente";
            marker.textContent = sortState.direction === 1 ? "↑" : "↓";
            trigger.setAttribute("aria-label", "Ordenar " + directionLabel);
        });
    }

    function applyColumnVisibility() {
        var cells = document.querySelectorAll("#grid-apuracoes [data-column]");
        Array.prototype.forEach.call(cells, function (cell) {
            cell.hidden = !visibleColumns[cell.getAttribute("data-column")];
        });
    }

    function applyColumnPreferencesToDom() {
        try {
            Array.prototype.forEach.call(document.querySelectorAll(".column-picker input[data-column]"), function (checkbox) {
                checkbox.checked = visibleColumns[checkbox.getAttribute("data-column")];
            });
            syncSelectAll();
            syncColumnPickerOrder();
            placePinnedColumn();
            ensureColumnWidths();
        } catch (error) {
            console.warn("[facilita-apuracao] preferências de colunas indisponíveis");
        }
    }

    function saveColumnPreferences() {
        saveUserPreferences();
    }

    function applyPinnedColumn() {
        var head = document.getElementById("grid-apuracoes-head");
        var offsets = {};
        var left = 0;
        var lastId = "";
        pinnedColumns.forEach(function (id) {
            if (!head || !visibleColumns[id]) {
                return;
            }
            var headerCell = head.querySelector('[data-column="' + id + '"]');
            if (!headerCell || headerCell.hidden) {
                return;
            }
            offsets[id] = left;
            left += headerCell.offsetWidth;
            lastId = id;
        });
        var cells = document.querySelectorAll("#grid-apuracoes [data-column]");
        Array.prototype.forEach.call(cells, function (cell) {
            var id = cell.getAttribute("data-column");
            var pinned = Object.prototype.hasOwnProperty.call(offsets, id) && !cell.hidden;
            cell.classList.toggle("is-pinned", pinned);
            cell.classList.toggle("is-pinned-last", pinned && id === lastId);
            cell.style.left = pinned ? offsets[id] + "px" : "";
        });
        Array.prototype.forEach.call(document.querySelectorAll(".col-menu-trigger"), function (button) {
            var active = pinnedColumns.indexOf(button.getAttribute("data-pin")) >= 0;
            var item = button.parentNode.querySelector("[data-pin-action]");
            button.setAttribute("aria-pressed", String(active));
            if (item) {
                item.textContent = active ? "Desafixar coluna" : "Fixar coluna";
            }
        });
    }

    function exportCsv() {
        var columns = orderedColumns().filter(function (column) {
            return visibleColumns[column.id];
        });
        var lines = [columns.map(function (column) { return csvCell(column.label); }).join(";")];
        filteredRows.forEach(function (row) {
            lines.push(columns.map(function (column) {
                var value = column.kind === "estado" ? (row.confirmado === "S" ? "Confirmada" : "Pendente") : formatColumnValue(column, row);
                return csvCell(value === "—" ? "" : value);
            }).join(";"));
        });
        var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "apuracao-faturas.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    function csvCell(value) {
        return '"' + String(value).replace(/"/g, '""') + '"';
    }

    function setLoading(isLoading) {
        var loading = document.getElementById("grid-loading");
        if (loading) {
            loading.hidden = !isLoading;
        }
    }

    function showError(message) {
        setLoading(false);
        var error = document.getElementById("grid-error");
        if (error) {
            error.hidden = false;
        }
        setText("grid-error-detail", message + " Código: FA-" + Date.now());
    }

    function formatDate(value) {
        if (!value) {
            return "—";
        }
        var parts = value.split("-");
        return parts.length === 3 ? parts[2] + "/" + parts[1] + "/" + parts[0] : value;
    }

    function parseNumber(value) {
        var parsed = parseFloat(String(value || "").replace(",", "."));
        return isFinite(parsed) ? parsed : 0;
    }

    function flag(value) {
        return String(value || "N").trim().toUpperCase() === "S" ? "S" : "N";
    }

    function isSelected(row) {
        return selectedRow && selectedRow.nuapuracao === row.nuapuracao;
    }

    function setText(id, value) {
        var element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    window.FacilitaApuracao = {
        getRows: function () { return rows.slice(); },
        getFilteredRows: function () { return filteredRows.slice(); },
        getSelectedRow: function () { return selectedRow; }
    };
}());
