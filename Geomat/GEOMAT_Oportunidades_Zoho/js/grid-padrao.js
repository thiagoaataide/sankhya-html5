/*
 * Grade padrão compartilhada para dashboards Sankhya.
 * Fonte canônica: copiar este arquivo para dentro do pacote publicável.
 * Estado: implementado; homologação por projeto obrigatória.
 */
(function () {
  "use strict";

  function runGridInteraction(task, message) {
    if (window.SankhyaLoading && typeof window.SankhyaLoading.run === "function") {
      window.SankhyaLoading.run(task, {
        title: "Carregando",
        message: message || "Atualizando a grade."
      })["catch"](function (error) {
        if (window.console && typeof window.console.error === "function") window.console.error(error);
        window.alert("Não foi possível atualizar a grade. Tente novamente.");
      });
      return;
    }

    window.setTimeout(function () {
      try {
        task();
      } catch (error) {
        if (window.console && typeof window.console.error === "function") window.console.error(error);
        window.alert("Não foi possível atualizar a grade. Tente novamente.");
      }
    }, 0);
  }

  function GridPadrao(table) {
    this.table = table;
    this.thead = table.tHead;
    this.tbody = table.tBodies.length ? table.tBodies[0] : null;
    this.tfoot = table.tFoot;
    this.headerRow = this.thead && this.thead.rows.length ? this.thead.rows[0] : null;
    this.headers = this.headerRow ? Array.prototype.slice.call(this.headerRow.cells) : [];
    this.footerRows = this.tfoot ? Array.prototype.slice.call(this.tfoot.rows) : [];
    this.rows = [];
    this.originalOrder = [];
    this.columnFilters = [];
    this.textFilters = [];
    this.hiddenColumns = {};
    this.sortColumn = -1;
    this.sortDirection = 1;
    this.groupColumn = -1;
    this.searchTerm = "";
    this.filtersVisible = false;
    this.toolbar = null;
    this.filterRow = null;
    this.filterPanel = null;
    this.activeFilterColumn = -1;
    this.statusElement = null;
    this.columnsPanel = null;
    this.optionsPanel = null;
    this.defaultColumnOrder = [];
    this.columnWidths = {};
    this.pinnedColumns = {};
    this.pinnedOrigins = {};
    this.defaultPinnedColumns = {};
    this.dragColumnKey = "";
    this.dropColumnKey = "";
    this.dropAfter = false;
    this.suppressHeaderClick = false;
    this.resizeColumnKey = "";
    this.resizeStartX = 0;
    this.resizeStartWidth = 0;
    this.resizePendingWidth = 0;
    this.resizeFrame = 0;
    this.resizePreviousDraggable = "";
    this.interactionTimer = 0;
    this.rowEvaluationCache = [];
    this.columnOptionCache = [];
    this.columnVisibilityDirty = true;
    this.pinnedLayoutDirty = true;
    this.pageSize = Math.max(parseInt(table.getAttribute("data-grid-page-size"), 10) || 0, 0);
    this.currentPage = 1;
    this.filteredRows = [];
    this.rowStore = document.createDocumentFragment();
    this.paginationElement = null;
    this.heatmapControlEnabled = table.getAttribute("data-grid-heatmap-control") !== "false";
    this.heatmapDefaultEnabled = this.heatmapControlEnabled && table.getAttribute("data-grid-heatmap") !== "false";
    this.heatmapEnabled = this.heatmapDefaultEnabled;
    this.heatmapAxis = table.getAttribute("data-grid-heatmap-axis") === "row" ? "row" : "column";

    if (!this.tbody || !this.headerRow || !this.headers.length) return;

    this.collectRows();
    this.assignColumnKeys();
    this.defaultColumnOrder = this.getColumnOrder();
    this.captureDefaultPinnedColumns();
    this.restoreColumnOrder();
    this.formatColumns();
    this.buildToolbar();
    this.buildColumnFilters();
    this.enhanceHeaders();
    this.initializeFilterButtons();
    this.applyColumnWidths();
    this.bindEvents();
    this.installRowCacheInvalidation();
    this.installStickyHeaderMeasurement();
    this.apply();
  }

  GridPadrao.prototype.collectRows = function () {
    var candidates = Array.prototype.slice.call(this.tbody.rows);
    var i;

    for (i = 0; i < candidates.length; i += 1) {
      if (!candidates[i].querySelector(".empty-state") && candidates[i].cells.length === this.headers.length) {
        candidates[i].classList.add("grid-data-row");
        candidates[i].setAttribute("data-grid-original-index", String(this.rows.length));
        this.rows.push(candidates[i]);
      }
    }

    this.originalOrder = this.rows.slice();
  };

  GridPadrao.prototype.replaceRows = function (newRows) {
    var rows = Array.prototype.slice.call(newRows || []);
    var columnOrder = this.getColumnOrder();
    var rowIndex;
    var cellIndex;

    this.closeValueFilter(false);
    while (this.tbody.firstChild) this.tbody.removeChild(this.tbody.firstChild);
    this.rowStore = document.createDocumentFragment();
    this.rows = [];
    this.originalOrder = [];
    this.filteredRows = [];
    this.rowEvaluationCache = [];
    this.columnOptionCache = [];
    this.currentPage = 1;

    for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      var row = rows[rowIndex];
      if (!row || !row.cells || row.cells.length !== this.headers.length) continue;
      if (row.cells.length && row.cells[0].getAttribute("data-grid-column-key")) {
        reorderCellsByKey(row, columnOrder);
      } else {
        for (cellIndex = 0; cellIndex < row.cells.length; cellIndex += 1) {
          row.cells[cellIndex].setAttribute("data-grid-column-key", columnOrder[cellIndex]);
        }
      }
      row.classList.remove("grid-data-row");
      row.removeAttribute("data-grid-original-index");
      row.style.display = "";
      this.tbody.appendChild(row);
    }

    this.collectRows();
    this.assignColumnKeys();
    this.formatColumns();
    this.refreshFilterOptions();
    this.applyColumnWidths();
    this.columnVisibilityDirty = true;
    this.pinnedLayoutDirty = true;
    this.apply();
  };

  GridPadrao.prototype.assignColumnKeys = function () {
    var usedKeys = {};
    var columnIndex;
    var rowIndex;

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      var header = this.headers[columnIndex];
      var requestedKey = header.getAttribute("data-grid-column-key") || createColumnKey(getCellText(header));
      var key = requestedKey || "coluna-" + (columnIndex + 1);
      var suffix = 2;

      while (usedKeys[key]) {
        key = requestedKey + "-" + suffix;
        suffix += 1;
      }

      usedKeys[key] = true;
      header.setAttribute("data-grid-column-key", key);
      for (rowIndex = 0; rowIndex < this.rows.length; rowIndex += 1) {
        this.rows[rowIndex].cells[columnIndex].setAttribute("data-grid-column-key", key);
      }
      for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
        if (this.footerRows[rowIndex].cells[columnIndex]) {
          this.footerRows[rowIndex].cells[columnIndex].setAttribute("data-grid-column-key", key);
        }
      }
    }
  };

  GridPadrao.prototype.getColumnOrder = function () {
    var order = [];
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      order.push(this.headers[i].getAttribute("data-grid-column-key"));
    }
    return order;
  };

  GridPadrao.prototype.getColumnStorageKey = function () {
    var userKey = this.table.getAttribute("data-grid-user-key") || "navegador";
    var gridKey = this.table.getAttribute("data-grid-name") || this.table.id || "grade";
    return "sankhya-data-grid:column-order:v1:" + encodeURIComponent(userKey) + ":" + encodeURIComponent(gridKey);
  };

  GridPadrao.prototype.isColumnPinnable = function (header) {
    return Boolean(header && header.getAttribute("data-grid-pinnable") !== "false");
  };

  GridPadrao.prototype.isColumnPinLocked = function (header) {
    return Boolean(
      header &&
      header.getAttribute("data-grid-pinned") === "true" &&
      !this.isColumnPinnable(header)
    );
  };

  GridPadrao.prototype.captureDefaultPinnedColumns = function () {
    var i;
    this.pinnedColumns = {};
    this.defaultPinnedColumns = {};
    for (i = 0; i < this.headers.length; i += 1) {
      var header = this.headers[i];
      var key = header.getAttribute("data-grid-column-key");
      if (header.getAttribute("data-grid-pinned") === "true") {
        this.pinnedColumns[key] = true;
        this.defaultPinnedColumns[key] = true;
      }
    }
  };

  GridPadrao.prototype.normalizeColumnOrder = function (savedOrder) {
    var currentOrder = this.getColumnOrder();
    var available = {};
    var included = {};
    var normalized = [];
    var i;

    for (i = 0; i < currentOrder.length; i += 1) available[currentOrder[i]] = true;
    if (savedOrder && typeof savedOrder.length === "number") {
      for (i = 0; i < savedOrder.length; i += 1) {
        var key = String(savedOrder[i] || "");
        if (available[key] && !included[key]) {
          included[key] = true;
          normalized.push(key);
        }
      }
    }
    for (i = 0; i < currentOrder.length; i += 1) {
      if (!included[currentOrder[i]]) normalized.push(currentOrder[i]);
    }
    return normalized;
  };

  GridPadrao.prototype.movePinnedColumnsLeft = function (order) {
    var pinned = [];
    var unpinned = [];
    var i;
    for (i = 0; i < order.length; i += 1) {
      var key = order[i];
      if (this.pinnedColumns[key]) pinned.push(key);
      else unpinned.push(key);
    }
    return pinned.concat(unpinned);
  };

  GridPadrao.prototype.getDefaultUnpinnedColumnIndex = function (key, unpinnedOrder) {
    var defaultIndex = this.defaultColumnOrder.indexOf(key);
    var index = 0;
    var i;
    if (defaultIndex < 0) return unpinnedOrder.length;
    for (i = 0; i < unpinnedOrder.length; i += 1) {
      var candidateIndex = this.defaultColumnOrder.indexOf(unpinnedOrder[i]);
      if (candidateIndex >= 0 && candidateIndex < defaultIndex) index += 1;
    }
    return index;
  };

  GridPadrao.prototype.restoreUnpinnedColumnPosition = function (key, order, origin) {
    var withoutColumn = [];
    var unpinnedOrder = [];
    var pinnedCount = 0;
    var originIndex = -1;
    var i;
    for (i = 0; i < order.length; i += 1) if (order[i] !== key) withoutColumn.push(order[i]);
    withoutColumn = this.movePinnedColumnsLeft(withoutColumn);
    for (i = 0; i < withoutColumn.length; i += 1) {
      if (this.pinnedColumns[withoutColumn[i]]) pinnedCount += 1;
      else unpinnedOrder.push(withoutColumn[i]);
    }
    if (Object.prototype.toString.call(origin) === "[object Array]") {
      var previousColumnIndex = origin.indexOf(key);
      if (previousColumnIndex >= 0) {
        originIndex = 0;
        for (i = 0; i < unpinnedOrder.length; i += 1) {
          var candidateIndex = origin.indexOf(unpinnedOrder[i]);
          if (candidateIndex >= 0 && candidateIndex < previousColumnIndex) originIndex += 1;
        }
      }
    } else if (isFinite(origin) && Number(origin) >= 0) {
      originIndex = Number(origin);
    }
    if (!isFinite(originIndex) || originIndex < 0) originIndex = this.getDefaultUnpinnedColumnIndex(key, unpinnedOrder);
    originIndex = Math.max(0, Math.min(unpinnedOrder.length, Math.round(originIndex)));
    withoutColumn.splice(pinnedCount + originIndex, 0, key);
    return withoutColumn;
  };

  GridPadrao.prototype.restoreColumnOrder = function () {
    var stored;
    var hiddenByKey = {};
    var pinnedByKey = {};
    var storedWidths;
    var i;
    var key;
    try {
      stored = JSON.parse(window.localStorage.getItem(this.getColumnStorageKey()) || "null");
    } catch (error) {
      stored = null;
    }
    if (!stored) {
      this.reorderTableCells(this.movePinnedColumnsLeft(this.getColumnOrder()));
      return;
    }
    if (this.heatmapControlEnabled && typeof stored.heatmapEnabled === "boolean") this.heatmapEnabled = stored.heatmapEnabled;
    if (Object.prototype.toString.call(stored.pinned) === "[object Array]") {
      for (i = 0; i < stored.pinned.length; i += 1) pinnedByKey[String(stored.pinned[i])] = true;
      this.pinnedColumns = {};
      for (i = 0; i < this.headers.length; i += 1) {
        key = this.headers[i].getAttribute("data-grid-column-key");
        if (this.isColumnPinLocked(this.headers[i]) || (pinnedByKey[key] && this.isColumnPinnable(this.headers[i]))) {
          this.pinnedColumns[key] = true;
        }
      }
    }
    this.pinnedOrigins = {};
    if (stored.pinOrigins && Object.prototype.toString.call(stored.pinOrigins) === "[object Object]") {
      for (key in stored.pinOrigins) {
        if (Object.prototype.hasOwnProperty.call(stored.pinOrigins, key) && this.pinnedColumns[key]) {
          var storedOrigin = stored.pinOrigins[key];
          if (Object.prototype.toString.call(storedOrigin) === "[object Array]") {
            this.pinnedOrigins[key] = this.normalizeColumnOrder(storedOrigin);
          } else if (isFinite(Number(storedOrigin)) && Number(storedOrigin) >= 0) {
            this.pinnedOrigins[key] = Math.round(Number(storedOrigin));
          }
        }
      }
    }
    this.reorderTableCells(this.movePinnedColumnsLeft(this.normalizeColumnOrder(stored.order || this.getColumnOrder())));
    if (Object.prototype.toString.call(stored.hidden) === "[object Array]") {
      for (i = 0; i < stored.hidden.length; i += 1) {
        hiddenByKey[String(stored.hidden[i])] = true;
      }
      this.hiddenColumns = {};
      for (i = 0; i < this.headers.length; i += 1) {
        key = this.headers[i].getAttribute("data-grid-column-key");
        if (hiddenByKey[key]) this.hiddenColumns[i] = true;
      }
    }
    storedWidths = stored.widths;
    if (!storedWidths || Object.prototype.toString.call(storedWidths) !== "[object Object]") return;
    for (i = 0; i < this.headers.length; i += 1) {
      key = this.headers[i].getAttribute("data-grid-column-key");
      if (Object.prototype.hasOwnProperty.call(storedWidths, key) && this.isColumnResizable(this.headers[i])) {
        this.columnWidths[key] = this.normalizeColumnWidth(this.headers[i], storedWidths[key]);
      }
    }
  };

  GridPadrao.prototype.persistColumnOrder = function () {
    var hidden = [];
    var pinned = [];
    var pinOrigins = {};
    var widths = {};
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      var key = this.headers[i].getAttribute("data-grid-column-key");
      if (this.hiddenColumns[i]) hidden.push(key);
      if (this.pinnedColumns[key] && this.isColumnPinnable(this.headers[i])) {
        pinned.push(key);
        if (Object.prototype.hasOwnProperty.call(this.pinnedOrigins, key)) {
          pinOrigins[key] = Object.prototype.toString.call(this.pinnedOrigins[key]) === "[object Array]"
            ? this.pinnedOrigins[key].slice()
            : this.pinnedOrigins[key];
        }
      }
      if (Object.prototype.hasOwnProperty.call(this.columnWidths, key) && this.isColumnResizable(this.headers[i])) {
        widths[key] = this.normalizeColumnWidth(this.headers[i], this.columnWidths[key]);
      }
    }
    try {
      window.localStorage.setItem(this.getColumnStorageKey(), JSON.stringify({
        order: this.getColumnOrder(),
        hidden: hidden,
        pinned: pinned,
        pinOrigins: pinOrigins,
        widths: widths,
        heatmapEnabled: this.heatmapEnabled
      }));
    } catch (error) {
      // A grade continua funcional quando o navegador bloqueia o armazenamento local.
    }
  };

  GridPadrao.prototype.clearStoredColumnOrder = function () {
    try {
      window.localStorage.removeItem(this.getColumnStorageKey());
    } catch (error) {
      // A restauracao visual continua funcional mesmo sem acesso ao armazenamento.
    }
  };

  GridPadrao.prototype.isColumnResizable = function (header) {
    return Boolean(header && header.getAttribute("data-grid-resizable") !== "false");
  };

  GridPadrao.prototype.getColumnResizeBounds = function (header) {
    var minimum = parseInt(header && header.getAttribute("data-grid-resize-min"), 10);
    var maximum = parseInt(header && header.getAttribute("data-grid-resize-max"), 10);
    if (!isFinite(minimum) || minimum < 32) minimum = 56;
    if (!isFinite(maximum) || maximum <= minimum) maximum = 1200;
    return { minimum: minimum, maximum: maximum };
  };

  GridPadrao.prototype.normalizeColumnWidth = function (header, width) {
    var bounds = this.getColumnResizeBounds(header);
    var numericWidth = Math.round(Number(width));
    if (!isFinite(numericWidth)) numericWidth = bounds.minimum;
    return Math.max(bounds.minimum, Math.min(bounds.maximum, numericWidth));
  };

  GridPadrao.prototype.applyColumnWidth = function (key, width) {
    var header = findHeaderByColumnKey(this.headers, key);
    var selector;
    var cells;
    var normalized;
    var i;
    if (!header || !this.isColumnResizable(header)) return;
    normalized = this.normalizeColumnWidth(header, width);
    selector = '[data-grid-column-key="' + escapeAttributeSelectorValue(key) + '"]';
    cells = this.table.querySelectorAll(selector);
    for (i = 0; i < cells.length; i += 1) {
      cells[i].style.width = normalized + "px";
      cells[i].style.minWidth = normalized + "px";
      cells[i].style.maxWidth = normalized + "px";
      cells[i].classList.add("grid-column-user-sized");
    }
    this.columnWidths[key] = normalized;
    this.updateColumnResizeHandle(header);
  };

  GridPadrao.prototype.clearColumnWidth = function (key) {
    var header = findHeaderByColumnKey(this.headers, key);
    var selector = '[data-grid-column-key="' + escapeAttributeSelectorValue(key) + '"]';
    var cells = this.table.querySelectorAll(selector);
    var i;
    for (i = 0; i < cells.length; i += 1) {
      cells[i].style.width = "";
      cells[i].style.minWidth = "";
      cells[i].style.maxWidth = "";
      cells[i].classList.remove("grid-column-user-sized");
    }
    delete this.columnWidths[key];
    this.updateColumnResizeHandle(header);
  };

  GridPadrao.prototype.applyColumnWidths = function () {
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      var key = this.headers[i].getAttribute("data-grid-column-key");
      if (Object.prototype.hasOwnProperty.call(this.columnWidths, key)) {
        this.applyColumnWidth(key, this.columnWidths[key]);
      }
    }
  };

  GridPadrao.prototype.clearColumnWidths = function () {
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      this.clearColumnWidth(this.headers[i].getAttribute("data-grid-column-key"));
    }
    dispatchGridEvent(this.table, "sankhya:grid-column-width", { key: "", width: null, reset: true });
  };

  GridPadrao.prototype.resizeColumn = function (key, width, persist) {
    var header = findHeaderByColumnKey(this.headers, key);
    if (!header || !this.isColumnResizable(header)) return;
    this.applyColumnWidth(key, width);
    this.applyPinnedColumns();
    if (persist) this.persistColumnOrder();
    dispatchGridEvent(this.table, "sankhya:grid-column-width", {
      key: key,
      width: this.columnWidths[key],
      reset: false
    });
  };

  GridPadrao.prototype.resetColumnWidth = function (key, persist) {
    this.clearColumnWidth(key);
    this.applyPinnedColumns();
    if (persist) this.persistColumnOrder();
    dispatchGridEvent(this.table, "sankhya:grid-column-width", { key: key, width: null, reset: true });
  };

  GridPadrao.prototype.updateColumnResizeHandle = function (header) {
    var handle;
    var bounds;
    var width;
    if (!header) return;
    handle = header.querySelector(".grid-column-resize-handle");
    if (!handle) return;
    bounds = this.getColumnResizeBounds(header);
    width = this.columnWidths[header.getAttribute("data-grid-column-key")] || Math.round(header.getBoundingClientRect().width) || bounds.minimum;
    handle.setAttribute("aria-valuemin", String(bounds.minimum));
    handle.setAttribute("aria-valuemax", String(bounds.maximum));
    handle.setAttribute("aria-valuenow", String(this.normalizeColumnWidth(header, width)));
  };

  GridPadrao.prototype.reorderTableCells = function (order) {
    var rowIndex;
    reorderCellsByKey(this.headerRow, order);
    if (this.filterRow) reorderCellsByKey(this.filterRow, order);
    for (rowIndex = 0; rowIndex < this.rows.length; rowIndex += 1) {
      reorderCellsByKey(this.rows[rowIndex], order);
    }
    for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
      reorderCellsByKey(this.footerRows[rowIndex], order);
    }
    this.headers = Array.prototype.slice.call(this.headerRow.cells);
  };

  GridPadrao.prototype.captureColumnState = function () {
    var state = {
      filters: {},
      textFilters: {},
      hidden: {},
      sortKey: "",
      groupKey: ""
    };
    var i;

    for (i = 0; i < this.headers.length; i += 1) {
      var key = this.headers[i].getAttribute("data-grid-column-key");
      state.filters[key] = this.columnFilters[i] || null;
      state.textFilters[key] = this.textFilters[i] || "";
      state.hidden[key] = Boolean(this.hiddenColumns[i]);
    }
    if (this.sortColumn >= 0 && this.headers[this.sortColumn]) {
      state.sortKey = this.headers[this.sortColumn].getAttribute("data-grid-column-key");
    }
    if (this.groupColumn >= 0 && this.headers[this.groupColumn]) {
      state.groupKey = this.headers[this.groupColumn].getAttribute("data-grid-column-key");
    }
    return state;
  };

  GridPadrao.prototype.applyColumnOrder = function (requestedOrder, persist) {
    var order = this.movePinnedColumnsLeft(this.normalizeColumnOrder(requestedOrder));
    var state;
    var groupSelect = this.toolbar ? this.toolbar.querySelector(".grid-group-select") : null;
    var i;

    this.closeValueFilter();
    state = this.captureColumnState();
    this.reorderTableCells(order);
    this.rowEvaluationCache = [];
    this.columnOptionCache = [];
    if (this.columnsPanel) reorderElementsByKey(this.columnsPanel, order);
    if (groupSelect) reorderSelectOptionsByKey(groupSelect, order);

    this.columnFilters = [];
    this.textFilters = [];
    this.hiddenColumns = {};
    this.sortColumn = -1;
    this.groupColumn = -1;

    for (i = 0; i < this.headers.length; i += 1) {
      var header = this.headers[i];
      var key = header.getAttribute("data-grid-column-key");
      var sortButton = header.querySelector(".grid-sort-button");
      var filterButton = header.querySelector(".grid-column-filter");
      var pinButton = header.querySelector(".grid-column-pin");
      var textInput = this.filterRow.cells[i].querySelector(".grid-column-text-filter__input");
      var columnOption = findElementByColumnKey(this.columnsPanel, key);
      var checkbox = columnOption ? columnOption.querySelector('input[type="checkbox"]') : null;
      var groupOption = findOptionByColumnKey(groupSelect, key);

      this.columnFilters[i] = state.filters[key] || null;
      this.textFilters[i] = state.textFilters[key] || "";
      this.hiddenColumns[i] = Boolean(state.hidden[key]);
      if (key === state.sortKey) this.sortColumn = i;
      if (key === state.groupKey) this.groupColumn = i;
      if (sortButton) sortButton.setAttribute("data-column-index", String(i));
      if (filterButton) filterButton.setAttribute("data-column-index", String(i));
      if (pinButton) pinButton.setAttribute("data-column-index", String(i));
      if (textInput) {
        textInput.setAttribute("data-column-index", String(i));
        textInput.value = this.textFilters[i];
      }
      if (checkbox) checkbox.setAttribute("data-column-index", String(i));
      if (groupOption) groupOption.value = String(i);
    }

    if (groupSelect) groupSelect.value = this.groupColumn >= 0 ? String(this.groupColumn) : "";
    this.columnVisibilityDirty = true;
    this.pinnedLayoutDirty = true;
    this.updateSortIndicators();
    if (persist) this.persistColumnOrder();
    this.apply();
    dispatchGridEvent(this.table, "sankhya:grid-column-order", { order: this.getColumnOrder() });
  };

  GridPadrao.prototype.formatColumns = function () {
    var columnIndex;
    var rowIndex;
    var mode;

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      mode = this.headers[columnIndex].getAttribute("data-grid-format");
      if (mode !== "decimal" && mode !== "integer" && mode !== "number" && mode !== "date") continue;

      for (rowIndex = 0; rowIndex < this.rows.length; rowIndex += 1) {
        if (mode === "date") {
          formatDateCell(this.rows[rowIndex].cells[columnIndex]);
        } else {
          formatNumberCell(this.rows[rowIndex].cells[columnIndex], mode, this.headers[columnIndex]);
        }
      }
    }
  };

  GridPadrao.prototype.buildToolbar = function () {
    var wrapper = closestByClass(this.table, "table-wrap");
    var host = wrapper ? wrapper.parentNode : null;
    var toolbar;
    var groupSelect;
    var heatmapButton;
    var i;

    if (!wrapper || !host) return;

    toolbar = document.createElement("div");
    toolbar.className = "grid-toolbar";
    toolbar.setAttribute("data-grid-for", this.table.id || "grid");
    heatmapButton = this.heatmapControlEnabled
      ? '<button type="button" class="grid-action grid-heatmap-toggle" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg><span>Desligar mapa</span></button>'
      : '';
    toolbar.innerHTML =
      '<div class="grid-toolbar__status" aria-live="polite"></div>' +
      '<nav class="grid-pagination" aria-label="Paginação da grade" hidden><button type="button" class="grid-pagination__button grid-pagination__previous" aria-label="Página anterior" title="Página anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><span class="grid-pagination__label" aria-live="polite"></span><button type="button" class="grid-pagination__button grid-pagination__next" aria-label="Próxima página" title="Próxima página"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></nav>' +
      '<div class="grid-toolbar__actions">' +
        '<label class="grid-search-field"><span class="grid-visually-hidden">Pesquisar registros</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg><input type="search" class="grid-search" placeholder="Pesquisar na grade" autocomplete="off"></label>' +
        '<button type="button" class="grid-action grid-toggle-filters" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7z"/></svg><span>Filtrar</span></button>' +
        heatmapButton +
        '<button type="button" class="grid-action grid-action--primary grid-export"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l4 4v16H6zM14 2v5h5M9 11h6M9 15h6M12 11v8"/></svg><span>Exportar XLSX</span></button>' +
        '<div class="grid-options">' +
          '<button type="button" class="grid-options__toggle" aria-expanded="false" title="Mais opções da grade" aria-label="Mais opções da grade">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg><span>Mais</span>' +
          '</button>' +
          '<div class="grid-options__panel" hidden>' +
          '<label class="grid-group-label"><span>Agrupar por</span><select class="grid-group-select"><option value="">Sem agrupamento</option></select></label>' +
          '<fieldset class="grid-columns"><legend>Colunas visíveis</legend><div class="grid-columns__panel"></div></fieldset>' +
          '<button type="button" class="grid-options__item grid-density-toggle" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Densidade compacta</span></button>' +
          '<button type="button" class="grid-options__item grid-reset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M5.5 15a7 7 0 1 0 1-8.5L4 10"/></svg><span>Limpar configurações</span></button>' +
          '</div>' +
        '</div>' +
      '</div>';

    host.insertBefore(toolbar, wrapper);
    this.toolbar = toolbar;
    this.statusElement = toolbar.querySelector(".grid-toolbar__status");
    this.paginationElement = toolbar.querySelector(".grid-pagination");
    this.columnsPanel = toolbar.querySelector(".grid-columns__panel");
    this.optionsPanel = toolbar.querySelector(".grid-options__panel");
    this.updateHeatmapToggle();
    groupSelect = toolbar.querySelector(".grid-group-select");

    for (i = 0; i < this.headers.length; i += 1) {
      var label = getCellText(this.headers[i]);
      var key = this.headers[i].getAttribute("data-grid-column-key");
      var option = document.createElement("option");
      var columnLabel = document.createElement("label");
      var checkbox = document.createElement("input");

      option.value = String(i);
      option.textContent = label;
      option.setAttribute("data-grid-column-key", key);
      groupSelect.appendChild(option);

      columnLabel.className = "grid-columns__option";
      columnLabel.setAttribute("data-grid-column-key", key);
      checkbox.type = "checkbox";
      checkbox.checked = !this.hiddenColumns[i];
      checkbox.setAttribute("data-column-index", String(i));
      columnLabel.appendChild(checkbox);
      columnLabel.appendChild(document.createTextNode(label));
      this.columnsPanel.appendChild(columnLabel);
    }
  };

  GridPadrao.prototype.buildColumnFilters = function () {
    var row = document.createElement("tr");
    var panel = document.createElement("div");
    var panelHost;
    var i;

    row.className = "grid-column-filters";
    row.id = "grid-column-text-filters-" + this.table.id;
    row.hidden = true;

    for (i = 0; i < this.headers.length; i += 1) {
      var cell = document.createElement("th");
      var field = document.createElement("label");
      var fieldLabel = document.createElement("span");
      var input = document.createElement("input");
      var label = getCellText(this.headers[i]);
      var key = this.headers[i].getAttribute("data-grid-column-key");

      cell.setAttribute("data-grid-column-key", key);
      field.className = "grid-column-text-filter";
      fieldLabel.className = "grid-visually-hidden";
      fieldLabel.textContent = "Filtrar texto da coluna " + label;
      input.type = "search";
      input.className = "grid-column-text-filter__input";
      input.placeholder = "Filtrar";
      input.autocomplete = "off";
      input.setAttribute("data-column-index", String(i));
      field.appendChild(fieldLabel);
      field.appendChild(input);
      cell.appendChild(field);
      row.appendChild(cell);
    }

    this.thead.appendChild(row);
    this.filterRow = row;
    if (this.toolbar) {
      var filterToggle = this.toolbar.querySelector(".grid-toggle-filters");
      if (filterToggle) {
        filterToggle.setAttribute("aria-controls", row.id);
        filterToggle.setAttribute("aria-expanded", "false");
      }
    }
    panel.className = "grid-value-filter-panel";
    panel.id = "grid-value-filter-" + this.table.id;
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", panel.id + "-title");
    panel.innerHTML =
      '<div class="grid-value-filter__heading"><strong class="grid-value-filter__title" id="' + panel.id + '-title"></strong><button type="button" class="grid-value-filter__close" aria-label="Fechar filtro" title="Fechar filtro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<label class="grid-value-filter__search"><span class="grid-visually-hidden">Pesquisar valores</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg><input type="search" placeholder="Pesquisar valores" autocomplete="off"></label>' +
      '<label class="grid-value-filter__select-all"><input type="checkbox"><span>Selecionar todos</span></label>' +
      '<div class="grid-value-filter__options" role="group"></div>' +
      '<p class="grid-value-filter__empty" hidden>Nenhum valor encontrado.</p>' +
      '<div class="grid-value-filter__actions"><button type="button" class="grid-value-filter__clear"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7zM16 5l4 4"/></svg><span>Limpar filtro</span></button><span></span><button type="button" class="grid-value-filter__cancel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>Cancelar</span></button><button type="button" class="grid-value-filter__apply"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span>Aplicar</span></button></div>';
    panelHost = typeof this.table.closest === "function" ? this.table.closest("dialog") : null;
    (panelHost || document.body).appendChild(panel);
    this.filterPanel = panel;
  };

  GridPadrao.prototype.refreshFilterOptions = function () {
    var columnIndex;
    if (!this.filterRow) return;
    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      var filter = this.columnFilters[columnIndex];
      var available = this.getColumnFilterOptions(columnIndex);
      var availableValues = {};
      var selectedValues = {};
      var selectedCount = 0;
      var previousCount;
      var optionIndex;
      if (filter) {
        previousCount = objectKeyCount(filter.values);
        for (optionIndex = 0; optionIndex < available.length; optionIndex += 1) {
          availableValues[available[optionIndex].value] = true;
        }
        for (var value in filter.values) {
          if (Object.prototype.hasOwnProperty.call(filter.values, value) && availableValues[value]) {
            selectedValues[value] = true;
            selectedCount += 1;
          }
        }
        this.columnFilters[columnIndex] = selectedCount || previousCount === 0 ? { values: selectedValues } : null;
      }
      this.updateFilterButton(columnIndex, available.length);
    }
    this.updateFilterIndicators();
  };

  GridPadrao.prototype.initializeFilterButtons = function () {
    var columnIndex;
    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      this.updateFilterButton(columnIndex, 0);
    }
    this.updateFilterIndicators();
  };

  GridPadrao.prototype.getColumnFilterOptions = function (columnIndex) {
    var values = {};
    var options = [];
    var rowIndex;
    if (this.columnOptionCache[columnIndex]) return this.columnOptionCache[columnIndex];
    for (rowIndex = 0; rowIndex < this.rows.length; rowIndex += 1) {
      var evaluation = this.getRowEvaluation(this.rows[rowIndex]);
      var label = evaluation.texts[columnIndex];
      var value = evaluation.filterValues[columnIndex];
      if (values[value]) continue;
      values[value] = true;
      options.push({ label: label || "(Em branco)", value: value });
    }
    options.sort(function (left, right) {
      if (left.value === "b:") return -1;
      if (right.value === "b:") return 1;
      return left.label.localeCompare(right.label, "pt-BR", { numeric: true, sensitivity: "base" });
    });
    this.columnOptionCache[columnIndex] = options;
    return options;
  };

  GridPadrao.prototype.updateFilterButton = function (columnIndex, totalValues) {
    var button;
    var label;
    var filter;
    var selectedCount;
    if (!this.headers[columnIndex]) return;
    button = this.headers[columnIndex].querySelector(".grid-column-filter");
    if (!button) return;
    label = button.querySelector(".grid-column-filter__label");
    filter = this.columnFilters[columnIndex];
    selectedCount = filter ? objectKeyCount(filter.values) : totalValues;
    label.textContent = filter ? selectedCount + " selecionado" + (selectedCount === 1 ? "" : "s") : "Todos";
    button.title = filter ? selectedCount + " de " + totalValues + " valores selecionados" : "Filtrar pelos valores da coluna";
    button.setAttribute("aria-label", (filter ? selectedCount + " de " + totalValues + " valores selecionados. " : "") + "Filtrar pelos valores da coluna " + (this.headers[columnIndex].getAttribute("data-grid-label") || ""));
    button.classList.toggle("is-active", Boolean(filter));
  };

  GridPadrao.prototype.openValueFilter = function (columnIndex) {
    var panel = this.filterPanel;
    var button = this.headers[columnIndex].querySelector(".grid-column-filter");
    var title = this.headers[columnIndex].getAttribute("data-grid-label") || getCellText(this.headers[columnIndex]);
    var options = this.getColumnFilterOptions(columnIndex);
    var filter = this.columnFilters[columnIndex];
    var list = panel.querySelector(".grid-value-filter__options");
    var search = panel.querySelector('.grid-value-filter__search input');
    var fragment = document.createDocumentFragment();
    var i;
    this.closeValueFilter();
    this.activeFilterColumn = columnIndex;
    panel.querySelector(".grid-value-filter__title").textContent = "Filtrar " + title;
    list.setAttribute("aria-label", "Valores da coluna " + title);
    list.textContent = "";
    for (i = 0; i < options.length; i += 1) {
      var optionLabel = document.createElement("label");
      var checkbox = document.createElement("input");
      var text = document.createElement("span");
      optionLabel.className = "grid-value-filter__option";
      optionLabel.setAttribute("data-grid-filter-search", normalizeText(options[i].label));
      checkbox.type = "checkbox";
      checkbox.value = options[i].value;
      checkbox.checked = !filter || Boolean(filter.values[options[i].value]);
      text.textContent = options[i].label;
      optionLabel.appendChild(checkbox);
      optionLabel.appendChild(text);
      fragment.appendChild(optionLabel);
    }
    list.appendChild(fragment);
    search.value = "";
    panel.querySelector(".grid-value-filter__empty").hidden = options.length > 0;
    panel.querySelector(".grid-value-filter__clear").disabled = !filter;
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    this.headers[columnIndex].classList.add("grid-column-filter-open");
    this.positionValueFilter(button);
    this.updateSelectAllState();
    window.setTimeout(function () { search.focus(); }, 0);
  };

  GridPadrao.prototype.positionValueFilter = function (button) {
    var panel = this.filterPanel;
    var rect;
    var width;
    var left;
    var top;
    if (!panel || panel.hidden || !button) return;
    rect = button.getBoundingClientRect();
    width = panel.offsetWidth || 300;
    left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    top = rect.bottom + 5;
    if (top + panel.offsetHeight > window.innerHeight - 8) top = Math.max(8, rect.top - panel.offsetHeight - 5);
    panel.style.left = left + "px";
    panel.style.top = top + "px";
  };

  GridPadrao.prototype.closeValueFilter = function (restoreFocus) {
    var button;
    if (!this.filterPanel || this.filterPanel.hidden) return;
    if (this.activeFilterColumn >= 0 && this.headers[this.activeFilterColumn]) {
      button = this.headers[this.activeFilterColumn].querySelector(".grid-column-filter");
      if (button) button.setAttribute("aria-expanded", "false");
      this.headers[this.activeFilterColumn].classList.remove("grid-column-filter-open");
    }
    this.filterPanel.hidden = true;
    this.activeFilterColumn = -1;
    if (restoreFocus && button) window.setTimeout(function () { button.focus(); }, 0);
  };

  GridPadrao.prototype.updateSelectAllState = function () {
    var checkboxes = this.filterPanel.querySelectorAll('.grid-value-filter__options input[type="checkbox"]');
    var selectAll = this.filterPanel.querySelector('.grid-value-filter__select-all input');
    var checked = 0;
    var i;
    for (i = 0; i < checkboxes.length; i += 1) if (checkboxes[i].checked) checked += 1;
    selectAll.checked = Boolean(checkboxes.length) && checked === checkboxes.length;
    selectAll.indeterminate = checked > 0 && checked < checkboxes.length;
  };

  GridPadrao.prototype.applyActiveValueFilter = function () {
    var columnIndex = this.activeFilterColumn;
    var checkboxes;
    var selected = {};
    var checked = 0;
    var i;
    if (columnIndex < 0) return;
    checkboxes = this.filterPanel.querySelectorAll('.grid-value-filter__options input[type="checkbox"]');
    for (i = 0; i < checkboxes.length; i += 1) {
      if (checkboxes[i].checked) {
        selected[checkboxes[i].value] = true;
        checked += 1;
      }
    }
    this.columnFilters[columnIndex] = checked === checkboxes.length ? null : { values: selected };
    this.updateFilterButton(columnIndex, checkboxes.length);
    this.closeValueFilter(true);
    this.apply();
  };

  GridPadrao.prototype.clearActiveValueFilter = function () {
    var columnIndex = this.activeFilterColumn;
    if (columnIndex < 0) return;
    this.columnFilters[columnIndex] = null;
    this.updateFilterButton(columnIndex, this.getColumnFilterOptions(columnIndex).length);
    this.closeValueFilter(true);
    this.apply();
  };

  GridPadrao.prototype.updateFilterIndicators = function () {
    var i;
    if (!this.filterRow) return;
    for (i = 0; i < this.headers.length; i += 1) {
      var valueActive = Boolean(this.columnFilters[i]);
      var textActive = Boolean(this.textFilters[i]);
      var active = valueActive || textActive;
      var header = this.headers[i];
      var filterCell = this.filterRow.cells[i];
      header.classList.toggle("grid-column-filter-active", active);
      header.classList.toggle("grid-column-value-filter-active", valueActive);
      header.classList.toggle("grid-column-text-filter-active", textActive);
      header.setAttribute("data-grid-filter-active", active ? "true" : "false");
      if (filterCell) filterCell.classList.toggle("grid-column-text-filter-active", textActive);
    }
  };

  GridPadrao.prototype.updateStickyHeaderOffset = function () {
    var height;
    if (!this.headerRow) return;
    height = this.headerRow.getBoundingClientRect().height || this.headerRow.offsetHeight || 0;
    if (height > 0) this.table.style.setProperty("--data-grid-header-height", height + "px");
  };

  GridPadrao.prototype.installStickyHeaderMeasurement = function () {
    var self = this;
    this.updateStickyHeaderOffset();
    if (typeof window.ResizeObserver === "function") {
      this.headerResizeObserver = new window.ResizeObserver(function () {
        self.updateStickyHeaderOffset();
      });
      this.headerResizeObserver.observe(this.headerRow);
    } else {
      window.addEventListener("resize", function () { self.updateStickyHeaderOffset(); });
    }
  };

  GridPadrao.prototype.enhanceHeaders = function () {
    var i;

    for (i = 0; i < this.headers.length; i += 1) {
      var header = this.headers[i];
      var label = getCellText(header);
      var controls = document.createElement("div");
      var button = document.createElement("button");
      var filterButton = document.createElement("button");
      var pinButton;
      var resizeHandle;

      header.setAttribute("data-grid-label", label);
      header.setAttribute("aria-sort", "none");
      header.setAttribute("draggable", "true");
      header.setAttribute("title", "Arraste para reorganizar. Use Alt + setas para mover pelo teclado.");
      header.textContent = "";
      controls.className = "grid-header-controls";
      button.type = "button";
      button.className = "grid-sort-button";
      button.setAttribute("data-button-icon", "sort");
      button.setAttribute("data-column-index", String(i));
      button.setAttribute("aria-label", "Ordenar por " + label + ". Use Alt e setas para mover a coluna.");
      button.innerHTML = '<span class="grid-sort-button__label"></span><span class="grid-sort-button__indicator" aria-hidden="true"></span>';
      button.querySelector(".grid-sort-button__label").textContent = label;
      filterButton.type = "button";
      filterButton.className = "grid-column-filter";
      filterButton.setAttribute("aria-label", "Filtrar pelos valores da coluna " + label);
      filterButton.setAttribute("aria-haspopup", "dialog");
      filterButton.setAttribute("aria-expanded", "false");
      filterButton.setAttribute("data-column-index", String(i));
      filterButton.setAttribute("draggable", "false");
      filterButton.title = "Filtrar pelos valores da coluna";
      filterButton.innerHTML = '<span class="grid-column-filter__label grid-visually-hidden">Todos</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7z"/></svg>';
      controls.appendChild(button);
      if (this.isColumnPinnable(header)) {
        pinButton = document.createElement("button");
        pinButton.type = "button";
        pinButton.className = "grid-column-pin";
        pinButton.setAttribute("aria-label", "Fixar coluna " + label);
        pinButton.setAttribute("aria-pressed", "false");
        pinButton.setAttribute("data-column-index", String(i));
        pinButton.setAttribute("draggable", "false");
        pinButton.title = "Fixar coluna";
        pinButton.innerHTML = '<span class="grid-visually-hidden">Fixar coluna</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 4 6 6-3.5 1.5-3 3 .5 4.5-1 1-4-5-4-4 1-1 4.5.5 3-3zM9 15l-5 5"/></svg>';
        controls.appendChild(pinButton);
      }
      controls.appendChild(filterButton);
      header.appendChild(controls);
      if (this.isColumnResizable(header)) {
        resizeHandle = document.createElement("span");
        resizeHandle.className = "grid-column-resize-handle";
        resizeHandle.setAttribute("data-grid-resize-key", header.getAttribute("data-grid-column-key"));
        resizeHandle.setAttribute("draggable", "false");
        resizeHandle.setAttribute("role", "separator");
        resizeHandle.setAttribute("aria-orientation", "vertical");
        resizeHandle.setAttribute("aria-label", "Redimensionar coluna " + label);
        resizeHandle.setAttribute("title", "Arraste para redimensionar. Use as setas; Shift altera em passos maiores. Home restaura a largura.");
        resizeHandle.tabIndex = 0;
        header.appendChild(resizeHandle);
        this.updateColumnResizeHandle(header);
      }
    }
  };

  GridPadrao.prototype.bindEvents = function () {
    if (!this.toolbar) return;

    var self = this;
    var search = this.toolbar.querySelector(".grid-search");
    var filterToggle = this.toolbar.querySelector(".grid-toggle-filters");
    var groupSelect = this.toolbar.querySelector(".grid-group-select");
    var optionsToggle = this.toolbar.querySelector(".grid-options__toggle");
    var densityToggle = this.toolbar.querySelector(".grid-density-toggle");
    var heatmapToggle = this.toolbar.querySelector(".grid-heatmap-toggle");
    var exportButton = this.toolbar.querySelector(".grid-export");
    var resetButton = this.toolbar.querySelector(".grid-reset");
    var previousPageButton = this.toolbar.querySelector(".grid-pagination__previous");
    var nextPageButton = this.toolbar.querySelector(".grid-pagination__next");

    search.addEventListener("input", function () {
      self.searchTerm = normalizeText(this.value);
      self.scheduleApply("Aplicando a pesquisa na grade.");
    });

    filterToggle.addEventListener("click", function () {
      self.filtersVisible = !self.filtersVisible;
      self.filterRow.hidden = !self.filtersVisible;
      this.setAttribute("aria-pressed", self.filtersVisible ? "true" : "false");
      this.setAttribute("aria-expanded", self.filtersVisible ? "true" : "false");
      this.classList.toggle("is-active", self.filtersVisible);
      self.updateStickyHeaderOffset();
      if (self.filtersVisible) {
        var firstInput = self.filterRow.querySelector(".grid-column-text-filter__input");
        if (firstInput) firstInput.focus();
      }
    });

    groupSelect.addEventListener("change", function () {
      self.groupColumn = this.value === "" ? -1 : parseInt(this.value, 10);
      runGridInteraction(function () { self.apply(); }, "Agrupando os registros da grade.");
    });

    optionsToggle.addEventListener("click", function (event) {
      var willOpen = self.optionsPanel.hidden;
      event.stopPropagation();
      self.closeValueFilter();
      closeOtherPanels(self.optionsPanel);
      self.optionsPanel.hidden = !willOpen;
      this.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen) groupSelect.focus();
    });

    this.optionsPanel.addEventListener("click", function (event) {
      event.stopPropagation();
    });

    this.columnsPanel.addEventListener("change", function (event) {
      var input = event.target;
      var index;
      if (!input || !input.hasAttribute("data-column-index")) return;
      index = parseInt(input.getAttribute("data-column-index"), 10);
      self.hiddenColumns[index] = !input.checked;
      runGridInteraction(function () {
        self.applyColumnVisibility();
        self.applyPinnedColumns();
        self.persistColumnOrder();
      }, "Atualizando as colunas apresentadas.");
    });

    densityToggle.addEventListener("click", function () {
      var selectedButton = this;
      runGridInteraction(function () {
        var compact = !self.table.classList.contains("grid-density-compact");
        self.table.classList.toggle("grid-density-compact", compact);
        selectedButton.setAttribute("aria-pressed", compact ? "true" : "false");
        selectedButton.querySelector("span").textContent = compact ? "Densidade confortável" : "Densidade compacta";
        self.updateStickyHeaderOffset();
      }, "Atualizando a densidade da grade.");
    });

    if (heatmapToggle) {
      heatmapToggle.addEventListener("click", function () {
        runGridInteraction(function () {
          self.heatmapEnabled = !self.heatmapEnabled;
          self.updateHeatmapToggle();
          self.applyHeatmap(self.filteredRows);
          self.persistColumnOrder();
        }, "Atualizando o mapa de calor da grade.");
      });
    }

    exportButton.addEventListener("click", function () {
      runGridInteraction(function () { self.exportXlsx(); }, "Preparando a exportação da grade.");
    });

    resetButton.addEventListener("click", function () {
      runGridInteraction(function () { self.reset(); }, "Restaurando as configurações da grade.");
    });

    previousPageButton.addEventListener("click", function () {
      if (self.currentPage <= 1) return;
      self.currentPage -= 1;
      self.renderCurrentPage();
    });

    nextPageButton.addEventListener("click", function () {
      if (self.currentPage >= self.getPageCount()) return;
      self.currentPage += 1;
      self.renderCurrentPage();
    });

    this.filterRow.addEventListener("input", function (event) {
      var input = event.target;
      var index;
      if (!input || !input.classList.contains("grid-column-text-filter__input")) return;
      index = parseInt(input.getAttribute("data-column-index"), 10);
      self.textFilters[index] = normalizeText(input.value);
      self.scheduleApply("Aplicando o filtro de texto da coluna.");
    });

    this.filterPanel.addEventListener("click", function (event) {
      event.stopPropagation();
    });

    this.filterPanel.querySelector('.grid-value-filter__search input').addEventListener("input", function () {
      var term = normalizeText(this.value);
      var options = self.filterPanel.querySelectorAll(".grid-value-filter__option");
      var visible = 0;
      var i;
      for (i = 0; i < options.length; i += 1) {
        var matches = !term || options[i].getAttribute("data-grid-filter-search").indexOf(term) >= 0;
        options[i].hidden = !matches;
        if (matches) visible += 1;
      }
      self.filterPanel.querySelector(".grid-value-filter__empty").hidden = visible > 0;
    });

    this.filterPanel.querySelector(".grid-value-filter__options").addEventListener("change", function (event) {
      if (event.target && event.target.type === "checkbox") self.updateSelectAllState();
    });

    this.filterPanel.querySelector('.grid-value-filter__select-all input').addEventListener("change", function () {
      var checked = this.checked;
      var checkboxes = self.filterPanel.querySelectorAll('.grid-value-filter__options input[type="checkbox"]');
      var i;
      for (i = 0; i < checkboxes.length; i += 1) checkboxes[i].checked = checked;
      self.updateSelectAllState();
    });

    this.filterPanel.querySelector(".grid-value-filter__apply").addEventListener("click", function () {
      runGridInteraction(function () { self.applyActiveValueFilter(); }, "Aplicando os filtros da grade.");
    });
    this.filterPanel.querySelector(".grid-value-filter__clear").addEventListener("click", function () {
      runGridInteraction(function () { self.clearActiveValueFilter(); }, "Limpando o filtro da coluna.");
    });
    this.filterPanel.querySelector(".grid-value-filter__cancel").addEventListener("click", function () { self.closeValueFilter(true); });
    this.filterPanel.querySelector(".grid-value-filter__close").addEventListener("click", function () { self.closeValueFilter(true); });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && self.filterPanel && !self.filterPanel.hidden) self.closeValueFilter(true);
    });

    this.headerRow.addEventListener("click", function (event) {
      var filterButton = closestByClass(event.target, "grid-column-filter");
      var pinButton = closestByClass(event.target, "grid-column-pin");
      var button = closestByClass(event.target, "grid-sort-button");
      var header;
      var columnIndex;
      if (self.suppressHeaderClick) return;
      if (pinButton && pinButton.hasAttribute("data-column-index")) {
        event.preventDefault();
        event.stopPropagation();
        columnIndex = parseInt(pinButton.getAttribute("data-column-index"), 10);
        runGridInteraction(function () { self.togglePinnedColumn(columnIndex); }, "Atualizando a fixação da coluna.");
        return;
      }
      if (filterButton && filterButton.hasAttribute("data-column-index")) {
        event.preventDefault();
        event.stopPropagation();
        columnIndex = parseInt(filterButton.getAttribute("data-column-index"), 10);
        if (self.activeFilterColumn === columnIndex && !self.filterPanel.hidden) {
          self.closeValueFilter();
        } else {
          self.openValueFilter(columnIndex);
        }
        return;
      }
      if (!button) return;
      header = closestHeaderCell(button, self.headerRow);
      columnIndex = header ? Array.prototype.indexOf.call(self.headerRow.cells, header) : -1;
      if (columnIndex >= 0) {
        runGridInteraction(function () { self.sortBy(columnIndex); }, "Ordenando os registros da grade.");
      }
    });

    this.bindColumnResizing();
    this.bindColumnReordering();

    document.addEventListener("click", function () {
      self.optionsPanel.hidden = true;
      optionsToggle.setAttribute("aria-expanded", "false");
      self.closeValueFilter();
    });

    window.addEventListener("resize", function () {
      self.closeValueFilter();
      self.applyPinnedColumns();
    });
    var tableWrap = closestByClass(this.table, "table-wrap");
    if (tableWrap) tableWrap.addEventListener("scroll", function () { self.closeValueFilter(); });
  };

  GridPadrao.prototype.bindColumnResizing = function () {
    var self = this;
    var finishResize = function () {
      var header;
      if (!self.resizeColumnKey) return;
      if (self.resizeFrame) {
        window.cancelAnimationFrame(self.resizeFrame);
        self.resizeFrame = 0;
      }
      self.resizeColumn(self.resizeColumnKey, self.resizePendingWidth, true);
      header = findHeaderByColumnKey(self.headers, self.resizeColumnKey);
      if (header) {
        header.classList.remove("grid-column-resizing");
        header.setAttribute("draggable", self.resizePreviousDraggable);
      }
      document.body.classList.remove("grid-is-column-resizing");
      self.resizeColumnKey = "";
      self.resizePreviousDraggable = "";
      self.suppressHeaderClick = true;
      window.setTimeout(function () { self.suppressHeaderClick = false; }, 0);
    };

    this.headerRow.addEventListener("pointerdown", function (event) {
      var handle = closestByClass(event.target, "grid-column-resize-handle");
      var header;
      if (!handle || (typeof event.button === "number" && event.button !== 0)) return;
      header = closestHeaderCell(handle, self.headerRow);
      if (!header) return;
      event.preventDefault();
      event.stopPropagation();
      self.resizeColumnKey = header.getAttribute("data-grid-column-key");
      self.resizeStartX = event.clientX;
      self.resizeStartWidth = Math.round(header.getBoundingClientRect().width);
      self.resizePendingWidth = self.resizeStartWidth;
      self.resizePreviousDraggable = header.getAttribute("draggable") || "false";
      header.setAttribute("draggable", "false");
      header.classList.add("grid-column-resizing");
      document.body.classList.add("grid-is-column-resizing");
      if (handle.setPointerCapture && event.pointerId != null) handle.setPointerCapture(event.pointerId);
    });

    document.addEventListener("pointermove", function (event) {
      if (!self.resizeColumnKey) return;
      self.resizePendingWidth = self.resizeStartWidth + event.clientX - self.resizeStartX;
      if (self.resizeFrame) return;
      self.resizeFrame = window.requestAnimationFrame(function () {
        self.resizeFrame = 0;
        self.resizeColumn(self.resizeColumnKey, self.resizePendingWidth, false);
      });
    });

    document.addEventListener("pointerup", finishResize);
    document.addEventListener("pointercancel", finishResize);

    this.headerRow.addEventListener("keydown", function (event) {
      var handle = closestByClass(event.target, "grid-column-resize-handle");
      var header;
      var key;
      var currentWidth;
      var step;
      if (!handle || (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home")) return;
      header = closestHeaderCell(handle, self.headerRow);
      if (!header) return;
      key = header.getAttribute("data-grid-column-key");
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Home") {
        self.resetColumnWidth(key, true);
        return;
      }
      currentWidth = self.columnWidths[key] || Math.round(header.getBoundingClientRect().width);
      step = event.shiftKey ? 25 : 10;
      self.resizeColumn(key, currentWidth + (event.key === "ArrowLeft" ? -step : step), true);
    });

    this.headerRow.addEventListener("dblclick", function (event) {
      var handle = closestByClass(event.target, "grid-column-resize-handle");
      var header;
      if (!handle) return;
      header = closestHeaderCell(handle, self.headerRow);
      if (!header) return;
      event.preventDefault();
      event.stopPropagation();
      self.resetColumnWidth(header.getAttribute("data-grid-column-key"), true);
    });
  };

  GridPadrao.prototype.bindColumnReordering = function () {
    var self = this;

    this.headerRow.addEventListener("dragstart", function (event) {
      var header = closestHeaderCell(event.target, self.headerRow);
      if (!header) return;
      self.dragColumnKey = header.getAttribute("data-grid-column-key");
      self.suppressHeaderClick = true;
      header.classList.add("grid-column-dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", self.dragColumnKey);
      }
    });

    this.headerRow.addEventListener("dragover", function (event) {
      var header = closestHeaderCell(event.target, self.headerRow);
      var rect;
      if (!header || !self.dragColumnKey || header.getAttribute("data-grid-column-key") === self.dragColumnKey) return;
      event.preventDefault();
      rect = header.getBoundingClientRect();
      self.clearColumnDropIndicators();
      self.dropColumnKey = header.getAttribute("data-grid-column-key");
      self.dropAfter = event.clientX > rect.left + rect.width / 2;
      header.classList.add(self.dropAfter ? "grid-column-drop-after" : "grid-column-drop-before");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });

    this.headerRow.addEventListener("drop", function (event) {
      var draggedKey = self.dragColumnKey;
      var targetKey = self.dropColumnKey;
      var dropAfter = self.dropAfter;
      event.preventDefault();
      self.clearColumnDragState();
      if (draggedKey && targetKey && draggedKey !== targetKey) {
        self.moveColumnKey(draggedKey, targetKey, dropAfter);
      }
    });

    this.headerRow.addEventListener("dragend", function () {
      self.clearColumnDragState();
    });

    this.headerRow.addEventListener("keydown", function (event) {
      var button = closestByClass(event.target, "grid-sort-button");
      var header;
      var key;
      var order;
      var index;
      var targetIndex;

      if (!button || !event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      header = closestHeaderCell(button, self.headerRow);
      key = header ? header.getAttribute("data-grid-column-key") : "";
      order = self.getColumnOrder();
      index = order.indexOf(key);
      targetIndex = event.key === "ArrowLeft" ? index - 1 : index + 1;
      if (index < 0 || targetIndex < 0 || targetIndex >= order.length) return;

      event.preventDefault();
      order.splice(index, 1);
      order.splice(targetIndex, 0, key);
      runGridInteraction(function () {
        self.applyColumnOrder(order, true);
        header = findHeaderByColumnKey(self.headers, key);
        if (header && header.querySelector(".grid-sort-button")) header.querySelector(".grid-sort-button").focus();
      }, "Reorganizando as colunas da grade.");
    });
  };

  GridPadrao.prototype.moveColumnKey = function (draggedKey, targetKey, after) {
    var order = this.getColumnOrder();
    var draggedIndex = order.indexOf(draggedKey);
    var targetIndex;

    if (draggedIndex < 0) return;
    order.splice(draggedIndex, 1);
    targetIndex = order.indexOf(targetKey);
    if (targetIndex < 0) return;
    order.splice(targetIndex + (after ? 1 : 0), 0, draggedKey);
    var self = this;
    runGridInteraction(function () { self.applyColumnOrder(order, true); }, "Reorganizando as colunas da grade.");
  };

  GridPadrao.prototype.scheduleApply = function (message) {
    var self = this;
    if (this.interactionTimer) window.clearTimeout(this.interactionTimer);
    this.interactionTimer = window.setTimeout(function () {
      self.interactionTimer = 0;
      runGridInteraction(function () { self.apply(); }, message);
    }, 180);
  };

  GridPadrao.prototype.clearColumnDropIndicators = function () {
    var marked = this.headerRow.querySelectorAll(".grid-column-drop-before, .grid-column-drop-after");
    var i;
    for (i = 0; i < marked.length; i += 1) {
      marked[i].classList.remove("grid-column-drop-before");
      marked[i].classList.remove("grid-column-drop-after");
    }
  };

  GridPadrao.prototype.clearColumnDragState = function () {
    var self = this;
    var dragging = this.headerRow.querySelectorAll(".grid-column-dragging");
    var i;
    for (i = 0; i < dragging.length; i += 1) dragging[i].classList.remove("grid-column-dragging");
    this.clearColumnDropIndicators();
    this.dragColumnKey = "";
    this.dropColumnKey = "";
    this.dropAfter = false;
    window.setTimeout(function () {
      self.suppressHeaderClick = false;
    }, 0);
  };

  GridPadrao.prototype.sortBy = function (columnIndex) {
    if (this.sortColumn === columnIndex) {
      this.sortDirection *= -1;
    } else {
      this.sortColumn = columnIndex;
      this.sortDirection = 1;
    }
    this.updateSortIndicators();
    this.apply();
  };

  GridPadrao.prototype.updateSortIndicators = function () {
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      var header = this.headers[i];
      var indicator = header.querySelector(".grid-sort-button__indicator");
      if (i === this.sortColumn) {
        var ascending = this.sortDirection === 1;
        header.setAttribute("aria-sort", ascending ? "ascending" : "descending");
        indicator.className = "grid-sort-button__indicator " + (ascending ? "is-ascending" : "is-descending");
      } else {
        header.setAttribute("aria-sort", "none");
        indicator.className = "grid-sort-button__indicator";
      }
    }
  };

  GridPadrao.prototype.apply = function () {
    var visibleRows = [];
    var hiddenRows = [];
    var fragment = document.createDocumentFragment();
    var i;

    this.updateFilterIndicators();
    removeRowsByClass(this.tbody, "grid-group-row");
    removeRowsByClass(this.tbody, "grid-no-results");

    for (i = 0; i < this.rows.length; i += 1) {
      (this.rowMatches(this.rows[i]) ? visibleRows : hiddenRows).push(this.rows[i]);
    }

    if (this.sortColumn >= 0) visibleRows.sort(this.compareRows.bind(this));

    this.filteredRows = visibleRows;
    this.applyHeatmap(visibleRows);
    if (this.pageSize) {
      this.currentPage = 1;
      this.renderCurrentPage();
      this.updateTotals(visibleRows);
      return;
    }

    if (this.groupColumn >= 0 && visibleRows.length) {
      this.appendGroupedRows(visibleRows, fragment);
    } else {
      for (i = 0; i < visibleRows.length; i += 1) {
        visibleRows[i].style.display = "";
        fragment.appendChild(visibleRows[i]);
      }
    }

    for (i = 0; i < hiddenRows.length; i += 1) {
      hiddenRows[i].style.display = "none";
      fragment.appendChild(hiddenRows[i]);
    }
    this.tbody.appendChild(fragment);

    if (!visibleRows.length && this.rows.length) this.appendNoResults();
    if (this.columnVisibilityDirty || this.groupColumn >= 0) this.applyColumnVisibility();
    if (this.pinnedLayoutDirty || this.groupColumn >= 0) this.applyPinnedColumns();
    this.updateTotals(visibleRows);
    this.updateStatus(visibleRows.length);
  };

  GridPadrao.prototype.updateHeatmapToggle = function () {
    var button = this.toolbar ? this.toolbar.querySelector(".grid-heatmap-toggle") : null;
    var enabled = this.heatmapEnabled;
    if (!button) return;
    button.setAttribute("aria-pressed", enabled ? "true" : "false");
    button.setAttribute("aria-label", enabled ? "Desligar mapa de calor" : "Ativar mapa de calor");
    button.setAttribute("title", enabled ? "Desligar mapa de calor" : "Ativar mapa de calor");
    button.classList.toggle("is-active", enabled);
    button.querySelector("span").textContent = enabled ? "Desligar mapa" : "Ativar mapa";
  };

  GridPadrao.prototype.applyHeatmap = function (rows) {
    var numericColumns = [];
    var columnIndex;
    var rowIndex;

    if (!this.heatmapControlEnabled) this.heatmapEnabled = false;
    this.table.classList.toggle("grid-heatmap-active", this.heatmapEnabled);
    for (rowIndex = 0; rowIndex < this.rows.length; rowIndex += 1) {
      for (columnIndex = 0; columnIndex < this.rows[rowIndex].cells.length; columnIndex += 1) {
        this.rows[rowIndex].cells[columnIndex].classList.remove("grid-heat-cell");
        this.rows[rowIndex].cells[columnIndex].style.removeProperty("--data-grid-heat-intensity");
      }
    }
    if (!this.heatmapEnabled || !rows || !rows.length) return;

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      var format = this.headers[columnIndex].getAttribute("data-grid-format");
      var heatmapEligible = this.headers[columnIndex].getAttribute("data-grid-heatmap") !== "false";
      if (heatmapEligible && (format === "decimal" || format === "integer" || format === "number")) {
        numericColumns.push(columnIndex);
      }
    }

    if (this.heatmapAxis === "row") {
      for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        var rowValues = [];
        var rowMinimum = Infinity;
        var rowMaximum = -Infinity;
        for (var rowColumnIndex = 0; rowColumnIndex < numericColumns.length; rowColumnIndex += 1) {
          columnIndex = numericColumns[rowColumnIndex];
          var rowComparable = getComparableTextValue(getCellText(rows[rowIndex].cells[columnIndex]));
          if (rowComparable.type !== "number") continue;
          rowMinimum = Math.min(rowMinimum, rowComparable.value);
          rowMaximum = Math.max(rowMaximum, rowComparable.value);
          rowValues.push({ cell: rows[rowIndex].cells[columnIndex], value: rowComparable.value });
        }
        for (var rowValueIndex = 0; rowValueIndex < rowValues.length; rowValueIndex += 1) {
          var rowRatio = rowMaximum === rowMinimum ? 0.5 : (rowValues[rowValueIndex].value - rowMinimum) / (rowMaximum - rowMinimum);
          rowValues[rowValueIndex].cell.classList.add("grid-heat-cell");
          rowValues[rowValueIndex].cell.style.setProperty("--data-grid-heat-intensity", (0.06 + rowRatio * 0.22).toFixed(3));
        }
      }
      return;
    }

    for (var numericIndex = 0; numericIndex < numericColumns.length; numericIndex += 1) {
      columnIndex = numericColumns[numericIndex];
      var values = [];
      var minimum = Infinity;
      var maximum = -Infinity;
      for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        var comparable = getComparableTextValue(getCellText(rows[rowIndex].cells[columnIndex]));
        if (comparable.type !== "number") continue;
        minimum = Math.min(minimum, comparable.value);
        maximum = Math.max(maximum, comparable.value);
        values.push({ cell: rows[rowIndex].cells[columnIndex], value: comparable.value });
      }
      for (var valueIndex = 0; valueIndex < values.length; valueIndex += 1) {
        var ratio = maximum === minimum ? 0.5 : (values[valueIndex].value - minimum) / (maximum - minimum);
        values[valueIndex].cell.classList.add("grid-heat-cell");
        values[valueIndex].cell.style.setProperty("--data-grid-heat-intensity", (0.06 + ratio * 0.22).toFixed(3));
      }
    }
  };

  GridPadrao.prototype.getPageCount = function () {
    return this.pageSize ? Math.max(Math.ceil(this.filteredRows.length / this.pageSize), 1) : 1;
  };

  GridPadrao.prototype.getRenderedRows = function () {
    return this.pageSize
      ? Array.prototype.slice.call(this.tbody.querySelectorAll("tr.grid-data-row"))
      : this.rows;
  };

  GridPadrao.prototype.renderCurrentPage = function () {
    var pageCount = this.getPageCount();
    var renderedRows = this.getRenderedRows();
    var fragment = document.createDocumentFragment();
    var start;
    var pageRows;
    var i;

    removeRowsByClass(this.tbody, "grid-group-row");
    removeRowsByClass(this.tbody, "grid-no-results");
    for (i = 0; i < renderedRows.length; i += 1) this.rowStore.appendChild(renderedRows[i]);

    this.currentPage = Math.min(Math.max(this.currentPage, 1), pageCount);
    start = (this.currentPage - 1) * this.pageSize;
    pageRows = this.filteredRows.slice(start, start + this.pageSize);
    if (this.groupColumn >= 0 && pageRows.length) {
      this.appendGroupedRows(pageRows, fragment);
    } else {
      for (i = 0; i < pageRows.length; i += 1) {
        pageRows[i].style.display = "";
        fragment.appendChild(pageRows[i]);
      }
    }
    this.tbody.appendChild(fragment);
    if (!pageRows.length && this.rows.length) this.appendNoResults();

    this.applyColumnWidths();
    this.columnVisibilityDirty = true;
    this.pinnedLayoutDirty = true;
    this.applyColumnVisibility();
    this.applyPinnedColumns();
    this.updatePagination();
    this.updateStatus(this.filteredRows.length);
  };

  GridPadrao.prototype.updatePagination = function () {
    var pageCount;
    var start;
    var end;
    var label;
    if (!this.paginationElement) return;
    this.paginationElement.hidden = !this.pageSize;
    if (!this.pageSize) return;
    pageCount = this.getPageCount();
    start = this.filteredRows.length ? (this.currentPage - 1) * this.pageSize + 1 : 0;
    end = Math.min(this.currentPage * this.pageSize, this.filteredRows.length);
    label = this.paginationElement.querySelector(".grid-pagination__label");
    label.textContent = start + "–" + end + " de " + this.filteredRows.length;
    this.paginationElement.querySelector(".grid-pagination__previous").disabled = this.currentPage <= 1;
    this.paginationElement.querySelector(".grid-pagination__next").disabled = this.currentPage >= pageCount;
  };

  GridPadrao.prototype.installRowCacheInvalidation = function () {
    var self = this;
    if (typeof window.MutationObserver !== "function") return;
    new window.MutationObserver(function (mutations) {
      var i;
      for (i = 0; i < mutations.length; i += 1) {
        var target = mutations[i].target.nodeType === 1 ? mutations[i].target : mutations[i].target.parentNode;
        var row = closestByClass(target, "grid-data-row");
        var rowIndex;
        if (!row) continue;
        rowIndex = parseInt(row.getAttribute("data-grid-original-index"), 10);
        if (!isNaN(rowIndex)) {
          self.rowEvaluationCache[rowIndex] = null;
          self.columnOptionCache = [];
        }
      }
    }).observe(this.tbody, { childList: true, characterData: true, subtree: true });
  };

  GridPadrao.prototype.getRowEvaluation = function (row) {
    var rowIndex = parseInt(row.getAttribute("data-grid-original-index"), 10);
    var cached = this.rowEvaluationCache[rowIndex];
    var texts = [];
    var normalized = [];
    var filterValues = [];
    var i;

    if (cached) return cached;
    for (i = 0; i < row.cells.length; i += 1) {
      var text = getCellText(row.cells[i]);
      var normalizedText = normalizeText(text);
      texts.push(text);
      normalized.push(normalizedText);
      filterValues.push(text ? "v:" + normalizedText : "b:");
    }
    cached = {
      texts: texts,
      normalized: normalized,
      filterValues: filterValues,
      searchText: normalized.join(" "),
      comparable: {},
      numeric: {}
    };
    this.rowEvaluationCache[rowIndex] = cached;
    return cached;
  };

  GridPadrao.prototype.rowMatches = function (row) {
    var evaluation = this.getRowEvaluation(row);
    var i;

    if (this.searchTerm && evaluation.searchText.indexOf(this.searchTerm) === -1) return false;

    for (i = 0; i < this.columnFilters.length; i += 1) {
      if (!this.columnFilters[i]) continue;
      if (!this.columnFilters[i].values[evaluation.filterValues[i]]) return false;
    }
    for (i = 0; i < this.textFilters.length; i += 1) {
      if (!this.textFilters[i]) continue;
      if (evaluation.normalized[i].indexOf(this.textFilters[i]) === -1) return false;
    }
    return true;
  };

  GridPadrao.prototype.compareRows = function (rowA, rowB) {
    var evaluationA = this.getRowEvaluation(rowA);
    var evaluationB = this.getRowEvaluation(rowB);
    var valueA = evaluationA.comparable[this.sortColumn];
    var valueB = evaluationB.comparable[this.sortColumn];
    var comparison;

    if (!valueA) {
      valueA = getComparableTextValue(evaluationA.texts[this.sortColumn]);
      evaluationA.comparable[this.sortColumn] = valueA;
    }
    if (!valueB) {
      valueB = getComparableTextValue(evaluationB.texts[this.sortColumn]);
      evaluationB.comparable[this.sortColumn] = valueB;
    }

    if (valueA.type === valueB.type && valueA.type !== "text") {
      comparison = valueA.value - valueB.value;
    } else {
      comparison = String(valueA.value).localeCompare(String(valueB.value), "pt-BR", { numeric: true, sensitivity: "base" });
    }

    if (comparison === 0) {
      comparison = parseInt(rowA.getAttribute("data-grid-original-index"), 10) - parseInt(rowB.getAttribute("data-grid-original-index"), 10);
    }
    return comparison * this.sortDirection;
  };

  GridPadrao.prototype.appendGroupedRows = function (rows, fragment) {
    var groups = {};
    var keys = [];
    var groupHeader = this.headers[this.groupColumn];
    var groupHeaderLabel = groupHeader ? groupHeader.getAttribute("data-grid-label") || getCellText(groupHeader) : "Grupo";
    var i;

    for (i = 0; i < rows.length; i += 1) {
      var label = this.getRowEvaluation(rows[i]).texts[this.groupColumn] || "Sem valor";
      var key = "$" + normalizeText(label);
      if (!groups[key]) {
        groups[key] = { label: label, rows: [] };
        keys.push(key);
      }
      groups[key].rows.push(rows[i]);
    }

    for (i = 0; i < keys.length; i += 1) {
      var group = groups[keys[i]];
      var groupRow = document.createElement("tr");
      var labelColumn = this.getGroupLabelColumn();
      var columnIndex;
      var rowIndex;

      groupRow.className = "grid-group-row";
      groupRow.setAttribute("aria-label", groupHeaderLabel + ": " + group.label + ", " + group.rows.length + (group.rows.length === 1 ? " registro" : " registros"));
      for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
        var groupCell = document.createElement("td");
        var totalDefinition = this.getTotalDefinition(columnIndex);
        var columnKey = this.headers[columnIndex].getAttribute("data-grid-column-key");
        groupCell.setAttribute("data-grid-column-key", columnKey);

        if (columnIndex === labelColumn) {
          groupCell.className = "grid-group-label-cell";
          groupCell.textContent = groupHeaderLabel + ": " + group.label + " (" + group.rows.length + (group.rows.length === 1 ? " registro)" : " registros)");
          groupCell.title = groupCell.textContent;
        } else if (totalDefinition) {
          groupCell.className = "grid-group-total-cell";
          groupCell.textContent = formatTotalValue(totalDefinition, this.headers[columnIndex], this.calculateTotalValue(totalDefinition, group.rows));
          groupCell.title = "Subtotal de " + (this.headers[columnIndex].getAttribute("data-grid-label") || "coluna") + " neste grupo";
        }
        groupRow.appendChild(groupCell);
      }
      fragment.appendChild(groupRow);

      for (rowIndex = 0; rowIndex < group.rows.length; rowIndex += 1) {
        group.rows[rowIndex].style.display = "";
        fragment.appendChild(group.rows[rowIndex]);
      }
    }
  };

  GridPadrao.prototype.getGroupLabelColumn = function () {
    var i;
    if (!this.hiddenColumns[this.groupColumn] && !this.getTotalDefinition(this.groupColumn)) return this.groupColumn;
    for (i = 0; i < this.headers.length; i += 1) {
      if (!this.hiddenColumns[i] && !this.getTotalDefinition(i)) return i;
    }
    for (i = 0; i < this.headers.length; i += 1) if (!this.hiddenColumns[i]) return i;
    return 0;
  };

  GridPadrao.prototype.getTotalDefinition = function (columnIndex) {
    var key = this.headers[columnIndex] && this.headers[columnIndex].getAttribute("data-grid-column-key");
    var footerIndex;
    var cellIndex;
    if (!key) return null;
    for (footerIndex = 0; footerIndex < this.footerRows.length; footerIndex += 1) {
      for (cellIndex = 0; cellIndex < this.footerRows[footerIndex].cells.length; cellIndex += 1) {
        var footerCell = this.footerRows[footerIndex].cells[cellIndex];
        if (footerCell.getAttribute("data-grid-column-key") === key && footerCell.getAttribute("data-grid-total")) return footerCell;
      }
    }
    return null;
  };

  GridPadrao.prototype.calculateTotalValue = function (totalCell, rows) {
    var operation = totalCell.getAttribute("data-grid-total");
    var headerIndex = findHeaderIndexByColumnKey(this.headers, totalCell.getAttribute("data-grid-column-key"));
    var rowIndex;
    var total = 0;
    if (operation === "sum" && headerIndex >= 0) {
      for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) total += this.getNumericRowValue(rows[rowIndex], headerIndex);
    } else if (operation === "ratio") {
      var numeratorIndex = findHeaderIndexByColumnKey(this.headers, totalCell.getAttribute("data-grid-total-numerator"));
      var denominatorIndex = findHeaderIndexByColumnKey(this.headers, totalCell.getAttribute("data-grid-total-denominator"));
      var numerator = 0;
      var denominator = 0;
      if (numeratorIndex >= 0 && denominatorIndex >= 0) {
        for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
          numerator += this.getNumericRowValue(rows[rowIndex], numeratorIndex);
          denominator += this.getNumericRowValue(rows[rowIndex], denominatorIndex);
        }
      }
      total = denominator ? numerator / denominator : 0;
    }
    return total;
  };

  GridPadrao.prototype.getNumericRowValue = function (row, columnIndex) {
    var evaluation = this.getRowEvaluation(row);
    if (!Object.prototype.hasOwnProperty.call(evaluation.numeric, columnIndex)) {
      evaluation.numeric[columnIndex] = getNumericTextValue(evaluation.texts[columnIndex]);
    }
    return evaluation.numeric[columnIndex];
  };

  GridPadrao.prototype.appendNoResults = function () {
    var row = document.createElement("tr");
    var cell = document.createElement("td");
    row.className = "grid-no-results";
    cell.colSpan = this.getVisibleColumnCount();
    cell.textContent = "Nenhum registro corresponde aos filtros aplicados.";
    row.appendChild(cell);
    this.tbody.insertBefore(row, this.tbody.firstChild);
  };

  GridPadrao.prototype.applyColumnVisibility = function () {
    var columnIndex;
    var rowIndex;
    var groupRows = this.tbody.querySelectorAll(".grid-group-row");
    var renderedRows = this.getRenderedRows();
    var specialRows;
    var i;

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      var hidden = Boolean(this.hiddenColumns[columnIndex]);
      this.headers[columnIndex].style.display = hidden ? "none" : "";
      this.filterRow.cells[columnIndex].style.display = hidden ? "none" : "";
      for (rowIndex = 0; rowIndex < renderedRows.length; rowIndex += 1) {
        renderedRows[rowIndex].cells[columnIndex].style.display = hidden ? "none" : "";
      }
      for (rowIndex = 0; rowIndex < groupRows.length; rowIndex += 1) {
        if (groupRows[rowIndex].cells[columnIndex]) groupRows[rowIndex].cells[columnIndex].style.display = hidden ? "none" : "";
      }
      for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
        if (this.footerRows[rowIndex].cells[columnIndex]) {
          this.footerRows[rowIndex].cells[columnIndex].style.display = hidden ? "none" : "";
        }
      }
    }

    specialRows = this.tbody.querySelectorAll(".grid-no-results");
    for (i = 0; i < specialRows.length; i += 1) specialRows[i].cells[0].colSpan = this.getVisibleColumnCount();
    this.columnVisibilityDirty = false;
  };

  GridPadrao.prototype.togglePinnedColumn = function (columnIndex) {
    var header = this.headers[columnIndex];
    var key;
    var order;
    var origin;
    var pinned;
    if (!this.isColumnPinnable(header)) return;
    key = header.getAttribute("data-grid-column-key");
    pinned = !this.pinnedColumns[key];
    order = this.getColumnOrder();
    if (pinned) {
      this.pinnedOrigins[key] = order.slice();
      this.pinnedColumns[key] = true;
    } else {
      origin = this.pinnedOrigins[key];
      delete this.pinnedColumns[key];
      delete this.pinnedOrigins[key];
      order = this.restoreUnpinnedColumnPosition(key, order, origin);
    }
    this.applyColumnOrder(order, true);
    dispatchGridEvent(this.table, "sankhya:grid-column-pin", { key: key, pinned: pinned });
  };

  GridPadrao.prototype.applyPinnedColumns = function () {
    var left = 0;
    var pinnedIndexes = [];
    var groupRows = this.tbody.querySelectorAll(".grid-group-row");
    var renderedRows = this.getRenderedRows();
    var columnIndex;
    var rowIndex;
    var i;

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      this.clearPinnedCell(this.headers[columnIndex]);
      this.clearPinnedCell(this.filterRow.cells[columnIndex]);
      for (rowIndex = 0; rowIndex < renderedRows.length; rowIndex += 1) this.clearPinnedCell(renderedRows[rowIndex].cells[columnIndex]);
      for (rowIndex = 0; rowIndex < groupRows.length; rowIndex += 1) this.clearPinnedCell(groupRows[rowIndex].cells[columnIndex]);
      for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
        if (this.footerRows[rowIndex].cells[columnIndex]) this.clearPinnedCell(this.footerRows[rowIndex].cells[columnIndex]);
      }
    }

    for (columnIndex = 0; columnIndex < this.headers.length; columnIndex += 1) {
      var header = this.headers[columnIndex];
      var key = header.getAttribute("data-grid-column-key");
      var width;
      if (this.hiddenColumns[columnIndex] || !this.pinnedColumns[key]) continue;
      pinnedIndexes.push(columnIndex);
      this.pinCell(this.headers[columnIndex], left);
      this.pinCell(this.filterRow.cells[columnIndex], left);
      for (rowIndex = 0; rowIndex < renderedRows.length; rowIndex += 1) this.pinCell(renderedRows[rowIndex].cells[columnIndex], left);
      for (rowIndex = 0; rowIndex < groupRows.length; rowIndex += 1) this.pinCell(groupRows[rowIndex].cells[columnIndex], left);
      for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
        if (this.footerRows[rowIndex].cells[columnIndex]) this.pinCell(this.footerRows[rowIndex].cells[columnIndex], left);
      }
      width = this.columnWidths[key] || Math.round(header.getBoundingClientRect().width) || header.offsetWidth || 0;
      left += width;
    }

    if (pinnedIndexes.length) {
      columnIndex = pinnedIndexes[pinnedIndexes.length - 1];
      this.markLastPinnedColumn(columnIndex);
    }
    this.table.classList.toggle("grid-has-pinned-columns", pinnedIndexes.length > 0);
    this.updatePinnedIndicators();
    this.pinnedLayoutDirty = false;
  };

  GridPadrao.prototype.pinCell = function (cell, left) {
    if (!cell) return;
    cell.classList.add("grid-column-pinned");
    cell.style.left = left + "px";
  };

  GridPadrao.prototype.clearPinnedCell = function (cell) {
    var managed;
    if (!cell) return;
    managed = cell.classList.contains("grid-column-pinned") || cell.classList.contains("grid-column-pinned-last");
    cell.classList.remove("grid-column-pinned", "grid-column-pinned-last");
    if (managed) cell.style.left = "";
  };

  GridPadrao.prototype.markLastPinnedColumn = function (columnIndex) {
    var groupRows = this.tbody.querySelectorAll(".grid-group-row");
    var renderedRows = this.getRenderedRows();
    var rowIndex;
    this.headers[columnIndex].classList.add("grid-column-pinned-last");
    this.filterRow.cells[columnIndex].classList.add("grid-column-pinned-last");
    for (rowIndex = 0; rowIndex < renderedRows.length; rowIndex += 1) renderedRows[rowIndex].cells[columnIndex].classList.add("grid-column-pinned-last");
    for (rowIndex = 0; rowIndex < groupRows.length; rowIndex += 1) groupRows[rowIndex].cells[columnIndex].classList.add("grid-column-pinned-last");
    for (rowIndex = 0; rowIndex < this.footerRows.length; rowIndex += 1) {
      if (this.footerRows[rowIndex].cells[columnIndex]) this.footerRows[rowIndex].cells[columnIndex].classList.add("grid-column-pinned-last");
    }
  };

  GridPadrao.prototype.updatePinnedIndicators = function () {
    var i;
    for (i = 0; i < this.headers.length; i += 1) {
      var header = this.headers[i];
      var key = header.getAttribute("data-grid-column-key");
      var button = header.querySelector(".grid-column-pin");
      var pinned = Boolean(this.pinnedColumns[key]);
      header.classList.toggle("grid-column-pin-active", pinned);
      if (!button) continue;
      button.classList.toggle("is-active", pinned);
      button.setAttribute("aria-pressed", pinned ? "true" : "false");
      button.setAttribute("aria-label", (pinned ? "Desafixar" : "Fixar") + " coluna " + (header.getAttribute("data-grid-label") || ""));
      button.title = pinned ? "Desafixar coluna" : "Fixar coluna";
      button.querySelector(".grid-visually-hidden").textContent = pinned ? "Desafixar coluna" : "Fixar coluna";
    }
  };

  GridPadrao.prototype.updateTotals = function (visibleRows) {
    var footerIndex;
    var cellIndex;

    for (footerIndex = 0; footerIndex < this.footerRows.length; footerIndex += 1) {
      var footerRow = this.footerRows[footerIndex];
      if (!footerRow.querySelector("[data-grid-total]")) continue;
      var preferredLabel = null;
      var fallbackLabel = null;
      var totalCells = [];

      for (cellIndex = 0; cellIndex < footerRow.cells.length; cellIndex += 1) {
        var footerCell = footerRow.cells[cellIndex];
        var operation = footerCell.getAttribute("data-grid-total");
        if (operation) {
          totalCells.push(footerCell);
        } else {
          footerCell.textContent = "";
          if (footerCell.style.display !== "none") {
            if (footerCell.hasAttribute("data-grid-total-label")) preferredLabel = footerCell;
            if (!fallbackLabel) fallbackLabel = footerCell;
          }
        }
      }

      var labelCell = preferredLabel || fallbackLabel;
      if (labelCell) {
        labelCell.textContent = "Totais filtrados (" + visibleRows.length + (visibleRows.length === 1 ? " registro)" : " registros)");
        labelCell.title = "Totais do conjunto atualmente visivel apos pesquisa e filtros da grade";
      }

      for (cellIndex = 0; cellIndex < totalCells.length; cellIndex += 1) {
        var totalCell = totalCells[cellIndex];
        var key = totalCell.getAttribute("data-grid-column-key");
        var headerIndex = findHeaderIndexByColumnKey(this.headers, key);
        var total = this.calculateTotalValue(totalCell, visibleRows);

        totalCell.textContent = formatTotalValue(totalCell, this.headers[headerIndex], total);
        totalCell.title = "Total do conjunto atualmente visivel apos pesquisa e filtros da grade";
      }
    }
  };

  GridPadrao.prototype.getVisibleColumnCount = function () {
    var count = 0;
    var i;
    for (i = 0; i < this.headers.length; i += 1) if (!this.hiddenColumns[i]) count += 1;
    return Math.max(count, 1);
  };

  GridPadrao.prototype.updateStatus = function (visibleCount) {
    var total = this.rows.length;
    if (!this.statusElement) return;
    this.statusElement.textContent = visibleCount === total
      ? total + (total === 1 ? " registro" : " registros")
      : visibleCount + " de " + total + " registros";
  };

  GridPadrao.prototype.exportXlsx = function () {
    var workbookRows = [];
    var header = [];
    var gridName = this.table.getAttribute("data-grid-name") || this.table.id || "grade";
    var i;
    var j;

    if (typeof this.table.sankhyaExportXlsx === "function") {
      this.table.sankhyaExportXlsx(this);
      return;
    }

    for (i = 0; i < this.headers.length; i += 1) {
      if (!this.hiddenColumns[i]) header.push({ value: this.headers[i].getAttribute("data-grid-label") || "" });
    }
    workbookRows.push(header);

    var exportRows = this.filteredRows;
    for (i = 0; i < exportRows.length; i += 1) {
      var values = [];
      for (j = 0; j < exportRows[i].cells.length; j += 1) {
        if (!this.hiddenColumns[j]) values.push(getExportCell(exportRows[i].cells[j]));
      }
      workbookRows.push(values);
    }

    if (!window.SankhyaXlsxExporter || typeof window.SankhyaXlsxExporter.download !== "function") {
      window.alert("O exportador XLSX não está disponível neste pacote.");
      return;
    }
    window.SankhyaXlsxExporter.download(workbookRows, gridName + ".xlsx", gridName);
  };

  GridPadrao.prototype.reset = function () {
    var i;
    this.closeValueFilter();
    this.pinnedColumns = {};
    this.pinnedOrigins = {};
    for (var pinnedKey in this.defaultPinnedColumns) {
      if (Object.prototype.hasOwnProperty.call(this.defaultPinnedColumns, pinnedKey)) this.pinnedColumns[pinnedKey] = true;
    }
    this.applyColumnOrder(this.defaultColumnOrder, false);
    this.clearColumnWidths();
    this.clearStoredColumnOrder();
    this.searchTerm = "";
    this.columnFilters = [];
    this.textFilters = [];
    this.hiddenColumns = {};
    this.sortColumn = -1;
    this.sortDirection = 1;
    this.groupColumn = -1;
    this.columnVisibilityDirty = true;
    this.pinnedLayoutDirty = true;
    this.filtersVisible = false;
    this.heatmapEnabled = this.heatmapDefaultEnabled;
    this.toolbar.querySelector(".grid-search").value = "";
    this.toolbar.querySelector(".grid-group-select").value = "";
    this.toolbar.querySelector(".grid-toggle-filters").setAttribute("aria-pressed", "false");
    this.toolbar.querySelector(".grid-toggle-filters").setAttribute("aria-expanded", "false");
    this.toolbar.querySelector(".grid-toggle-filters").classList.remove("is-active");
    this.toolbar.querySelector(".grid-density-toggle").setAttribute("aria-pressed", "false");
    this.toolbar.querySelector(".grid-density-toggle span").textContent = "Densidade compacta";
    this.updateHeatmapToggle();
    this.table.classList.remove("grid-density-compact");
    this.filterRow.hidden = true;

    var filterButtons = this.headerRow.querySelectorAll(".grid-column-filter");
    var textInputs = this.filterRow.querySelectorAll(".grid-column-text-filter__input");
    var columnInputs = this.columnsPanel.querySelectorAll('input[type="checkbox"]');
    for (i = 0; i < filterButtons.length; i += 1) this.updateFilterButton(i, 0);
    for (i = 0; i < textInputs.length; i += 1) textInputs[i].value = "";
    for (i = 0; i < columnInputs.length; i += 1) columnInputs[i].checked = true;
    for (i = 0; i < this.originalOrder.length; i += 1) {
      this.originalOrder[i].style.display = "";
      if (!this.pageSize) this.tbody.appendChild(this.originalOrder[i]);
    }
    this.updateSortIndicators();
    this.apply();
  };

  function createColumnKey(label) {
    var key = normalizeText(label).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return key;
  }

  function escapeAttributeSelectorValue(value) {
    return String(value == null ? "" : value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function getColumnFilterValue(cell) {
    var text = getCellText(cell);
    return text ? "v:" + normalizeText(text) : "b:";
  }

  function objectKeyCount(object) {
    var count = 0;
    var key;
    if (!object) return 0;
    for (key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) count += 1;
    }
    return count;
  }

  function reorderCellsByKey(row, order) {
    var cells;
    var byKey = {};
    var i;
    if (!row) return;
    cells = Array.prototype.slice.call(row.cells);
    for (i = 0; i < cells.length; i += 1) {
      byKey[cells[i].getAttribute("data-grid-column-key")] = cells[i];
    }
    for (i = 0; i < order.length; i += 1) {
      if (byKey[order[i]]) row.appendChild(byKey[order[i]]);
    }
  }

  function reorderElementsByKey(container, order) {
    var elements;
    var byKey = {};
    var i;
    if (!container) return;
    elements = Array.prototype.slice.call(container.children);
    for (i = 0; i < elements.length; i += 1) {
      byKey[elements[i].getAttribute("data-grid-column-key")] = elements[i];
    }
    for (i = 0; i < order.length; i += 1) {
      if (byKey[order[i]]) container.appendChild(byKey[order[i]]);
    }
  }

  function reorderSelectOptionsByKey(select, order) {
    var options;
    var byKey = {};
    var i;
    if (!select) return;
    options = Array.prototype.slice.call(select.options);
    for (i = 0; i < options.length; i += 1) {
      var key = options[i].getAttribute("data-grid-column-key");
      if (key) byKey[key] = options[i];
    }
    for (i = 0; i < order.length; i += 1) {
      if (byKey[order[i]]) select.appendChild(byKey[order[i]]);
    }
  }

  function findElementByColumnKey(container, key) {
    var elements;
    var i;
    if (!container) return null;
    elements = container.children;
    for (i = 0; i < elements.length; i += 1) {
      if (elements[i].getAttribute("data-grid-column-key") === key) return elements[i];
    }
    return null;
  }

  function findOptionByColumnKey(select, key) {
    var i;
    if (!select) return null;
    for (i = 0; i < select.options.length; i += 1) {
      if (select.options[i].getAttribute("data-grid-column-key") === key) return select.options[i];
    }
    return null;
  }

  function findHeaderByColumnKey(headers, key) {
    var i;
    for (i = 0; i < headers.length; i += 1) {
      if (headers[i].getAttribute("data-grid-column-key") === key) return headers[i];
    }
    return null;
  }

  function findHeaderIndexByColumnKey(headers, key) {
    var i;
    for (i = 0; i < headers.length; i += 1) {
      if (headers[i].getAttribute("data-grid-column-key") === key) return i;
    }
    return -1;
  }

  function closestHeaderCell(element, headerRow) {
    var current = element;
    while (current && current !== headerRow) {
      if (current.tagName === "TH" && current.parentNode === headerRow) return current;
      current = current.parentNode;
    }
    return null;
  }

  function dispatchGridEvent(table, name, detail) {
    var event;
    if (typeof window.CustomEvent === "function") {
      event = new CustomEvent(name, { bubbles: true, detail: detail });
    } else {
      event = document.createEvent("CustomEvent");
      event.initCustomEvent(name, true, false, detail);
    }
    table.dispatchEvent(event);
  }

  function getComparableTextValue(value) {
    var text = String(value || "").replace(/\u00a0/g, " ").trim();
    var dateMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
    var numericText;
    var number;

    if (dateMatch) {
      return {
        type: "date",
        value: new Date(
          parseInt(dateMatch[3], 10),
          parseInt(dateMatch[2], 10) - 1,
          parseInt(dateMatch[1], 10),
          parseInt(dateMatch[4] || "0", 10),
          parseInt(dateMatch[5] || "0", 10)
        ).getTime()
      };
    }

    numericText = text.replace(/R\$/gi, "").replace(/%/g, "").replace(/\s/g, "");
    if (/^-?[\d.]+(?:,\d+)?$/.test(numericText)) {
      number = parseFloat(numericText.replace(/\./g, "").replace(",", "."));
      if (!isNaN(number)) return { type: "number", value: number };
    }

    return { type: "text", value: normalizeText(text) };
  }

  function getCellText(cell) {
    return cell ? String(cell.textContent || "").replace(/\s+/g, " ").trim() : "";
  }

  function normalizeText(value) {
    var text = String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (typeof text.normalize === "function") text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return text;
  }

  function getExportCell(cell) {
    var text = getCellText(cell).replace(/\u00a0/g, " ").trim();
    var numericText = text.replace(/R\$/gi, "").replace(/%/g, "").replace(/\s/g, "");
    var number;

    if (/^-?[\d.]+(?:,\d+)?$/.test(numericText)) {
      number = parseFloat(numericText.replace(/\./g, "").replace(",", "."));
      if (!isNaN(number)) {
        return {
          value: number,
          type: "number",
          style: /,\d+$/.test(numericText) || /R\$/i.test(text) ? "decimal" : "integer"
        };
      }
    }
    return { value: text, type: "text" };
  }

  function closestByClass(element, className) {
    var current = element;
    while (current && current !== document) {
      if (current.classList && current.classList.contains(className)) return current;
      current = current.parentNode;
    }
    return null;
  }

  function removeRowsByClass(tbody, className) {
    var rows = tbody.querySelectorAll("." + className);
    var i;
    for (i = 0; i < rows.length; i += 1) if (rows[i].parentNode) rows[i].parentNode.removeChild(rows[i]);
  }

  function closeOtherPanels(activePanel) {
    var panels = document.querySelectorAll(".grid-options__panel");
    var i;
    for (i = 0; i < panels.length; i += 1) if (panels[i] !== activePanel) panels[i].hidden = true;
  }

  function initializeGrids() {
    var tables = document.querySelectorAll("table.data-grid-standard[id]");
    var i;
    window.SankhyaDataGrids = [];
    for (i = 0; i < tables.length; i += 1) window.SankhyaDataGrids.push(new GridPadrao(tables[i]));
  }

  function formatNumberCell(cell, mode, header) {
    var text = String(cell.textContent || "").replace(/^\s+|\s+$/g, "");
    var match = text.match(/-?\d[\d.,]*/);
    var number;
    var decimals;
    var minimumDecimals;
    var maximumDecimals;
    var prefix;
    var suffix;
    var formatted;

    if (!match) return;

    number = parseLocalizedNumber(match[0]);
    if (!isFinite(number)) return;

    decimals = mode === "integer" ? 0 : 2;
    if (mode === "number" && Math.abs(number - Math.round(number)) < 0.0000001) decimals = 0;
    if (mode === "integer") {
      minimumDecimals = 0;
      maximumDecimals = 0;
    } else {
      minimumDecimals = getFractionDigits(header, "data-grid-minimum-fraction-digits", decimals);
      maximumDecimals = getFractionDigits(header, "data-grid-maximum-fraction-digits", minimumDecimals);
    }
    if (maximumDecimals < minimumDecimals) maximumDecimals = minimumDecimals;

    prefix = text.substring(0, match.index).replace(/\s+$/g, "");
    suffix = text.substring(match.index + match[0].length).replace(/^\s+/g, "");
    formatted = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: minimumDecimals,
      maximumFractionDigits: maximumDecimals
    }).format(number);

    cell.textContent = (prefix ? prefix + " " : "") + formatted + (suffix ? " " + suffix : "");
  }

  function getNumericTextValue(value) {
    var text = String(value || "").replace(/\u00a0/g, " ");
    var match = text.match(/-?\d[\d.,]*/);
    var value = match ? parseLocalizedNumber(match[0]) : 0;
    return isFinite(value) ? value : 0;
  }

  function formatTotalValue(cell, header, value) {
    var mode = cell.getAttribute("data-grid-total-format") || (header && header.getAttribute("data-grid-format")) || "decimal";
    var decimals = mode === "integer" ? 0 : 2;
    var minimumDecimals;
    var maximumDecimals;
    var prefix = cell.getAttribute("data-grid-total-prefix") || "";
    var suffix = cell.getAttribute("data-grid-total-suffix") || "";
    if (mode === "number" && Math.abs(value - Math.round(value)) < 0.0000001) decimals = 0;
    if (mode === "integer") {
      minimumDecimals = 0;
      maximumDecimals = 0;
    } else {
      minimumDecimals = getFractionDigits(cell, "data-grid-minimum-fraction-digits", getFractionDigits(header, "data-grid-minimum-fraction-digits", decimals));
      maximumDecimals = getFractionDigits(cell, "data-grid-maximum-fraction-digits", getFractionDigits(header, "data-grid-maximum-fraction-digits", minimumDecimals));
    }
    if (maximumDecimals < minimumDecimals) maximumDecimals = minimumDecimals;
    var formatted = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: minimumDecimals,
      maximumFractionDigits: maximumDecimals
    }).format(value);
    return (prefix ? prefix + " " : "") + formatted + (suffix ? " " + suffix : "");
  }

  function getFractionDigits(element, attribute, fallback) {
    var current = element;
    var text = null;
    var value;
    while (current && current.getAttribute) {
      text = current.getAttribute(attribute);
      if (text !== null && text !== "") break;
      if (current.tagName === "TABLE") break;
      current = current.parentNode;
    }
    if (text === null || text === "") return fallback;
    value = Number(text);
    return isFinite(value) && value >= 0 && value <= 20 && Math.floor(value) === value ? value : fallback;
  }

  function formatDateCell(cell) {
    var formatted = formatDateValue(cell.textContent);
    if (formatted) cell.textContent = formatted;
  }

  function formatDateValue(value) {
    var text = String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
    var match;
    var day;
    var month;
    var year;

    if (!text) return "";

    match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
    if (match) {
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
    } else {
      match = text.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[T\s].*)?$/);
      if (!match) return "";
      day = Number(match[1]);
      month = Number(match[2]);
      year = Number(match[3]);
    }

    if (!isValidDateParts(day, month, year)) return "";
    return pad2(day) + "/" + pad2(month) + "/" + year;
  }

  function isValidDateParts(day, month, year) {
    var date;
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function parseLocalizedNumber(value) {
    var text = String(value || "").replace(/\s/g, "");
    var comma = text.lastIndexOf(",");
    var dot = text.lastIndexOf(".");
    var decimalSeparator = "";

    if (comma >= 0 && dot >= 0) {
      decimalSeparator = comma > dot ? "," : ".";
    } else if (comma >= 0) {
      decimalSeparator = ",";
    } else if (dot >= 0) {
      var fractionLength = text.length - dot - 1;
      decimalSeparator = fractionLength === 3 ? "" : ".";
    }

    if (decimalSeparator === ",") {
      text = text.replace(/\./g, "").replace(",", ".");
    } else if (decimalSeparator === ".") {
      text = text.replace(/,/g, "");
    } else {
      text = text.replace(/[.,]/g, "");
    }

    return parseFloat(text);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeGrids);
  } else {
    initializeGrids();
  }
})();
