(function (global) {
  "use strict";

  var OPPORTUNITY_FIELDS = [
    "NUNICO", "IDDEAL", "STATUS", "JSONDEAL", "JSONCONTA", "JSONQUOTE",
    "NOMPROSPECT", "NOMDONO", "CODPARC", "IDQUOTE", "NUNOTA", "DHIMP",
    "MENSAGEM", "CODPARCPED", "CODEMP", "CODTIPOPER", "CODTIPVENDA",
    "CODVEND", "CODCENCUS", "CODPROJ", "CODNAT"
  ];
  var ZOHO_ITEM_FIELDS = [
    "NUNICO", "SEQUENCIA", "IDQUOTE", "CODPRODZOHO", "DESCRPRODZOHO",
    "VLRUNITZOHO", "QTDNEGZOHO", "SEQPRODZOHO", "COMPONENTES", "CODPROD"
  ];
  var PRODUCT_FIELDS = [
    "CODPROD", "DESCRPROD", "ATIVO", "FABRICANTE", "CODGRUPOPROD", "NCM",
    "CODVOL", "USOPROD"
  ];
  var PRODUCT_GROUP_FIELDS = ["CODGRUPOPROD", "DESCRGRUPOPROD"];
  var PRODUCT_USAGE_FIELD_FIELDS = ["NUCAMPO"];
  var PRODUCT_USAGE_FIELDS = ["NUCAMPO", "VALOR", "OPCAO"];
  var PRODUCT_SEARCH_STOPWORDS = {
    A: true, AS: true, COM: true, DA: true, DAS: true, DE: true, DO: true,
    DOS: true, E: true, EM: true, NA: true, NAS: true, NO: true, NOS: true,
    O: true, OS: true, PARA: true, POR: true
  };
  var ORDER_MODEL_PARAMETER = "GET_ZOHO_MODPED";
  var HEADER_LOOKUPS = {
    partner: { inputId: "headerPartner", rootEntity: "Parceiro", codeField: "CODPARC", descriptionField: "NOMEPARC", codeType: "I", modelField: "CODPARC", persistField: "CODPARCPED" },
    company: { inputId: "headerCompany", rootEntity: "Empresa", codeField: "CODEMP", descriptionField: "NOMEFANTASIA", codeType: "I", modelField: "CODEMP", persistField: "CODEMP" },
    operationType: { inputId: "headerOperationType", rootEntity: "TipoOperacao", codeField: "CODTIPOPER", descriptionField: "DESCROPER", codeType: "I", modelField: "CODTIPOPER", persistField: "CODTIPOPER" },
    negotiationType: { inputId: "headerNegotiationType", rootEntity: "TipoNegociacao", codeField: "CODTIPVENDA", descriptionField: "DESCRTIPVENDA", codeType: "I", modelField: "CODTIPVENDA", persistField: "CODTIPVENDA" },
    seller: { inputId: "headerSeller", rootEntity: "Vendedor", codeField: "CODVEND", descriptionField: "APELIDO", codeType: "I", modelField: "CODVEND", persistField: "CODVEND" },
    costCenter: { inputId: "headerCostCenter", rootEntity: "CentroResultado", codeField: "CODCENCUS", descriptionField: "DESCRCENCUS", codeType: "I", modelField: "CODCENCUS", persistField: "CODCENCUS" },
    project: { inputId: "headerProject", rootEntity: "Projeto", codeField: "CODPROJ", descriptionField: "IDENTIFICACAO", codeType: "I", modelField: "CODPROJ", persistField: "CODPROJ" },
    nature: { inputId: "headerNature", rootEntity: "Natureza", codeField: "CODNAT", descriptionField: "DESCRNAT", codeType: "I", modelField: "CODNAT", persistField: "CODNAT" }
  };
  var state = {
    opportunities: [],
    filtered: [],
    status: "",
    currentOpportunity: null,
    lines: [],
    savedComponents: [],
    dirty: false,
    saving: false,
    creatingOrder: false,
    productTarget: null,
    manualEntryTarget: null,
    productSearchSequence: 0,
    selectedProductCode: "",
    productUsageOptions: null,
    productUsageOptionsRequest: null,
    headerLookupSequences: {},
    assessmentSequence: 0
  };

  function byId(id) { return document.getElementById(id); }
  function scalar(value) {
    var depth = 0;
    while (value && typeof value === "object" && depth < 8) {
      if (Array.isArray(value)) {
        if (value.length !== 1) return null;
        value = value[0];
      } else if (Object.prototype.hasOwnProperty.call(value, "$")) value = value.$;
      else if (Object.prototype.hasOwnProperty.call(value, "value")) value = value.value;
      else if (Object.prototype.hasOwnProperty.call(value, "Value")) value = value.Value;
      else if (Object.prototype.hasOwnProperty.call(value, "_value")) value = value._value;
      else return null;
      depth += 1;
    }
    return value && typeof value === "object" ? null : value;
  }
  function text(value) {
    value = scalar(value);
    return value == null ? "" : String(value).trim();
  }
  function number(value, fallback) {
    var normalized = text(value).replace(/\s/g, "");
    var parsed;
    if (normalized.indexOf(",") >= 0) normalized = normalized.replace(/\./g, "").replace(",", ".");
    parsed = Number(normalized);
    return isFinite(parsed) ? parsed : (fallback == null ? 0 : fallback);
  }
  function localizedNumberValue(value, minimumFractionDigits, maximumFractionDigits) {
    return new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: minimumFractionDigits,
      maximumFractionDigits: maximumFractionDigits,
      useGrouping: true
    }).format(number(value, 0));
  }
  function quantityValue(value) { return localizedNumberValue(value, 0, 4); }
  function unitPriceValue(value) { return localizedNumberValue(value, 2, 2); }
  function currencyValue(value) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: true
    }).format(number(value, 0));
  }
  function debounce(callback, wait) {
    var timeout = 0;
    return function () {
      var args = arguments;
      global.clearTimeout(timeout);
      timeout = global.setTimeout(function () { callback.apply(null, args); }, wait);
    };
  }
  function parseJson(value) {
    var raw = text(value);
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch (error) { return null; }
  }
  function first(object, keys) {
    var index;
    if (!object || typeof object !== "object") return "";
    for (index = 0; index < keys.length; index += 1) {
      if (object[keys[index]] != null && (typeof object[keys[index]] === "object" || text(object[keys[index]]) !== "")) return object[keys[index]];
    }
    return "";
  }
  function array(value) {
    if (value == null) return [];
    return Array.isArray(value) ? value : [value];
  }
  function normalizeDate(value) {
    var raw = text(value);
    var match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return match[1] + "-" + match[2] + "-" + match[3];
    match = raw.match(/^(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})/);
    return match ? match[3] + "-" + match[2] + "-" + match[1] : "";
  }
  function formatDate(value) {
    var normalized = normalizeDate(value);
    return normalized ? normalized.slice(8, 10) + "/" + normalized.slice(5, 7) + "/" + normalized.slice(0, 4) : "";
  }
  function statusKey(value) {
    value = text(value).toLowerCase();
    if (value === "importado") return "imported";
    if (value === "erro") return "error";
    return "pending";
  }
  function functionalError(error, fallback) {
    if (error && error.functionalMessage) return error.functionalMessage;
    return fallback || "Não foi possível concluir a consulta. Tente novamente.";
  }
  function setFeedback(element, message) {
    element.textContent = message || "";
    element.hidden = !message;
  }
  function setLoading(title, message) {
    if (global.SankhyaLoading) global.SankhyaLoading.show({ title: title, message: message });
  }
  function clearLoading() {
    if (global.SankhyaLoading) global.SankhyaLoading.hide();
  }

  function serviceRequest(serviceName, payload) {
    var url;
    if (global.GEOMAT_PREVIEW_ADAPTER && typeof global.GEOMAT_PREVIEW_ADAPTER.request === "function") {
      return Promise.resolve(global.GEOMAT_PREVIEW_ADAPTER.request(serviceName, payload));
    }
    if (typeof global.fetch !== "function") {
      return Promise.reject({ functionalMessage: "A consulta não está disponível neste ambiente." });
    }
    url = "/mge/service.sbr?serviceName=" + encodeURIComponent(serviceName) + "&outputType=json";
    return global.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=UTF-8", "X-Requested-With": "XMLHttpRequest" },
      credentials: "same-origin",
      body: JSON.stringify(payload)
    }).then(function (response) {
      return response.text().then(function (raw) {
        var result;
        try { result = raw ? JSON.parse(raw) : {}; }
        catch (error) { throw { functionalMessage: "O ERP devolveu uma resposta que não pôde ser lida." }; }
        if (!response.ok || String(result.status) === "0" || String(result.responseBody && result.responseBody.status) === "0") {
          throw {
            functionalMessage: "O ERP não concluiu a consulta. Atualize a tela e tente novamente.",
            technicalMessage: text(result.statusMessage || (result.responseBody && result.responseBody.statusMessage)),
            serviceName: serviceName,
            httpStatus: response.status
          };
        }
        return result;
      });
    });
  }

  function fieldNames(body, requested) {
    var metadata = body && body.entities && body.entities.metadata && body.entities.metadata.fields && body.entities.metadata.fields.field;
    if (!metadata) return requested.slice();
    return array(metadata).map(function (field) {
      return text(field && (field.name || field.NAME || field.fieldName));
    });
  }

  function normalizeRows(response, requested) {
    var body = response && response.responseBody || {};
    var entities = body.entities && body.entities.entity;
    var fields = fieldNames(body, requested);
    if (entities == null && Array.isArray(body.result)) entities = body.result;
    return array(entities).filter(function (row) { return row != null; }).map(function (row) {
      var record = {};
      var index;
      if (Array.isArray(row)) {
        for (index = 0; index < requested.length; index += 1) record[requested[index]] = text(row[index]);
        return record;
      }
      if (row && typeof row === "object") {
        for (index = 0; index < requested.length; index += 1) {
          var name = requested[index];
          var metadataName = fields[index] || name;
          var candidates = [row[name], row[metadataName], row[metadataName.toUpperCase()], row["f" + index]];
          var normalized = "";
          var candidateIndex;
          for (candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
            normalized = text(candidates[candidateIndex]);
            if (normalized !== "") break;
          }
          record[name] = normalized;
        }
      }
      return record;
    });
  }

  function hasMore(response) {
    var body = response && response.responseBody || {};
    var value = body.hasMoreResult;
    if (value == null && body.entities) value = body.entities.hasMoreResult;
    value = text(value).toLowerCase();
    return value === "true" || value === "s" || value === "1";
  }

  function loadAllRecords(options) {
    var page = 0;
    var collected = [];
    function next() {
      var dataSet = {
        rootEntity: options.rootEntity,
        ignoreCalculatedFields: "true",
        useFileBasedPagination: "true",
        includePresentationFields: "N",
        tryJoinedFields: options.tryJoinedFields ? "true" : "false",
        offsetPage: String(page),
        criteria: options.criteria || { expression: { $: "" } },
        entity: { fieldset: { list: options.fields.join(",") } }
      };
      if (options.orderByExpression) dataSet.orderByExpression = options.orderByExpression;
      return serviceRequest("CRUDServiceProvider.loadRecords", {
        serviceName: "CRUDServiceProvider.loadRecords",
        requestBody: { dataSet: dataSet }
      }).then(function (response) {
        collected = collected.concat(normalizeRows(response, options.fields));
        if (hasMore(response) && page < 99) { page += 1; return next(); }
        return collected;
      });
    }
    return next();
  }

  function loadOpportunities() {
    var loadedRows = [];
    setFeedback(byId("pageFeedback"), "");
    setLoading("Carregando oportunidades", "Consultando a fila de avaliação.");
    return loadAllRecords({
      rootEntity: "AD_ZOHOOPO",
      fields: OPPORTUNITY_FIELDS
    }).then(function (rows) {
      var partnerCodes = [];
      var seen = {};
      loadedRows = rows;
      rows.forEach(function (row) {
        var code = text(row.CODPARC);
        if (/^\d+$/.test(code) && Number(code) > 0 && !seen[code]) {
          seen[code] = true;
          partnerCodes.push(code);
        }
      });
      if (!partnerCodes.length) return [];
      return loadAllRecords({
        rootEntity: "Parceiro",
        fields: ["CODPARC", "NOMEPARC"],
        criteria: criteriaIn("this.CODPARC", partnerCodes, "I")
      }).catch(function (error) {
        if (global.console && global.console.warn) global.console.warn("Não foi possível complementar os nomes dos parceiros.", error);
        return [];
      });
    }).then(function (partners) {
      var partnerNames = {};
      partners.forEach(function (partner) { partnerNames[text(partner.CODPARC)] = text(partner.NOMEPARC); });
      state.opportunities = loadedRows.map(function (row) {
        return {
          id: row.NUNICO,
          dealId: row.IDDEAL,
          status: row.STATUS || "Pendente",
          prospect: row.NOMPROSPECT || "Prospect não informado",
          owner: row.NOMDONO || "Não informado",
          partnerCode: row.CODPARC,
          partner: partnerNames[text(row.CODPARC)] || "Não vinculado",
          quoteId: row.IDQUOTE,
          orderId: row.NUNOTA,
          importedAt: row.DHIMP,
          message: row.MENSAGEM,
          dealJson: row.JSONDEAL,
          accountJson: row.JSONCONTA,
          quoteJson: row.JSONQUOTE,
          headerValues: {
            CODPARCPED: row.CODPARCPED,
            CODEMP: row.CODEMP,
            CODTIPOPER: row.CODTIPOPER,
            CODTIPVENDA: row.CODTIPVENDA,
            CODVEND: row.CODVEND,
            CODCENCUS: row.CODCENCUS,
            CODPROJ: row.CODPROJ,
            CODNAT: row.CODNAT
          }
        };
      }).sort(function (first, second) { return number(second.id, 0) - number(first.id, 0); });
      applyFilters();
    }).catch(function (error) {
      setFeedback(byId("pageFeedback"), functionalError(error));
      state.opportunities = [];
      applyFilters();
      if (global.console && global.console.error) global.console.error("Falha ao consultar oportunidades.", error);
    }).then(clearLoading, function (error) { clearLoading(); throw error; });
  }

  function opportunityMatches(opportunity, filters) {
    var haystack = [opportunity.id, opportunity.dealId, opportunity.prospect, opportunity.owner, opportunity.partner, opportunity.quoteId, opportunity.orderId].join(" ").toLowerCase();
    var imported = normalizeDate(opportunity.importedAt);
    if (filters.search && haystack.indexOf(filters.search) < 0) return false;
    if (filters.status && opportunity.status !== filters.status) return false;
    if (filters.start && (!imported || imported < filters.start)) return false;
    if (filters.end && (!imported || imported > filters.end)) return false;
    return true;
  }

  function currentFilters() {
    return {
      search: text(byId("searchFilter").value).toLowerCase(),
      status: state.status,
      start: text(byId("startDateFilter").value),
      end: text(byId("endDateFilter").value)
    };
  }

  function applyFilters() {
    var filters = currentFilters();
    if (filters.start && filters.end && filters.start > filters.end) {
      setFeedback(byId("filterFeedback"), "A data inicial não pode ser posterior à data final.");
      return;
    }
    setFeedback(byId("filterFeedback"), "");
    state.filtered = state.opportunities.filter(function (opportunity) { return opportunityMatches(opportunity, filters); });
    renderOpportunityGrid();
  }

  function cell(textValue) {
    var node = document.createElement("td");
    node.textContent = textValue || "—";
    return node;
  }

  function opportunityRow(opportunity) {
    var row = document.createElement("tr");
    var action = document.createElement("td");
    var button = document.createElement("button");
    var statusCell = document.createElement("td");
    var badge = document.createElement("span");
    row.setAttribute("data-opportunity-id", opportunity.id);
    button.type = "button";
    button.className = "button button--secondary open-opportunity";
    button.setAttribute("data-open-opportunity", opportunity.id);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg><span>Avaliar</span>';
    action.appendChild(button);
    badge.className = "status-badge status-badge--" + statusKey(opportunity.status);
    badge.textContent = opportunity.status;
    statusCell.appendChild(badge);
    row.appendChild(action);
    row.appendChild(statusCell);
    row.appendChild(cell(opportunity.dealId));
    row.appendChild(cell(opportunity.prospect));
    row.appendChild(cell(opportunity.partner));
    row.appendChild(cell(opportunity.owner));
    row.appendChild(cell(opportunity.quoteId));
    row.appendChild(cell(normalizeDate(opportunity.importedAt)));
    row.appendChild(cell(opportunity.orderId));
    return row;
  }

  function gridInstance(tableId) {
    var grids = global.SankhyaDataGrids || [];
    var index;
    var table = byId(tableId || "opportunityGrid");
    for (index = 0; index < grids.length; index += 1) if (grids[index].table === table) return grids[index];
    return null;
  }

  function renderOpportunityGrid() {
    var rows = state.filtered.map(opportunityRow);
    var instance = gridInstance("opportunityGrid");
    var tbody = byId("opportunityGrid").tBodies[0];
    var fragment;
    byId("queueCount").textContent = state.filtered.length + (state.filtered.length === 1 ? " registro" : " registros");
    if (instance && typeof instance.replaceRows === "function") {
      instance.replaceRows(rows);
    } else {
      tbody.innerHTML = "";
      fragment = document.createDocumentFragment();
      rows.forEach(function (row) { fragment.appendChild(row); });
      if (!rows.length) {
        var emptyRow = document.createElement("tr");
        var emptyCell = document.createElement("td");
        var empty = document.createElement("div");
        emptyCell.colSpan = 9;
        empty.className = "empty-state";
        empty.textContent = state.opportunities.length ? "Nenhuma oportunidade corresponde aos filtros." : "Nenhuma oportunidade disponível.";
        emptyCell.appendChild(empty);
        emptyRow.appendChild(emptyCell);
        fragment.appendChild(emptyRow);
      }
      tbody.appendChild(fragment);
    }
  }

  function findOpportunity(id) {
    return state.opportunities.filter(function (item) { return String(item.id) === String(id); })[0] || null;
  }

  function quoteCandidates(opportunity) {
    var parsed = parseJson(opportunity.quoteJson);
    var candidates = [];
    if (!parsed) return candidates;
    if (Array.isArray(parsed)) candidates = parsed;
    else if (Array.isArray(parsed.data)) candidates = parsed.data;
    else if (parsed.data) candidates = [parsed.data];
    else if (Array.isArray(parsed.quotes)) candidates = parsed.quotes;
    else candidates = [parsed];
    return candidates;
  }

  function quoteFor(opportunity) {
    var quotes = quoteCandidates(opportunity);
    var wanted = text(opportunity.quoteId);
    var match = quotes.filter(function (quote) {
      return text(first(quote, ["id", "ID", "Id", "IDQUOTE"])) === wanted;
    })[0];
    return match || quotes[0] || {};
  }

  function jsonRecord(raw) {
    var parsed = parseJson(raw);
    if (!parsed) return {};
    if (Array.isArray(parsed)) return parsed[0] || {};
    if (Array.isArray(parsed.data)) return parsed.data[0] || {};
    if (parsed.data && typeof parsed.data === "object") return parsed.data;
    return parsed;
  }

  function jsonDisplay(value) {
    var preferred;
    if (value == null) return "";
    if (Array.isArray(value)) return value.map(jsonDisplay).filter(Boolean).join(", ");
    if (typeof value === "object") {
      preferred = first(value, ["name", "Name", "full_name", "Full_Name", "label", "Label", "id", "ID"]);
      return preferred && preferred !== value ? jsonDisplay(preferred) : "";
    }
    return text(value);
  }

  function crmValue(source, keys, fallback) {
    var value = jsonDisplay(first(source, keys));
    return value || text(fallback) || "Não informado";
  }

  function accountAddress(account) {
    var direct = crmValue(account, ["Billing_Address", "billing_address", "Address", "address", "Endereco"], "");
    var parts;
    if (direct !== "Não informado") return direct;
    parts = [
      crmValue(account, ["Billing_Street", "billing_street", "Street", "Rua"], ""),
      crmValue(account, ["Billing_City", "billing_city", "City", "Cidade"], ""),
      crmValue(account, ["Billing_State", "billing_state", "State", "Estado"], ""),
      crmValue(account, ["Billing_Code", "billing_code", "Zip_Code", "CEP"], ""),
      crmValue(account, ["Billing_Country", "billing_country", "Country", "Pais"], "")
    ].filter(function (part) { return part && part !== "Não informado"; });
    return parts.length ? parts.join(" - ") : "Não informado";
  }

  function renderCrmList(id, rows) {
    var list = byId(id);
    list.innerHTML = "";
    rows.forEach(function (row) {
      var wrapper = document.createElement("div");
      var term = document.createElement("dt");
      var description = document.createElement("dd");
      wrapper.className = "crm-reference__row";
      term.textContent = row[0];
      description.textContent = row[1] || "Não informado";
      description.title = row[1] || "Não informado";
      wrapper.appendChild(term);
      wrapper.appendChild(description);
      list.appendChild(wrapper);
    });
  }

  function renderCrmReference(opportunity) {
    var deal = jsonRecord(opportunity.dealJson);
    var account = jsonRecord(opportunity.accountJson);
    var quote = quoteFor(opportunity);
    renderCrmList("crmDealData", [
      ["Código", crmValue(deal, ["id", "ID", "Id", "IDDEAL"], opportunity.dealId)],
      ["Nome", crmValue(deal, ["Deal_Name", "deal_name", "Name", "Nome"], opportunity.prospect)],
      ["Etapa", crmValue(deal, ["Stage", "stage", "Etapa"], "")],
      ["Tipo", crmValue(deal, ["Type", "type", "Tipo"], "")],
      ["Fechamento", crmValue(deal, ["Closing_Date", "closing_date", "Data_Fechamento"], "")],
      ["Valor", crmValue(deal, ["Amount", "amount", "Valor"], "")],
      ["Responsável", crmValue(deal, ["Owner", "owner", "Proprietario"], opportunity.owner)],
      ["Descrição", crmValue(deal, ["Description", "description", "Descricao"], "")]
    ]);
    renderCrmList("crmAccountData", [
      ["Nome", crmValue(account, ["Account_Name", "account_name", "Name", "Nome"], opportunity.partner)],
      ["Documento", crmValue(account, ["CNPJ", "CPF_CNPJ", "Document", "Documento", "Tax_ID"], "")],
      ["Telefone", crmValue(account, ["Phone", "phone", "Telefone", "Mobile"], "")],
      ["E-mail", crmValue(account, ["Email", "email", "E_mail"], "")],
      ["Endereço", accountAddress(account)]
    ]);
    renderCrmList("crmQuoteData", [
      ["Código", crmValue(quote, ["id", "ID", "Quote_Number", "quote_number", "IDQUOTE"], opportunity.quoteId)],
      ["Assunto", crmValue(quote, ["Subject", "subject", "Assunto"], "")],
      ["Aprovação", crmValue(quote, ["Approval_Status", "approval_status", "Aprovacao"], "")],
      ["Etapa", crmValue(quote, ["Quote_Stage", "quote_stage", "Stage", "Etapa"], "")],
      ["Validade", crmValue(quote, ["Valid_Till", "valid_till", "Validade"], "")],
      ["Subtotal", crmValue(quote, ["Sub_Total", "sub_total", "Subtotal"], "")],
      ["Desconto", crmValue(quote, ["Discount", "discount", "Desconto"], "")],
      ["Impostos", crmValue(quote, ["Tax", "tax", "Impostos"], "")],
      ["Total", crmValue(quote, ["Grand_Total", "grand_total", "Total"], "")],
      ["Observações", crmValue(quote, ["Terms_and_Conditions", "Description", "description", "Observacoes"], "")]
    ]);
  }

  function selectAssessmentTab(name, focus) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-assessment-tab]"), function (button) {
      var selected = button.getAttribute("data-assessment-tab") === name;
      button.setAttribute("aria-selected", selected ? "true" : "false");
      button.tabIndex = selected ? 0 : -1;
      if (selected && focus) button.focus();
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-assessment-panel]"), function (panel) {
      panel.hidden = panel.getAttribute("data-assessment-panel") !== name;
    });
    byId("itemsValueComparison").hidden = name !== "items";
  }

  function quoteItems(opportunity) {
    var quote = quoteFor(opportunity);
    var items = first(quote, ["Quoted_Items", "quoted_items", "Items", "items", "Product_Details", "product_details"]);
    return array(items).filter(function (item) { return item && typeof item === "object"; }).map(function (item, index) {
      var product = first(item, ["Product_Name", "product", "Product", "Produto", "product_name"]);
      if (!product || typeof product !== "object") product = {};
      return {
        index: index + 1,
        externalId: text(first(product, ["id", "ID", "Id"]) || first(item, ["product_id", "Product_Id", "IDPROD"])),
        name: text(first(product, ["name", "Name", "nome"]) || first(item, ["Product_Name", "name", "Description", "description"])) || "Item " + (index + 1),
        quantity: number(first(item, ["Quantity", "quantity", "Qty", "qty", "QUANTIDADE"]), 1),
        unitPrice: number(first(item, ["List_Price", "list_price", "Unit_Price", "unit_price", "Price", "price", "VALOR"]), 0)
      };
    });
  }

  function criteriaIn(field, values, type) {
    return {
      expression: { $: field + " IN (" + values.map(function () { return "?"; }).join(",") + ")" },
      parameter: values.map(function (value) { return { $: value, type: type }; })
    };
  }

  function criteriaEquals(field, value, type) {
    return { expression: { $: field + " = ?" }, parameter: [{ $: value, type: type }] };
  }

  function headerLookupDisplay(code, description) {
    code = text(code);
    description = text(description);
    if (code && description) return code + " - " + description;
    return description || code;
  }

  function headerLookupInput(key) {
    var config = HEADER_LOOKUPS[key];
    return config ? byId(config.inputId) : null;
  }

  function headerLookupResults(key) {
    return document.querySelector('[data-header-lookup-results="' + key + '"]');
  }

  function closeHeaderLookup(key) {
    var input = headerLookupInput(key);
    var results = headerLookupResults(key);
    if (input) input.setAttribute("aria-expanded", "false");
    if (results) results.hidden = true;
  }

  function closeHeaderLookups(exceptKey) {
    Object.keys(HEADER_LOOKUPS).forEach(function (key) {
      if (key !== exceptKey) closeHeaderLookup(key);
    });
  }

  function showHeaderLookupMessage(key, message) {
    var results = headerLookupResults(key);
    if (!results) return;
    results.innerHTML = '<div class="header-lookup__message"></div>';
    results.firstChild.textContent = message;
    results.hidden = false;
    headerLookupInput(key).setAttribute("aria-expanded", "true");
  }

  function setHeaderLookupValue(key, code, description, markDirty) {
    var input = headerLookupInput(key);
    if (!input) return;
    input.value = headerLookupDisplay(code, description);
    input.setAttribute("data-selected-code", text(code));
    input.setAttribute("data-selected-description", text(description));
    input.title = input.value;
    closeHeaderLookup(key);
    if (markDirty) state.dirty = true;
  }

  function clearHeaderLookupValue(key) {
    var input = headerLookupInput(key);
    if (!input) return;
    input.value = "";
    input.removeAttribute("data-selected-code");
    input.removeAttribute("data-selected-description");
    input.removeAttribute("title");
    closeHeaderLookup(key);
  }

  function headerLookupCriteria(config, term) {
    var upper = term.toUpperCase();
    if (/^\d+$/.test(term)) {
      return {
        expression: { $: "(this." + config.codeField + " = ? OR UPPER(this." + config.descriptionField + ") LIKE ?)" },
        parameter: [{ $: term, type: config.codeType }, { $: "%" + upper + "%", type: "S" }]
      };
    }
    return {
      expression: { $: "UPPER(this." + config.descriptionField + ") LIKE ?" },
      parameter: [{ $: "%" + upper + "%", type: "S" }]
    };
  }

  function renderHeaderLookupResults(key, rows, term) {
    var config = HEADER_LOOKUPS[key];
    var container = headerLookupResults(key);
    var seen = {};
    var count = 0;
    container.innerHTML = "";
    rows.slice(0, 50).forEach(function (row) {
      var code = text(row[config.codeField]);
      var description = text(row[config.descriptionField]);
      var identity = code + "\u0000" + description;
      var button;
      if (!code || seen[identity]) return;
      seen[identity] = true;
      count += 1;
      button = document.createElement("button");
      button.type = "button";
      button.className = "header-lookup__result";
      button.setAttribute("role", "option");
      button.setAttribute("data-header-lookup-select", key);
      button.setAttribute("data-lookup-code", code);
      button.setAttribute("data-lookup-description", description);
      button.setAttribute("aria-label", "Selecionar " + headerLookupDisplay(code, description));
      button.innerHTML = '<span class="header-lookup__code"></span><span class="header-lookup__description"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
      button.querySelector(".header-lookup__code").textContent = code;
      button.querySelector(".header-lookup__description").textContent = description || "Sem descrição";
      button.querySelector(".header-lookup__description").title = description || "Sem descrição";
      container.appendChild(button);
    });
    if (!count) showHeaderLookupMessage(key, "Nenhum resultado para “" + term + "”.");
    else {
      container.hidden = false;
      headerLookupInput(key).setAttribute("aria-expanded", "true");
    }
  }

  function searchHeaderLookup(key, term) {
    var config = HEADER_LOOKUPS[key];
    var requestSequence;
    term = text(term);
    if (!config) return Promise.resolve();
    if (term.length < 2) {
      state.headerLookupSequences[key] = (state.headerLookupSequences[key] || 0) + 1;
      showHeaderLookupMessage(key, term ? "Digite ao menos dois caracteres." : "Digite um código ou parte da descrição.");
      return Promise.resolve();
    }
    requestSequence = (state.headerLookupSequences[key] || 0) + 1;
    state.headerLookupSequences[key] = requestSequence;
    closeHeaderLookups(key);
    showHeaderLookupMessage(key, "Pesquisando…");
    return loadAllRecords({
      rootEntity: config.rootEntity,
      fields: [config.codeField, config.descriptionField],
      criteria: headerLookupCriteria(config, term),
      orderByExpression: config.descriptionField
    }).then(function (rows) {
      if (requestSequence !== state.headerLookupSequences[key]) return;
      renderHeaderLookupResults(key, rows, term);
    }).catch(function (error) {
      if (requestSequence !== state.headerLookupSequences[key]) return;
      showHeaderLookupMessage(key, functionalError(error, "Não foi possível concluir a pesquisa."));
    });
  }

  function lookupRecordByCode(key, code) {
    var config = HEADER_LOOKUPS[key];
    if (!config || !text(code)) return Promise.resolve(null);
    return loadAllRecords({
      rootEntity: config.rootEntity,
      fields: [config.codeField, config.descriptionField],
      criteria: criteriaEquals("this." + config.codeField, code, config.codeType)
    }).then(function (rows) { return rows[0] || null; });
  }

  function setModelFeedback(message, tone) {
    var feedback = byId("headerModelFeedback");
    feedback.textContent = message || "";
    feedback.className = "header-model-feedback header-model-feedback--" + (tone || "warning");
    feedback.hidden = !message;
  }

  function tryOpenSankhyaApp(appId, params) {
    var attempts = [
      function () { return global.sankhya && typeof global.sankhya.openApp === "function" && (global.sankhya.openApp(appId, params) || true); },
      function () { return typeof global.openApp === "function" && (global.openApp(appId, params) || true); },
      function () { return global.parent && typeof global.parent.openApp === "function" && (global.parent.openApp(appId, params) || true); },
      function () { return global.top && typeof global.top.openApp === "function" && (global.top.openApp(appId, params) || true); }
    ];
    var index;
    for (index = 0; index < attempts.length; index += 1) {
      try { if (attempts[index]()) return true; }
      catch (error) { if (global.console && global.console.warn) global.console.warn("Falha ao abrir tela do Sankhya.", error); }
    }
    return false;
  }

  function openPartnerRegistration() {
    closeHeaderLookup("partner");
    if (tryOpenSankhyaApp("br.com.sankhya.core.cad.parceiros", {})) return;
    if (global.GEOMAT_PREVIEW_ADAPTER) return;
    setModelFeedback("Não foi possível abrir o cadastro de parceiros neste contexto.", "warning");
  }

  function openKitRegistration() {
    if (tryOpenSankhyaApp("br.com.sankhya.menu.adicional.AD_TGFKITZOHO", {})) return;
    if (global.GEOMAT_PREVIEW_ADAPTER) return;
    global.alert("Não foi possível abrir o cadastro de KIT neste contexto.");
  }

  function configuredModelNumber(row) {
    var raw = text(row && row.INTEIRO) || text(row && row.TEXTO);
    var parsed = parseJson(raw);
    var match;
    if (parsed && typeof parsed === "object") raw = text(first(parsed, ["NUNOTA", "nunota", "modelo", "model"]));
    match = raw.match(/\d+/);
    return match ? match[0] : "";
  }

  function applyOrderModelDefaults(note, assessmentSequence) {
    var tasks = [];
    Object.keys(HEADER_LOOKUPS).forEach(function (key) {
      var config = HEADER_LOOKUPS[key];
      var code = text(note[config.modelField]);
      if (key === "partner" || !code) return;
      tasks.push(lookupRecordByCode(key, code).then(function (row) {
        if (assessmentSequence !== state.assessmentSequence) return;
        setHeaderLookupValue(key, code, row ? row[config.descriptionField] : "", false);
      }).catch(function (error) {
        if (assessmentSequence !== state.assessmentSequence) return;
        setHeaderLookupValue(key, code, "", false);
        if (global.console && global.console.warn) global.console.warn("Não foi possível obter a descrição de " + config.rootEntity + ".", error);
      }));
    });
    return Promise.all(tasks);
  }

  function applySavedHeaderValues(opportunity, assessmentSequence) {
    var saved = opportunity && opportunity.headerValues || {};
    var tasks = [];
    Object.keys(HEADER_LOOKUPS).forEach(function (key) {
      var config = HEADER_LOOKUPS[key];
      var code = text(saved[config.persistField]);
      if (!code) return;
      tasks.push(lookupRecordByCode(key, code).then(function (row) {
        if (assessmentSequence !== state.assessmentSequence) return;
        setHeaderLookupValue(key, code, row ? row[config.descriptionField] : "", false);
      }).catch(function (error) {
        if (assessmentSequence !== state.assessmentSequence) return;
        setHeaderLookupValue(key, code, "", false);
        if (global.console && global.console.warn) global.console.warn("Não foi possível obter um campo salvo da avaliação.", error);
      }));
    });
    return Promise.all(tasks);
  }

  function loadOrderModel(assessmentSequence) {
    byId("headerModel").value = "Consultando " + ORDER_MODEL_PARAMETER + "…";
    setModelFeedback("", "warning");
    return loadAllRecords({
      rootEntity: "ParametroSistema",
      fields: ["CHAVE", "CODUSU", "INTEIRO", "TEXTO"],
      criteria: {
        expression: { $: "this.CHAVE = ? AND this.CODUSU = ?" },
        parameter: [{ $: ORDER_MODEL_PARAMETER, type: "S" }, { $: "0", type: "I" }]
      }
    }).then(function (rows) {
      var parameter = rows.filter(function (row) { return text(row.CODUSU) === "0"; })[0] || rows[0];
      var modelNumber;
      if (!parameter) throw { functionalMessage: "O parâmetro " + ORDER_MODEL_PARAMETER + " não está configurado." };
      modelNumber = configuredModelNumber(parameter);
      if (!modelNumber) throw { functionalMessage: "O parâmetro " + ORDER_MODEL_PARAMETER + " não contém uma nota modelo válida." };
      if (assessmentSequence !== state.assessmentSequence) return null;
      byId("headerModel").value = modelNumber + " - Carregando modelo…";
      return loadAllRecords({
        rootEntity: "CabecalhoNota",
        fields: ["NUNOTA", "NUMNOTA", "CODEMP", "CODTIPOPER", "CODTIPVENDA", "CODVEND", "CODCENCUS", "CODPROJ", "CODNAT"],
        criteria: criteriaEquals("this.NUNOTA", modelNumber, "I")
      }).then(function (notes) {
        var note = notes[0];
        if (!note) throw { functionalMessage: "A nota modelo " + modelNumber + " não foi localizada." };
        if (assessmentSequence !== state.assessmentSequence) return null;
        byId("headerModel").value = modelNumber + (text(note.NUMNOTA) ? " - Nota " + text(note.NUMNOTA) : " - Modelo configurado");
        return applyOrderModelDefaults(note, assessmentSequence).then(function () {
          if (assessmentSequence === state.assessmentSequence) setModelFeedback("", "success");
          return note;
        });
      });
    });
  }

  function loadZohoItems(opportunity) {
    return loadAllRecords({
      rootEntity: "AD_ZOHOITE",
      fields: ZOHO_ITEM_FIELDS,
      criteria: criteriaEquals("this.NUNICO", opportunity.id, "I")
    }).then(function (rows) {
      return rows.sort(function (firstItem, secondItem) {
        return number(firstItem.SEQUENCIA, 0) - number(secondItem.SEQUENCIA, 0)
          || number(firstItem.SEQPRODZOHO, 0) - number(secondItem.SEQPRODZOHO, 0);
      }).map(function (row, index) {
        return {
          sequence: number(row.SEQUENCIA, index + 1),
          zohoSequence: number(row.SEQPRODZOHO, index + 1),
          quoteId: text(row.IDQUOTE),
          externalId: text(row.CODPRODZOHO),
          name: text(row.DESCRPRODZOHO) || "Item " + (index + 1),
          quantity: number(row.QTDNEGZOHO, 1),
          unitPrice: number(row.VLRUNITZOHO, 0),
          componentsText: text(row.COMPONENTES),
          directProductCode: text(row.CODPROD),
          directProductDescription: "",
          manualKit: !text(row.CODPRODZOHO),
          newItem: false
        };
      });
    });
  }

  function componentLines(value) {
    return String(value == null ? "" : value).split(/\r?\n/).map(function (line) {
      return line.trim();
    }).filter(function (line) { return !!line; });
  }

  function componentQuantity(value, fallback) {
    var match = text(value).match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:X|UN|UND|UNID(?:ADE)?S?)?\s*[-:–—.)]/i);
    var parsed = match ? number(match[1], 0) : 0;
    return parsed > 0 ? parsed : number(fallback, 1);
  }

  function normalizedComponentTokens(value) {
    var normalized = text(value).toUpperCase();
    if (typeof normalized.normalize === "function") normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    normalized = normalized.replace(/^\s*\d+(?:[.,]\d+)?\s*(?:X|UN|UND|UNID(?:ADE)?S?)?\s*[-:–—.)]*\s*/i, "");
    return normalized.split(/[^A-Z0-9]+/).map(function (token) {
      if (token.length > 3 && /S$/.test(token) && !/SS$/.test(token)) return token.slice(0, -1);
      return token;
    }).filter(function (token) {
      return token.length > 1 && ["DE", "DA", "DO", "DAS", "DOS", "EM", "COM", "PARA", "POR"].indexOf(token) < 0;
    });
  }

  function componentMatchScore(sourceText, productDescription) {
    var source = normalizedComponentTokens(sourceText);
    var target = normalizedComponentTokens(productDescription);
    var targetSet = {};
    var intersection = 0;
    if (!source.length || !target.length) return 0;
    target.forEach(function (token) { targetSet[token] = true; });
    source.forEach(function (token) { if (targetSet[token]) intersection += 1; });
    if (!intersection) return 0;
    return (intersection / source.length) * 0.7 + (intersection / target.length) * 0.3;
  }

  function baseComponentLine(item, kitId, componentText) {
    return {
      groupKey: "item|" + text(item.sequence),
      externalId: item.externalId,
      externalName: item.name,
      sourceSequence: item.sequence,
      zohoItemSequence: item.zohoSequence,
      componentText: componentText || "",
      kitId: kitId || "",
      kitComponentCode: "",
      kitComponentDescription: "",
      directProductCode: item.directProductCode || "",
      directProductDescription: item.directProductDescription || "",
      directProductManual: false,
      manualKit: !!item.manualKit,
      newItem: !!item.newItem,
      productCode: "",
      productDescription: "",
      sourceQuantity: item.quantity,
      quantity: componentQuantity(componentText, item.quantity),
      unitPrice: 0,
      sourceUnitPrice: item.unitPrice,
      manual: false,
      unmatched: true,
      matchStatus: "unmatched",
      matchReason: "Sem correspondência automática"
    };
  }

  function directProductLine(item, kitId, reason) {
    var line = baseComponentLine(item, kitId, "");
    line.isComponent = false;
    line.quantity = item.quantity;
    line.unitPrice = item.unitPrice;
    line.matchReason = reason || "Item CRM sem componentes";
    return line;
  }

  function matchItemComponents(item, kitId, registeredComponents) {
    var receivedLines = componentLines(item.componentsText);
    var available = registeredComponents.slice();
    var receivedResults = [];
    var pending = receivedLines.map(function (receivedText, index) { return { text: receivedText, sourceIndex: index }; });
    var lines;
    function rankedComponents(receivedText) {
      return available.map(function (component, index) {
        return { component: component, index: index, score: componentMatchScore(receivedText, component.description) };
      }).sort(function (firstMatch, secondMatch) { return secondMatch.score - firstMatch.score; });
    }
    function matchedLine(received, match) {
      var line = baseComponentLine(item, kitId, received.text);
      line.kitComponentCode = match.component.code;
      line.kitComponentDescription = match.component.description;
      line.productCode = match.component.code;
      line.productDescription = match.component.description;
      line.unmatched = false;
      line.matchStatus = match.score >= 0.999 ? "exact" : "similar";
      line.matchReason = match.score >= 0.999 ? "Correspondência exata" : "Correspondência automática por descrição";
      return line;
    }
    while (pending.length && available.length) {
      var candidates = pending.map(function (received, pendingIndex) {
        var ranked = rankedComponents(received.text);
        var best = ranked[0];
        var second = ranked[1];
        return {
          received: received,
          pendingIndex: pendingIndex,
          best: best,
          confident: best && best.score >= 0.64 && (!second || best.score - second.score >= 0.14)
        };
      }).filter(function (candidate) { return candidate.confident; }).sort(function (firstCandidate, secondCandidate) {
        return secondCandidate.best.score - firstCandidate.best.score;
      });
      var chosen = candidates[0];
      if (!chosen) break;
      receivedResults[chosen.received.sourceIndex] = matchedLine(chosen.received, chosen.best);
      available.splice(chosen.best.index, 1);
      pending.splice(chosen.pendingIndex, 1);
    }
    pending.forEach(function (received) {
      var ranked = rankedComponents(received.text);
      var best = ranked[0];
      var line;
      line = baseComponentLine(item, kitId, received.text);
      if (best) {
        available.splice(best.index, 1);
        line.kitComponentCode = best.component.code;
        line.kitComponentDescription = best.component.description;
        line.matchReason = "Correspondência ambígua; confirme o produto Sankhya";
      } else line.matchReason = "O KIT não possui componente correspondente";
      receivedResults[received.sourceIndex] = line;
    });
    lines = receivedResults.filter(function (line) { return !!line; });
    available.forEach(function (component) {
      var line = baseComponentLine(item, kitId, "Componente não informado no Zoho");
      line.kitComponentCode = component.code;
      line.kitComponentDescription = component.description;
      line.matchReason = "Componente cadastrado no KIT sem linha correspondente no Zoho";
      lines.push(line);
    });
    if (!receivedLines.length && !registeredComponents.length) lines.push(directProductLine(item, kitId, "Item CRM sem componentes"));
    if (lines.length === 1) lines[0].unitPrice = item.unitPrice;
    return lines;
  }

  function reconcileOpportunity(opportunity) {
    return Promise.all([loadZohoItems(opportunity), loadSavedComponents(opportunity)]).then(function (result) {
      state.savedComponents = result[1];
      return reconcileZohoItems(result[0], result[1]);
    });
  }

  function loadSavedComponents(opportunity) {
    return loadAllRecords({
      rootEntity: "AD_ZOHOITECOMP",
      fields: ["NUNICO", "SEQUENCIA", "SEQCOMP", "DESCRCOMP", "CODPROD", "QTDNEG", "VLRUNIT", "ATIVO"],
      criteria: criteriaEquals("this.NUNICO", opportunity.id, "I"),
      orderByExpression: "SEQUENCIA, SEQCOMP"
    });
  }

  function applySavedComponents(item, itemLines, savedComponents, productDescriptions) {
    var active = savedComponents.filter(function (saved) {
      return text(saved.NUNICO) === text(state.currentOpportunity && state.currentOpportunity.id)
        && text(saved.SEQUENCIA) === text(item.sequence)
        && text(saved.ATIVO || "S") !== "N";
    }).sort(function (first, second) { return number(first.SEQCOMP, 0) - number(second.SEQCOMP, 0); });
    var used = {};
    active.forEach(function (saved, savedIndex) {
      var normalized = normalizedComponentTokens(saved.DESCRCOMP).join(" ");
      var lineIndex = -1;
      itemLines.some(function (line, index) {
        if (used[index] || line.isComponent === false) return false;
        if (normalized && normalizedComponentTokens(line.componentText).join(" ") === normalized) { lineIndex = index; return true; }
        return false;
      });
      if (lineIndex < 0 && itemLines[savedIndex] && itemLines[savedIndex].isComponent !== false && !used[savedIndex]) lineIndex = savedIndex;
      if (lineIndex < 0) {
        itemLines.push(baseComponentLine(item, "", text(saved.DESCRCOMP) || "Componente salvo"));
        lineIndex = itemLines.length - 1;
      }
      used[lineIndex] = true;
      itemLines[lineIndex].productCode = text(saved.CODPROD);
      itemLines[lineIndex].productDescription = productDescriptions[text(saved.CODPROD)] || "Produto " + text(saved.CODPROD);
      itemLines[lineIndex].quantity = number(saved.QTDNEG, itemLines[lineIndex].quantity);
      itemLines[lineIndex].unitPrice = number(saved.VLRUNIT, itemLines[lineIndex].unitPrice);
      itemLines[lineIndex].savedComponentSequence = text(saved.SEQCOMP);
      itemLines[lineIndex].unmatched = false;
      itemLines[lineIndex].matchStatus = "saved";
      itemLines[lineIndex].matchReason = "Vínculo salvo na avaliação";
    });
    return itemLines;
  }

  function reconcileZohoItems(items, savedComponents) {
    var externalIds = [];
    var seen = {};
    items.forEach(function (item) {
      if (item.externalId && !seen[item.externalId]) { seen[item.externalId] = true; externalIds.push(item.externalId); }
    });
    if (!items.length) return Promise.resolve([]);
    return (externalIds.length ? loadAllRecords({
      rootEntity: "AD_TGFKITZOHO",
      fields: ["NUNICO", "ID"],
      criteria: criteriaIn("this.ID", externalIds, "S")
    }) : Promise.resolve([])).then(function (mappings) {
      var kitIds = [];
      var kitSeen = {};
      mappings.forEach(function (mapping) {
        if (mapping.NUNICO && !kitSeen[mapping.NUNICO]) { kitSeen[mapping.NUNICO] = true; kitIds.push(mapping.NUNICO); }
      });
      if (!kitIds.length) return { mappings: mappings, kitItems: [] };
      return loadAllRecords({
        rootEntity: "AD_TGFKITITE",
        fields: ["NUNICO", "SEQUENCIA", "CODPROD"],
        criteria: criteriaIn("this.NUNICO", kitIds, "I")
      }).then(function (kitItems) {
        return { mappings: mappings, kitItems: kitItems };
      });
    }).then(function (result) {
      var productCodes = [];
      var productSeen = {};
      result.kitItems.forEach(function (item) {
        var code = text(item.CODPROD);
        if (code && !productSeen[code]) { productSeen[code] = true; productCodes.push(code); }
      });
      items.forEach(function (item) {
        if (item.directProductCode && !productSeen[item.directProductCode]) {
          productSeen[item.directProductCode] = true;
          productCodes.push(item.directProductCode);
        }
      });
      (savedComponents || []).forEach(function (saved) {
        var savedCode = text(saved.CODPROD);
        if (savedCode && !productSeen[savedCode]) { productSeen[savedCode] = true; productCodes.push(savedCode); }
      });
      if (!productCodes.length) { result.products = []; return result; }
      return loadAllRecords({
        rootEntity: "Produto",
        fields: ["CODPROD", "DESCRPROD"],
        criteria: criteriaIn("this.CODPROD", productCodes, "I")
      }).then(function (products) { result.products = products; return result; });
    }).then(function (result) {
      var byExternal = {};
      var itemsByKit = {};
      var productDescriptions = {};
      var lines = [];
      (result.products || []).forEach(function (product) {
        productDescriptions[text(product.CODPROD)] = text(product.DESCRPROD);
      });
      items.forEach(function (item) {
        item.directProductDescription = productDescriptions[item.directProductCode] || (item.directProductCode ? "Produto " + item.directProductCode : "");
      });
      result.mappings.forEach(function (mapping) { byExternal[mapping.ID] = mapping.NUNICO; });
      result.kitItems.sort(function (firstItem, secondItem) {
        return number(firstItem.SEQUENCIA, 0) - number(secondItem.SEQUENCIA, 0);
      }).forEach(function (kitItem) {
        if (!itemsByKit[kitItem.NUNICO]) itemsByKit[kitItem.NUNICO] = [];
        itemsByKit[kitItem.NUNICO].push({
          code: text(kitItem.CODPROD),
          description: productDescriptions[text(kitItem.CODPROD)] || "Produto " + text(kitItem.CODPROD)
        });
      });
      items.forEach(function (item) {
        var kitId = byExternal[item.externalId];
        var components = kitId ? (itemsByKit[kitId] || []) : [];
        var itemLines;
        if (!kitId) {
          itemLines = componentLines(item.componentsText);
          itemLines = applySavedComponents(item, itemLines.map(function (componentText) {
            var line = baseComponentLine(item, "", componentText);
            line.matchReason = "Componente sem KIT cadastrado no Sankhya";
            return line;
          }), savedComponents || [], productDescriptions);
          if (!itemLines.length) itemLines.push(directProductLine(item, "", "Item CRM sem componentes"));
          itemLines.forEach(function (line) { lines.push(line); });
          return;
        }
        applySavedComponents(item, matchItemComponents(item, kitId, components), savedComponents || [], productDescriptions).forEach(function (line) { lines.push(line); });
      });
      return lines;
    });
  }

  function unmatchedLine(item) {
    return baseComponentLine(item, "", item.componentText || item.name);
  }

  function openOpportunity(opportunity) {
    var dialog = byId("opportunityDialog");
    var assessmentSequence = state.assessmentSequence + 1;
    var modelPromise;
    var itemsPromise;
    state.assessmentSequence = assessmentSequence;
    state.currentOpportunity = opportunity;
    state.lines = [];
    state.savedComponents = [];
    state.dirty = false;
    state.saving = false;
    renderCrmReference(opportunity);
    selectAssessmentTab("header", false);
    byId("opportunityDialogTitle").textContent = opportunity.prospect;
    byId("opportunityDialogSubtitle").textContent = "Deal " + (opportunity.dealId || "não informado") + " · Quote " + (opportunity.quoteId || "não informada");
    Object.keys(HEADER_LOOKUPS).forEach(clearHeaderLookupValue);
    if (opportunity.owner !== "Não informado") setHeaderLookupValue("seller", "", opportunity.owner, false);
    byId("headerModel").value = "Consultando parâmetro…";
    setModelFeedback("", "warning");
    setFeedback(byId("assessmentSaveFeedback"), "");
    byId("itemList").innerHTML = '<div class="product-empty">Carregando os kits e suas listas de componentes.</div>';
    byId("reconciliationAlerts").innerHTML = "";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    setLoading("Carregando avaliação", "Organizando os kits e conciliando seus componentes.");
    modelPromise = loadOrderModel(assessmentSequence).then(function () {
      return applySavedHeaderValues(opportunity, assessmentSequence);
    }).catch(function (error) {
      if (assessmentSequence !== state.assessmentSequence) return;
      byId("headerModel").value = "Modelo não disponível";
      setModelFeedback(functionalError(error, "Não foi possível carregar a nota modelo."), "warning");
      if (global.console && global.console.error) global.console.error("Falha ao carregar a nota modelo.", error);
    });
    itemsPromise = reconcileOpportunity(opportunity).then(function (lines) {
      if (assessmentSequence !== state.assessmentSequence) return;
      state.lines = lines;
      renderLines();
    }).catch(function (error) {
      if (assessmentSequence !== state.assessmentSequence) return;
      state.lines = [];
      renderLines();
      renderAlert("Não foi possível consultar os itens da AD_ZOHOITE e os componentes dos kits.", "warning");
      if (global.console && global.console.error) global.console.error("Falha ao conciliar kits.", error);
    });
    Promise.all([modelPromise, itemsPromise]).then(clearLoading, function (error) { clearLoading(); throw error; });
  }

  function renderAlert(message, tone) {
    var alert = document.createElement("div");
    alert.className = "reconciliation-alert reconciliation-alert--" + tone;
    alert.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg><span></span>';
    alert.querySelector("span").textContent = message;
    byId("reconciliationAlerts").appendChild(alert);
  }

  function renderLines() {
    var list = byId("itemList");
    var groups = componentGroups();
    var sourceItemCount = groups.length;
    var componentCount = state.lines.filter(function (line) { return line.isComponent !== false; }).length;
    var directCount = groups.filter(function (group) {
      return !!group.entries[0].line.directProductCode && !group.entries.some(function (entry) { return entry.line.isComponent !== false; });
    }).length;
    list.innerHTML = "";
    byId("reconciliationAlerts").innerHTML = "";
    byId("itemsSummary").textContent = sourceItemCount + (sourceItemCount === 1 ? " item CRM · " : " itens CRM · ")
      + componentCount + (componentCount === 1 ? " componente" : " componentes")
      + (directCount ? " · " + directCount + (directCount === 1 ? " produto direto." : " produtos diretos.") : ".");
    byId("itemsTabCount").textContent = String(sourceItemCount);
    byId("headerTabCount").textContent = "Conferir";
    updateItemsValueComparison();
    groups.forEach(function (group) { list.appendChild(kitGroup(group)); });
    if (!state.lines.length) {
      var empty = document.createElement("div");
      empty.className = "product-empty";
      empty.textContent = "Nenhum item disponível para avaliação.";
      list.appendChild(empty);
    }
    refreshCreateOrderButton();
  }

  function updateItemsValueComparison() {
    var crmTotal = 0;
    var erpTotal = 0;
    var linkedCount = 0;
    componentGroups().forEach(function (group) {
      var firstLine = group.entries[0].line;
      var components = group.entries.filter(function (entry) { return entry.line.isComponent !== false; });
      crmTotal += number(firstLine.sourceQuantity, 0) * number(firstLine.sourceUnitPrice, 0);
      if (components.length) {
        components.forEach(function (entry) {
          if (!entry.line.productCode) return;
          erpTotal += number(entry.line.quantity, 0) * number(entry.line.unitPrice, 0);
          linkedCount += 1;
        });
      } else if (firstLine.directProductCode) {
        erpTotal += number(firstLine.sourceQuantity, 0) * number(firstLine.sourceUnitPrice, 0);
        linkedCount += 1;
      }
    });
    var difference = erpTotal - crmTotal;
    var balance = Math.abs(difference) < 0.005 ? "equal" : (difference > 0 ? "above" : "below");
    byId("crmTotalValue").textContent = currencyValue(crmTotal);
    byId("erpTotalValue").textContent = currencyValue(erpTotal);
    byId("erpTotalSummary").textContent = linkedCount
      ? linkedCount + (linkedCount === 1 ? " produto vinculado" : " produtos vinculados")
      : "Nenhum produto vinculado";
    byId("itemsTotalDifference").textContent = currencyValue(difference);
    byId("itemsTotalDifferenceStatus").textContent = balance === "equal"
      ? "Totais equivalentes"
      : (balance === "above" ? "ERP acima do CRM" : "ERP abaixo do CRM");
    byId("itemsTotalDifferenceMetric").setAttribute("data-balance", balance);
  }

  function componentGroups() {
    var groups = [];
    var byKey = {};
    state.lines.forEach(function (line, index) {
      var key = line.groupKey || (line.externalId
        ? text(line.zohoItemSequence) + "|" + line.externalId
        : "item|" + text(line.sourceSequence || index));
      if (!byKey[key]) {
        byKey[key] = { key: key, entries: [] };
        groups.push(byKey[key]);
      }
      byKey[key].entries.push({ line: line, index: index });
    });
    return groups;
  }

  function componentGroupTotal(entries) {
    return entries.reduce(function (total, entry) {
      return total + number(entry.line.quantity, 0) * number(entry.line.unitPrice, 0);
    }, 0);
  }

  function updateKitGroupSubtotals() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-kit-total-lines]"), function (subtotal) {
      var entries = subtotal.getAttribute("data-kit-total-lines").split(",").filter(Boolean).map(function (index) {
        return { line: state.lines[Number(index)] };
      }).filter(function (entry) { return !!entry.line; });
      subtotal.textContent = currencyValue(componentGroupTotal(entries));
    });
  }

  function kitGroup(group) {
    var firstLine = group.entries[0].line;
    var componentEntries = group.entries.filter(function (entry) { return entry.line.isComponent !== false; });
    var pending = componentEntries.filter(function (entry) { return !entry.line.productCode; }).length;
    var directLinked = !componentEntries.length && !!firstLine.directProductCode;
    var groupPending = !directLinked && (!componentEntries.length || pending > 0);
    var section = document.createElement("article");
    var header = document.createElement("header");
    var identity = document.createElement("div");
    var metrics = document.createElement("div");
    var directProduct = document.createElement("div");
    var list = document.createElement("div");
    var columns = document.createElement("div");
    var subtotal = document.createElement("footer");
    section.className = "kit-group";
    section.setAttribute("data-kit-pending", groupPending ? "true" : "false");
    header.className = "kit-group__header";
    identity.className = "kit-group__identity";
    identity.innerHTML = '<span class="kit-group__label"></span><h4></h4><p></p>';
    identity.querySelector(".kit-group__label").textContent = firstLine.manualKit ? "KIT adicionado manualmente" : "Item recebido do CRM";
    identity.querySelector("h4").textContent = firstLine.externalName || "Item incluído manualmente";
    identity.querySelector("p").textContent = firstLine.externalId
      ? "Código Zoho " + firstLine.externalId
      : "Item adicionado nesta avaliação";
    metrics.className = "kit-group__metrics";
    metrics.innerHTML = '<span class="kit-group__count"></span><span class="kit-group__source-value"></span><span class="kit-group__state"></span><button type="button" class="button button--secondary kit-group__add-component" data-add-component=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Componente</span></button>';
    metrics.querySelector(".kit-group__count").textContent = componentEntries.length ? componentEntries.length + (componentEntries.length === 1 ? " componente" : " componentes") : "Sem componentes";
    metrics.querySelector(".kit-group__source-value").textContent = "Qtd.: " + quantityValue(firstLine.sourceQuantity) + " · Valor: " + unitPriceValue(firstLine.sourceUnitPrice);
    metrics.querySelector(".kit-group__state").textContent = directLinked
      ? "Produto direto vinculado"
      : (pending ? pending + (pending === 1 ? " vínculo pendente" : " vínculos pendentes") : (componentEntries.length ? "Componentes vinculados" : "Vínculo direto pendente"));
    metrics.querySelector(".kit-group__state").className = "kit-group__state kit-group__state--" + (groupPending ? "pending" : "complete");
    metrics.querySelector("[data-add-component]").setAttribute("data-add-component", group.key);
    metrics.querySelector("[data-add-component]").setAttribute("aria-label", "Adicionar componente ao KIT " + (firstLine.externalName || "manual"));
    metrics.querySelector("[data-add-component]").setAttribute("title", "Adicionar componente ao KIT");
    header.appendChild(identity);
    header.appendChild(metrics);
    directProduct.className = "kit-direct-product";
    directProduct.setAttribute("data-direct-linked", directLinked ? "true" : "false");
    directProduct.innerHTML = '<div class="kit-direct-product__source"><span>Produto direto</span><strong>Usar o próprio item recebido do CRM</strong></div>'
      + '<div class="kit-direct-product__product"><span>Produto Sankhya</span><strong></strong></div>'
      + '<div class="kit-direct-product__value"><span>Quantidade</span><strong></strong></div>'
      + '<div class="kit-direct-product__value"><span>Valor unitário</span><strong></strong></div>'
      + '<div class="kit-direct-product__actions"><button type="button" class="button button--secondary" data-link-kit-product=""><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg><span></span></button><button type="button" class="icon-button" data-remove-kit-product="" aria-label="Remover produto direto" title="Remover produto direto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/></svg></button></div>';
    directProduct.querySelector(".kit-direct-product__product strong").textContent = directLinked
      ? firstLine.directProductCode + " · " + firstLine.directProductDescription
      : "Não vinculado";
    directProduct.querySelectorAll(".kit-direct-product__value strong")[0].textContent = quantityValue(firstLine.sourceQuantity);
    directProduct.querySelectorAll(".kit-direct-product__value strong")[1].textContent = unitPriceValue(firstLine.sourceUnitPrice);
    directProduct.querySelector("[data-link-kit-product]").setAttribute("data-link-kit-product", group.key);
    directProduct.querySelector("[data-link-kit-product]").setAttribute("aria-label", (directLinked ? "Trocar" : "Vincular") + " produto direto do item " + (firstLine.externalName || "CRM"));
    directProduct.querySelector("[data-link-kit-product]").setAttribute("title", directLinked ? "Trocar produto direto" : "Vincular produto direto");
    directProduct.querySelector("[data-link-kit-product] span").textContent = directLinked ? "Trocar" : "Vincular";
    directProduct.querySelector("[data-remove-kit-product]").setAttribute("data-remove-kit-product", group.key);
    directProduct.querySelector("[data-remove-kit-product]").hidden = !directLinked;
    columns.className = "component-list__columns";
    columns.innerHTML = "<span>Componente recebido</span><span>Produto Sankhya</span><span>Quantidade</span><span>Valor unitário</span><span>Ações</span>";
    list.className = "component-list";
    list.appendChild(columns);
    componentEntries.forEach(function (entry, position) {
      list.appendChild(componentRow(entry.line, entry.index, position + 1));
    });
    subtotal.className = "kit-group__subtotal";
    subtotal.innerHTML = '<span>Total dos componentes</span><strong data-kit-total-lines=""></strong>';
    subtotal.querySelector("strong").setAttribute("data-kit-total-lines", componentEntries.map(function (entry) { return entry.index; }).join(","));
    subtotal.querySelector("strong").textContent = currencyValue(componentGroupTotal(componentEntries));
    if (componentEntries.length) list.appendChild(subtotal);
    section.appendChild(header);
    if (!componentEntries.length) section.appendChild(directProduct);
    if (componentEntries.length) section.appendChild(list);
    return section;
  }

  function componentRow(line, index, position) {
    var row = document.createElement("div");
    var source = document.createElement("div");
    var product = document.createElement("div");
    var quantity = document.createElement("label");
    var price = document.createElement("label");
    var actions = document.createElement("div");
    var link = document.createElement("button");
    var remove = document.createElement("button");
    var status = document.createElement("span");
    var statusLabel = {
      exact: "Correspondência exata",
      similar: "Correspondência automática",
      saved: "Vínculo já informado",
      manual: "Escolha manual",
      unmatched: "Revisar componente"
    }[line.matchStatus] || "Revisar componente";
    row.className = "component-row";
    row.setAttribute("data-line-index", String(index));
    row.setAttribute("data-unmatched", line.productCode ? "false" : "true");
    row.setAttribute("data-manual", line.manual ? "true" : "false");
    source.className = "component-row__source";
    source.innerHTML = '<span class="component-row__sequence"></span><div><strong></strong><span class="component-row__reason"></span></div>';
    source.querySelector(".component-row__sequence").textContent = String(position).padStart(2, "0");
    source.querySelector("strong").textContent = line.componentText || "Componente não informado no Zoho";
    source.querySelector(".component-row__reason").textContent = line.matchReason || "Vínculo pendente";
    status.className = "match-status match-status--" + (line.productCode ? (line.matchStatus || "saved") : "unmatched");
    status.textContent = statusLabel;
    status.title = line.matchReason || statusLabel;
    source.querySelector("div").appendChild(status);
    product.className = "component-row__product";
    product.innerHTML = '<span class="component-row__mobile-label">Produto Sankhya</span><strong></strong><small></small>';
    product.querySelector("strong").textContent = line.productCode ? line.productCode + " · " + line.productDescription : "Não vinculado";
    product.querySelector("small").textContent = !line.productCode && line.kitComponentCode
      ? "Sugestão: " + line.kitComponentCode + " · " + line.kitComponentDescription
      : "";
    quantity.className = "component-row__number";
    quantity.innerHTML = '<span class="component-row__mobile-label">Quantidade</span><input type="text" inputmode="decimal" autocomplete="off" data-line-quantity="' + index + '">';
    quantity.querySelector("input").value = quantityValue(line.quantity);
    price.className = "component-row__number";
    price.innerHTML = '<span class="component-row__mobile-label">Valor unitário</span><input type="text" inputmode="decimal" autocomplete="off" data-line-price="' + index + '">';
    price.querySelector("input").value = unitPriceValue(line.unitPrice);
    actions.className = "component-row__actions";
    link.type = "button";
    link.className = "button button--secondary component-product-button";
    link.setAttribute("data-link-product", String(index));
    link.setAttribute("aria-label", (line.productCode ? "Trocar" : "Vincular") + " produto do componente " + (line.componentText || position));
    link.setAttribute("title", line.productCode ? "Trocar produto Sankhya" : "Vincular produto Sankhya");
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg><span></span>';
    link.querySelector("span").textContent = line.productCode ? "Trocar" : "Vincular";
    remove.type = "button";
    remove.className = "icon-button";
    remove.setAttribute("data-remove-line", String(index));
    remove.setAttribute("aria-label", "Remover componente " + (line.componentText || index + 1));
    remove.setAttribute("title", "Remover componente");
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/></svg>';
    actions.appendChild(link);
    actions.appendChild(remove);
    row.appendChild(source);
    row.appendChild(product);
    row.appendChild(quantity);
    row.appendChild(price);
    row.appendChild(actions);
    return row;
  }

  function openProductDialog(target) {
    var group = target && target.type === "kit" ? componentGroups().filter(function (item) { return item.key === target.key; })[0] : null;
    var line = group ? group.entries[0].line : (target && target.type === "component" ? state.lines[target.index] : null);
    var directTarget = !!group;
    var hasZohoSource = !!(line && !line.manualKit && (text(line.externalName) || text(line.externalId)));
    var suggestedSearch = hasZohoSource ? (directTarget ? text(line.externalName) : (text(line.componentText) || text(line.externalName))) : "";
    var sourceContext = byId("productSourceContext");
    state.productTarget = target;
    state.productSearchSequence += 1;
    state.selectedProductCode = "";
    byId("productSearchInput").value = suggestedSearch;
    renderProductResults([], "", false, "Digite um código ou parte da descrição para localizar o produto.");
    setFeedback(byId("productSearchFeedback"), "");
    byId("productResultsSummary").textContent = "Aguardando pesquisa";
    byId("productDialogTitle").textContent = directTarget ? "Vincular produto do item CRM" : (hasZohoSource ? "Vincular produto do componente" : "Selecionar produto Sankhya");
    byId("productDialogContext").textContent = hasZohoSource
      ? (directTarget ? "Selecione o produto Sankhya correspondente ao próprio item recebido." : "Vincule este componente da lista ao produto correspondente no Sankhya.")
      : "Esta inclusão não está associada a um produto recebido do Zoho.";
    sourceContext.hidden = !hasZohoSource;
    if (hasZohoSource) {
      byId("productSourceTitle").textContent = directTarget ? "Item recebido do CRM · vínculo direto" : "Componente recebido do CRM";
      byId("productSourceName").textContent = line.externalName || "Item sem nome no CRM";
      byId("productSourceComponent").textContent = directTarget ? "Nível do vínculo: item CRM" : "Componente informado: " + (line.componentText || "não informado no CRM");
      byId("productSourceMeta").textContent = (line.externalId ? "Código externo: " + line.externalId : "Código externo não informado")
        + " | Quantidade: " + quantityValue(directTarget ? line.sourceQuantity : line.quantity)
        + " | Valor unitário do item Zoho: " + unitPriceValue(line.sourceUnitPrice == null ? line.unitPrice : line.sourceUnitPrice);
    }
    byId("productDialog").showModal();
    byId("productSearchInput").focus();
    byId("productSearchInput").select();
    if (suggestedSearch.length >= 2) searchProducts(suggestedSearch);
  }

  function productSearchTokens(term) {
    var seen = {};
    return text(term).toUpperCase().split(/[^A-Z0-9À-ÖØ-Þ]+/).filter(function (token) {
      if (token.length < 2 || /^\d+$/.test(token) || PRODUCT_SEARCH_STOPWORDS[token] || seen[token]) return false;
      seen[token] = true;
      return true;
    }).slice(0, 6);
  }

  function productSearchScore(product, term) {
    var code = text(product.CODPROD).toUpperCase();
    var description = text(product.DESCRPROD).toUpperCase();
    var upperTerm = text(term).toUpperCase();
    var score = 0;
    if (code === upperTerm) score += 1000;
    if (description === upperTerm) score += 700;
    if (description.indexOf(upperTerm) >= 0) score += 400;
    productSearchTokens(term).forEach(function (token) {
      if (description.indexOf(token) >= 0) score += 50;
      if (description.indexOf(token) === 0) score += 15;
    });
    return score;
  }

  function productUsageLabel(product) {
    var code = text(product && product.USOPROD);
    var description = text(product && product.DESCRUSOPROD);
    return code && description ? code + " · " + description : (description || code || "Não informado");
  }

  function productManufacturer(product) {
    return text(product.FABRICANTE) || "Não informado";
  }

  function productActiveLabel(product) {
    var active = text(product && product.ATIVO).toUpperCase();
    return active === "S" ? "Ativo" : (active === "N" ? "Inativo" : (active || "Não informado"));
  }

  function productGroup(product) {
    var code = text(product.CODGRUPOPROD);
    var description = text(product.DESCRGRUPOPROD);
    return code && description ? code + " · " + description : (description || code || "Não informado");
  }

  function loadProductGroupDescriptions(products) {
    var codes = [];
    var seen = {};
    products.forEach(function (product) {
      var code = text(product.CODGRUPOPROD);
      if (code && !seen[code]) {
        seen[code] = true;
        codes.push(code);
      }
    });
    if (!codes.length) return Promise.resolve(products);
    return loadAllRecords({
      rootEntity: "GrupoProduto",
      fields: PRODUCT_GROUP_FIELDS,
      criteria: criteriaIn("this.CODGRUPOPROD", codes, "I"),
      orderByExpression: "CODGRUPOPROD"
    }).then(function (groups) {
      var descriptions = {};
      groups.forEach(function (group) {
        descriptions[text(group.CODGRUPOPROD)] = text(group.DESCRGRUPOPROD);
      });
      products.forEach(function (product) {
        product.DESCRGRUPOPROD = descriptions[text(product.CODGRUPOPROD)] || "";
      });
      return products;
    }).catch(function (error) {
      if (global.console && typeof global.console.warn === "function") {
        global.console.warn("Não foi possível carregar a descrição dos grupos de produto.", error && error.technicalMessage || "");
      }
      return products;
    });
  }

  function loadProductUsageOptions() {
    if (state.productUsageOptions) return Promise.resolve(state.productUsageOptions);
    if (state.productUsageOptionsRequest) return state.productUsageOptionsRequest;
    state.productUsageOptionsRequest = loadAllRecords({
      rootEntity: "Campo",
      fields: PRODUCT_USAGE_FIELD_FIELDS,
      criteria: {
        expression: { $: "this.NOMETAB = ? AND this.NOMECAMPO = ?" },
        parameter: [{ $: "TGFPRO", type: "S" }, { $: "USOPROD", type: "S" }]
      },
      orderByExpression: "NUCAMPO"
    }).then(function (fields) {
      var fieldNumber = text(fields[0] && fields[0].NUCAMPO);
      if (!fieldNumber) return [];
      return loadAllRecords({
        rootEntity: "OpcaoCampo",
        fields: PRODUCT_USAGE_FIELDS,
        criteria: criteriaEquals("this.NUCAMPO", fieldNumber, "I"),
        orderByExpression: "ORDEM"
      });
    }).then(function (options) {
      var descriptions = {};
      options.forEach(function (option) {
        var code = text(option.VALOR).toUpperCase();
        if (code) descriptions[code] = text(option.OPCAO);
      });
      state.productUsageOptions = descriptions;
      state.productUsageOptionsRequest = null;
      return descriptions;
    }).catch(function (error) {
      state.productUsageOptionsRequest = null;
      if (global.console && typeof global.console.warn === "function") {
        global.console.warn("Não foi possível carregar as opções de uso do produto.", error && error.technicalMessage || "");
      }
      return {};
    });
    return state.productUsageOptionsRequest;
  }

  function loadProductUsageDescriptions(products) {
    return loadProductUsageOptions().then(function (descriptions) {
      products.forEach(function (product) {
        product.DESCRUSOPROD = descriptions[text(product.USOPROD).toUpperCase()] || "";
      });
      return products;
    });
  }

  function enrichProductSearchRecords(products) {
    return Promise.all([
      loadProductGroupDescriptions(products),
      loadProductUsageDescriptions(products)
    ]).then(function () { return products; });
  }

  function loadProductSearchRecords(criteria) {
    return loadAllRecords({
      rootEntity: "Produto",
      fields: PRODUCT_FIELDS,
      criteria: criteria,
      orderByExpression: "DESCRPROD"
    }).then(enrichProductSearchRecords);
  }

  function searchProducts(term) {
    var criteria;
    var requestSequence;
    var tokens;
    term = text(term);
    if (term.length < 2) {
      state.productSearchSequence += 1;
      setFeedback(byId("productSearchFeedback"), term ? "Digite ao menos dois caracteres." : "");
      byId("productResultsSummary").textContent = "Aguardando pesquisa";
      renderProductResults([], "", false, "Digite um código ou parte da descrição para localizar o produto.");
      return Promise.resolve();
    }
    requestSequence = state.productSearchSequence + 1;
    state.productSearchSequence = requestSequence;
    setFeedback(byId("productSearchFeedback"), "");
    byId("productResultsSummary").textContent = "Pesquisando por “" + term + "”…";
    renderProductResults([], "", false, "Consultando produtos ativos…");
    byId("productResultsSummary").textContent = "Pesquisando por “" + term + "”…";
    if (/^\d+$/.test(term)) {
      criteria = {
        expression: { $: "this.ATIVO = ? AND (this.CODPROD = ? OR UPPER(this.DESCRPROD) LIKE ?)" },
        parameter: [{ $: "S", type: "S" }, { $: term, type: "I" }, { $: "%" + term.toUpperCase() + "%", type: "S" }]
      };
    } else {
      tokens = productSearchTokens(term);
      if (!tokens.length) {
        state.productSearchSequence += 1;
        setFeedback(byId("productSearchFeedback"), "Informe uma palavra mais específica para pesquisar.");
        byId("productResultsSummary").textContent = "Pesquisa muito ampla";
        renderProductResults([], "", false, "Informe um código ou uma palavra relevante da descrição.");
        byId("productResultsSummary").textContent = "Pesquisa muito ampla";
        return Promise.resolve();
      }
      criteria = {
        expression: { $: "this.ATIVO = ? AND " + tokens.map(function () { return "UPPER(this.DESCRPROD) LIKE ?"; }).join(" AND ") },
        parameter: [{ $: "S", type: "S" }].concat(tokens.map(function (token) { return { $: "%" + token + "%", type: "S" }; }))
      };
    }
    return loadProductSearchRecords(criteria)
      .then(function (products) {
        if (requestSequence !== state.productSearchSequence) return;
        products.sort(function (firstProduct, secondProduct) {
          return productSearchScore(secondProduct, term) - productSearchScore(firstProduct, term)
            || text(firstProduct.DESCRPROD).localeCompare(text(secondProduct.DESCRPROD));
        });
        renderProductResults(products.slice(0, 50), term, products.length > 50);
      })
      .catch(function (error) {
        if (requestSequence !== state.productSearchSequence) return;
        renderProductResults([], "", false, "A pesquisa não pôde ser concluída. Tente novamente.");
        byId("productResultsSummary").textContent = "Pesquisa não concluída";
        setFeedback(byId("productSearchFeedback"), functionalError(error, "Não foi possível consultar os produtos."));
      });
  }

  function productResultCell(key, className, value) {
    var result = document.createElement("td");
    result.className = className;
    result.setAttribute("data-grid-column-key", key);
    result.textContent = value;
    result.title = value;
    return result;
  }

  function productResultRow(product) {
    var row = document.createElement("tr");
    var action = document.createElement("td");
    var button = document.createElement("button");
    var code = text(product.CODPROD);
    var description = text(product.DESCRPROD) || "Sem descrição";
    row.className = "product-result";
    row.tabIndex = 0;
    row.setAttribute("data-select-product", code);
    row.setAttribute("data-product-description", description);
    row.setAttribute("aria-selected", state.selectedProductCode === code ? "true" : "false");
    if (state.selectedProductCode === code) row.classList.add("is-selected");
    row.appendChild(productResultCell("codigo", "product-result__code", code));
    row.appendChild(productResultCell("descricao", "product-result__description", description));
    row.appendChild(productResultCell("ativo", "product-result__active product-result__active--" + (text(product.ATIVO).toUpperCase() === "S" ? "yes" : "no"), productActiveLabel(product)));
    row.appendChild(productResultCell("fabricante", "product-result__manufacturer", productManufacturer(product)));
    row.appendChild(productResultCell("grupo", "product-result__group", productGroup(product)));
    row.appendChild(productResultCell("ncm", "product-result__ncm", text(product.NCM) || "Não informado"));
    row.appendChild(productResultCell("unidade", "product-result__unit", text(product.CODVOL) || "Não informado"));
    row.appendChild(productResultCell("usado-como", "product-result__type", productUsageLabel(product)));
    action.className = "product-result__action";
    action.setAttribute("data-grid-column-key", "acao");
    button.type = "button";
    button.className = "button button--secondary product-result__select";
    button.setAttribute("data-confirm-product", code);
    button.setAttribute("aria-label", "Selecionar produto " + code + ": " + description);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg><span>Selecionar</span>';
    action.appendChild(button);
    row.appendChild(action);
    return row;
  }

  function replaceProductRows(rows, emptyMessage) {
    var instance = gridInstance("productResultsGrid");
    var container = byId("productResults");
    var empty;
    if (instance && typeof instance.replaceRows === "function") instance.replaceRows(rows);
    else {
      container.innerHTML = "";
      rows.forEach(function (row) { container.appendChild(row); });
      if (!rows.length) container.innerHTML = '<tr><td colspan="9"><div class="empty-state product-empty"></div></td></tr>';
    }
    empty = container.querySelector(".empty-state");
    if (empty) empty.textContent = emptyMessage || "Nenhum produto ativo encontrado. Tente outro código ou uma parte diferente da descrição.";
  }

  function markProductResult(row) {
    if (!row) return;
    state.selectedProductCode = row.getAttribute("data-select-product") || "";
    Array.prototype.forEach.call(byId("productResults").querySelectorAll("tr[data-select-product]"), function (candidate) {
      var selected = candidate === row;
      candidate.classList.toggle("is-selected", selected);
      candidate.setAttribute("aria-selected", selected ? "true" : "false");
    });
  }

  function renderProductResults(products, term, hasMore, emptyMessage) {
    replaceProductRows(products.map(productResultRow), emptyMessage);
    byId("productResultsSummary").textContent = products.length
      ? products.length + (products.length === 1 ? " produto encontrado" : " produtos encontrados") + (hasMore ? " — refine a pesquisa" : "")
      : (term ? "Nenhum resultado para “" + term + "”" : "Aguardando pesquisa");
  }

  function nextItemSequence() {
    return state.lines.reduce(function (largest, line) {
      return Math.max(largest, number(line.sourceSequence, 0));
    }, 0) + 1;
  }

  function openManualEntry(type, key) {
    var isKit = type === "kit";
    state.manualEntryTarget = { type: type, key: key || "" };
    byId("manualEntryTitle").textContent = isKit ? "Adicionar KIT" : "Adicionar componente";
    byId("manualEntryContext").textContent = isKit
      ? "Informe como o novo KIT será identificado nesta avaliação."
      : "Informe a descrição do componente que será incluído neste KIT.";
    byId("manualEntryLabel").textContent = isKit ? "Nome do KIT" : "Descrição do componente";
    byId("manualEntryInput").value = "";
    byId("manualEntryInput").placeholder = isKit ? "Ex.: KIT Estação total" : "Ex.: 02 - Baterias";
    setFeedback(byId("manualEntryFeedback"), "");
    byId("manualEntryDialog").showModal();
    byId("manualEntryInput").focus();
  }

  function createManualKit(name) {
    var sequence = nextItemSequence();
    var item = {
      externalId: "", name: name, sequence: sequence, zohoSequence: sequence,
      quantity: 1, unitPrice: 0, componentsText: "", directProductCode: "",
      directProductDescription: "", manualKit: true, newItem: true
    };
    var line = directProductLine(item, "", "KIT adicionado manualmente");
    line.groupKey = "item|" + sequence;
    state.lines.push(line);
  }

  function addManualComponent(key, name) {
    var group = componentGroups().filter(function (item) { return item.key === key; })[0];
    var firstLine;
    var line;
    if (!group) throw new Error("O KIT selecionado não está mais disponível.");
    firstLine = group.entries[0].line;
    if (group.entries.length === 1 && firstLine.isComponent === false) {
      line = firstLine;
      line.isComponent = true;
      line.componentText = name;
      line.quantity = componentQuantity(name, 1);
      line.unitPrice = 0;
      line.directProductCode = "";
      line.directProductDescription = "";
    } else {
      line = {
        groupKey: firstLine.groupKey || key,
        externalId: firstLine.externalId,
        externalName: firstLine.externalName,
        sourceSequence: firstLine.sourceSequence,
        zohoItemSequence: firstLine.zohoItemSequence,
        componentText: name,
        kitId: firstLine.kitId || "",
        kitComponentCode: "",
        kitComponentDescription: "",
        directProductCode: "",
        directProductDescription: "",
        directProductManual: false,
        manualKit: !!firstLine.manualKit,
        newItem: !!firstLine.newItem,
        productCode: "",
        productDescription: "",
        sourceQuantity: firstLine.sourceQuantity,
        quantity: componentQuantity(name, 1),
        unitPrice: 0,
        sourceUnitPrice: firstLine.sourceUnitPrice,
        manual: false,
        addedManually: true,
        unmatched: true,
        matchStatus: "unmatched",
        matchReason: "Componente adicionado manualmente"
      };
      state.lines.push(line);
    }
    line.addedManually = true;
    line.manual = false;
    line.productCode = "";
    line.productDescription = "";
    line.unmatched = true;
    line.matchStatus = "unmatched";
    line.matchReason = "Componente adicionado manualmente";
  }

  function chooseProduct(code, description) {
    var target = state.productTarget;
    var group;
    if (!target) return;
    if (target.type === "kit") {
      group = componentGroups().filter(function (item) { return item.key === target.key; })[0];
      if (group) group.entries.forEach(function (entry) {
        entry.line.directProductCode = code;
        entry.line.directProductDescription = description;
        entry.line.directProductManual = true;
      });
    } else if (state.lines[target.index]) {
      state.lines[target.index].productCode = code;
      state.lines[target.index].productDescription = description;
      state.lines[target.index].unmatched = false;
      state.lines[target.index].manual = true;
      state.lines[target.index].matchStatus = "manual";
      state.lines[target.index].matchReason = "Produto selecionado pelo usuário";
    }
    state.dirty = true;
    byId("productDialog").close();
    renderLines();
  }

  function saveRecord(entity, fields, key) {
    if (global.GEOMAT_PREVIEW_ADAPTER && typeof global.GEOMAT_PREVIEW_ADAPTER.save === "function") {
      return Promise.resolve(global.GEOMAT_PREVIEW_ADAPTER.save(entity, fields, key));
    }
    if (!global.SankhyaSaveRecord || typeof global.SankhyaSaveRecord.save !== "function") {
      return Promise.reject(new Error("Gravação indisponível."));
    }
    return global.SankhyaSaveRecord.save(entity, fields, key);
  }

  function serviceNumber(value, decimals) {
    var formatted = number(value, 0).toFixed(decimals);
    return formatted.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1");
  }

  function collectHeaderFields() {
    var fields = {};
    var missing = [];
    Object.keys(HEADER_LOOKUPS).forEach(function (key) {
      var config = HEADER_LOOKUPS[key];
      var input = headerLookupInput(key);
      var code = text(input && input.getAttribute("data-selected-code"));
      var label = document.querySelector('[data-header-lookup="' + key + '"] > label');
      if (!code) missing.push(label ? label.textContent : key);
      else fields[config.persistField] = code;
    });
    return { fields: fields, missing: missing };
  }

  function buildSavePlan() {
    var opportunity = state.currentOpportunity;
    var groups = componentGroups();
    var header = collectHeaderFields();
    var plan = { headerFields: header.fields, pendingHeaderFields: header.missing.length, pendingProducts: 0, items: [], deactivate: [] };
    if (!opportunity || !/^\d+$/.test(text(opportunity.id))) throw new Error("A oportunidade não possui uma chave válida para gravação.");
    groups.forEach(function (group) {
      var firstLine = group.entries[0].line;
      var allComponents = group.entries.filter(function (entry) { return entry.line.isComponent !== false; });
      var components = [];
      if (!/^\d+$/.test(text(firstLine.sourceSequence))) throw new Error("Existe um item sem sequência válida na oportunidade.");
      if (allComponents.length) {
        allComponents.forEach(function (entry, index) {
          if (!entry.line.productCode) { plan.pendingProducts += 1; return; }
          if (!(number(entry.line.quantity, 0) > 0)) throw new Error("Informe uma quantidade válida em “" + entry.line.componentText + "”.");
          if (number(entry.line.unitPrice, -1) < 0) throw new Error("Informe um valor unitário válido em “" + entry.line.componentText + "”.");
          components.push({ entry: entry, sequence: String(index + 1) });
        });
      } else if (!firstLine.directProductCode) plan.pendingProducts += 1;
      plan.items.push({
        line: firstLine,
        components: components,
        componentTexts: allComponents.map(function (entry) { return entry.line.componentText || "Componente"; }),
        hasComponents: allComponents.length > 0,
        isNewItem: !!firstLine.newItem
      });
    });
    state.savedComponents.forEach(function (saved) {
      if (text(saved.ATIVO || "S") !== "N") plan.deactivate.push(saved);
    });
    if (!Object.keys(plan.headerFields).length && !plan.items.length && !plan.deactivate.length) {
      throw new Error("Não há dados preenchidos para salvar.");
    }
    return plan;
  }

  function runSequential(operations) {
    return operations.reduce(function (promise, operation) {
      return promise.then(operation);
    }, Promise.resolve());
  }

  function persistAssessment(plan) {
    var opportunityId = text(state.currentOpportunity.id);
    var operations = [];
    if (Object.keys(plan.headerFields).length) {
      operations.push(function () { return saveRecord("AD_ZOHOOPO", plan.headerFields, { NUNICO: opportunityId }); });
    }
    plan.deactivate.forEach(function (saved) {
      operations.push(function () {
        return saveRecord("AD_ZOHOITECOMP", { ATIVO: "N" }, {
          NUNICO: text(saved.NUNICO),
          SEQUENCIA: text(saved.SEQUENCIA),
          SEQCOMP: text(saved.SEQCOMP)
        });
      });
    });
    plan.items.forEach(function (item) {
      var sourceSequence = text(item.line.sourceSequence);
      operations.push(function () {
        if (item.isNewItem) {
          return saveRecord("AD_ZOHOITE", {
            NUNICO: opportunityId,
            SEQUENCIA: sourceSequence,
            IDQUOTE: text(state.currentOpportunity.quoteId),
            CODPRODZOHO: "",
            DESCRPRODZOHO: item.line.externalName || "KIT incluído manualmente",
            VLRUNITZOHO: serviceNumber(item.line.sourceUnitPrice, 2),
            QTDNEGZOHO: serviceNumber(item.line.sourceQuantity || 1, 4),
            SEQPRODZOHO: sourceSequence,
            COMPONENTES: item.hasComponents ? item.componentTexts.join("\n") : "",
            CODPROD: item.hasComponents ? "" : item.line.directProductCode
          });
        }
        return saveRecord("AD_ZOHOITE", {
          COMPONENTES: item.hasComponents ? item.componentTexts.join("\n") : "",
          CODPROD: item.hasComponents ? "" : item.line.directProductCode
        }, {
          NUNICO: opportunityId,
          SEQUENCIA: sourceSequence
        });
      });
      item.components.forEach(function (component) {
        var entry = component.entry;
        var sequence = component.sequence;
        var existing = state.savedComponents.filter(function (saved) {
          return text(saved.NUNICO) === opportunityId && text(saved.SEQUENCIA) === sourceSequence && text(saved.SEQCOMP) === sequence;
        })[0];
        var fields = {
          DESCRCOMP: entry.line.componentText || "Componente",
          CODPROD: entry.line.productCode,
          QTDNEG: serviceNumber(entry.line.quantity, 4),
          VLRUNIT: serviceNumber(entry.line.unitPrice, 2),
          ATIVO: "S"
        };
        operations.push(function () {
          if (existing) return saveRecord("AD_ZOHOITECOMP", fields, { NUNICO: opportunityId, SEQUENCIA: sourceSequence, SEQCOMP: sequence });
          fields.NUNICO = opportunityId;
          fields.SEQUENCIA = sourceSequence;
          fields.SEQCOMP = sequence;
          return saveRecord("AD_ZOHOITECOMP", fields);
        });
      });
    });
    return runSequential(operations);
  }

  var ORDER_ACTION_ID = "68";
  var ORDER_HEADER_FIELDS = [
    ["CODPARCPED", "Parceiro"],
    ["CODEMP", "Empresa"],
    ["CODTIPOPER", "Tipo de operação"],
    ["CODTIPVENDA", "Tipo de negociação"],
    ["CODVEND", "Vendedor"],
    ["CODCENCUS", "Centro de resultado"],
    ["CODNAT", "Natureza"]
  ];

  function positiveAmount(value) {
    return number(value, 0) > 0;
  }

  function joinLabels(labels) {
    if (labels.length <= 1) return labels[0] || "";
    return labels.slice(0, -1).join(", ") + " e " + labels[labels.length - 1];
  }

  function plainMessage(value) {
    return text(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function groupOrderReason(group) {
    var first = group.entries[0].line;
    var components = group.entries.filter(function (entry) { return entry.line.isComponent !== false; });
    var sequence = text(first.sourceSequence);
    var label = sequence ? "item " + sequence : "item";
    var index;
    if (!components.length) {
      if (!positiveAmount(first.directProductCode)) return "O " + label + " não tem produto nem componente ativo.";
      return "";
    }
    for (index = 0; index < components.length; index += 1) {
      var line = components[index].line;
      var componentName = text(line.componentText) || (text(line.savedComponentSequence) ? "componente " + text(line.savedComponentSequence) + " do " + label : "componente do " + label);
      if (!positiveAmount(line.productCode)) return "O " + (text(line.savedComponentSequence) ? "componente " + text(line.savedComponentSequence) + " do " + label : "componente do " + label) + " não tem produto.";
      if (!(number(line.quantity, 0) > 0)) return "Informe uma quantidade válida em “" + componentName + "”.";
      if (number(line.unitPrice, -1) < 0) return "Informe um valor unitário válido em “" + componentName + "”.";
    }
    return "";
  }

  function orderBlockReason() {
    var opportunity = state.currentOpportunity;
    var missing = [];
    var groups;
    var index;
    var reason;
    if (!opportunity) return "Abra uma oportunidade para criar o pedido.";
    if (text(opportunity.status) === "Importado" || positiveAmount(opportunity.orderId)) {
      return positiveAmount(opportunity.orderId)
        ? "Esta oportunidade já tem o pedido " + text(opportunity.orderId) + "."
        : "Esta oportunidade já foi importada.";
    }
    if (state.dirty) return "Salve a avaliação antes de criar o pedido.";
    ORDER_HEADER_FIELDS.forEach(function (field) {
      if (!positiveAmount(opportunity.headerValues && opportunity.headerValues[field[0]])) missing.push(field[1]);
    });
    if (missing.length) return "Preencha antes de criar o pedido: " + joinLabels(missing) + ".";
    groups = componentGroups();
    if (!groups.length) return "A oportunidade não tem itens.";
    for (index = 0; index < groups.length; index += 1) {
      reason = groupOrderReason(groups[index]);
      if (reason) return reason;
    }
    return "";
  }

  function refreshCreateOrderButton() {
    var button = byId("createOrderButton");
    var reason = orderBlockReason();
    if (!button) return;
    button.disabled = state.creatingOrder || !!reason;
    button.title = state.creatingOrder ? "Criando o pedido." : (reason || "Criar o pedido desta oportunidade");
  }

  function orderLines() {
    var lines = [];
    componentGroups().forEach(function (group) {
      var first = group.entries[0].line;
      var components = group.entries.filter(function (entry) { return entry.line.isComponent !== false; });
      if (!components.length) {
        lines.push([first.directProductCode, first.sourceQuantity, first.sourceUnitPrice]);
        return;
      }
      components.forEach(function (entry) {
        lines.push([entry.line.productCode, entry.line.quantity, entry.line.unitPrice]);
      });
    });
    return lines;
  }

  function orderCallData(opportunity) {
    var header = opportunity.headerValues || {};
    var data = {
      NUNICO: text(opportunity.id),
      CODPARC: text(header.CODPARCPED),
      CODEMP: text(header.CODEMP),
      CODTIPOPER: text(header.CODTIPOPER),
      CODTIPVENDA: text(header.CODTIPVENDA),
      CODVEND: text(header.CODVEND),
      CODCENCUS: text(header.CODCENCUS),
      CODNAT: text(header.CODNAT),
      ITENS: orderLines().map(function (line) {
        return [text(line[0]), serviceNumber(line[1], 4), serviceNumber(line[2], 2)].join(",");
      }).join(";")
    };
    if (positiveAmount(header.CODPROJ)) data.CODPROJ = text(header.CODPROJ);
    return data;
  }

  function executeOrderAction(data) {
    return serviceRequest("ActionButtonsSP.executeJava", {
      serviceName: "ActionButtonsSP.executeJava",
      requestBody: {
        javaCall: {
          actionID: ORDER_ACTION_ID,
          params: {
            param: Object.keys(data).map(function (name) {
              return { type: "S", paramName: name, $: data[name] == null ? "" : String(data[name]) };
            })
          }
        }
      }
    }).catch(function (error) {
      throw { functionalMessage: plainMessage(error && (error.technicalMessage || error.functionalMessage)) || "Não foi possível criar o pedido." };
    });
  }

  function reloadCreatedOrder(opportunity) {
    return loadAllRecords({
      rootEntity: "AD_ZOHOOPO",
      fields: ["NUNICO", "NUNOTA", "STATUS"],
      criteria: criteriaEquals("this.NUNICO", opportunity.id, "I")
    }).then(function (rows) {
      var row = rows.filter(function (item) { return text(item.NUNICO) === text(opportunity.id); })[0] || rows[0] || {};
      return { orderId: text(row.NUNOTA), status: text(row.STATUS) || opportunity.status };
    });
  }

  function createOrder() {
    var opportunity = state.currentOpportunity;
    var reason = orderBlockReason();
    if (state.creatingOrder || state.saving) return;
    if (reason) {
      setFeedback(byId("assessmentSaveFeedback"), reason);
      refreshCreateOrderButton();
      return;
    }
    state.creatingOrder = true;
    refreshCreateOrderButton();
    setFeedback(byId("assessmentSaveFeedback"), "Criando o pedido…");
    setLoading("Criando pedido", "Acionando a rotina da oportunidade.");
    executeOrderAction(orderCallData(opportunity)).then(function (response) {
      return reloadCreatedOrder(opportunity).then(function (created) {
        return { response: response, created: created };
      });
    }).then(function (result) {
      var message = plainMessage(result.response && (result.response.statusMessage || result.response.responseBody && result.response.responseBody.statusMessage));
      if (positiveAmount(result.created.orderId)) {
        opportunity.orderId = result.created.orderId;
        opportunity.status = result.created.status || "Importado";
        renderOpportunityGrid();
        setFeedback(byId("assessmentSaveFeedback"), "Pedido criado. Número único " + result.created.orderId + ".");
        return;
      }
      setFeedback(byId("assessmentSaveFeedback"), message || "A rotina terminou sem gravar o número do pedido.");
    }).catch(function (error) {
      setFeedback(byId("assessmentSaveFeedback"), functionalError(error, "Não foi possível criar o pedido."));
      if (global.console && global.console.error) global.console.error("Falha ao criar o pedido.", error);
    }).then(function () {
      state.creatingOrder = false;
      clearLoading();
      refreshCreateOrderButton();
    });
  }

  function saveSuccessMessage(plan) {
    var pending = [];
    if (plan.pendingHeaderFields) pending.push(plan.pendingHeaderFields + (plan.pendingHeaderFields === 1 ? " campo do cabeçalho" : " campos do cabeçalho"));
    if (plan.pendingProducts) pending.push(plan.pendingProducts + (plan.pendingProducts === 1 ? " vínculo de produto" : " vínculos de produto"));
    return pending.length ? "Avaliação parcial salva. Ainda faltam " + pending.join(" e ") + "." : "Avaliação salva com sucesso.";
  }

  function setSaveBusy(busy) {
    var button = byId("saveAssessmentButton");
    state.saving = busy;
    button.disabled = busy;
    button.setAttribute("aria-busy", busy ? "true" : "false");
    button.querySelector("span").textContent = busy ? "Salvando…" : "Salvar avaliação";
  }

  function saveAssessment() {
    var plan;
    if (state.saving) return;
    try { plan = buildSavePlan(); }
    catch (error) {
      setFeedback(byId("assessmentSaveFeedback"), error.message || "Revise os dados antes de salvar.");
      return;
    }
    setSaveBusy(true);
    setFeedback(byId("assessmentSaveFeedback"), "Salvando avaliação…");
    setLoading("Salvando avaliação", "Gravando o cabeçalho e os produtos vinculados.");
    persistAssessment(plan).then(function () {
      Object.keys(plan.headerFields).forEach(function (field) { state.currentOpportunity.headerValues[field] = plan.headerFields[field]; });
      return reconcileOpportunity(state.currentOpportunity);
    }).then(function (lines) {
      state.lines = lines;
      state.dirty = false;
      renderLines();
      setFeedback(byId("assessmentSaveFeedback"), saveSuccessMessage(plan));
      refreshCreateOrderButton();
    }).catch(function (error) {
      setFeedback(byId("assessmentSaveFeedback"), "Não foi possível salvar toda a avaliação. Revise os dados e tente novamente.");
      if (global.console && global.console.error) global.console.error("Falha ao salvar avaliação.", error);
    }).then(function () {
      setSaveBusy(false);
      clearLoading();
    });
  }

  function requestCloseOpportunity() {
    if (state.saving) return;
    if (state.dirty && !global.confirm("Descartar os ajustes feitos nesta avaliação?")) return;
    byId("opportunityDialog").close();
    state.assessmentSequence += 1;
    state.currentOpportunity = null;
    state.lines = [];
    state.savedComponents = [];
    state.dirty = false;
    closeHeaderLookups();
  }

  function clearFilters() {
    byId("searchFilter").value = "";
    byId("startDateFilter").value = "";
    byId("endDateFilter").value = "";
    selectStatus("", "Todas");
    applyFilters();
  }

  function selectStatus(value, label) {
    state.status = value;
    byId("statusFilterValue").textContent = label;
    Array.prototype.forEach.call(byId("statusFilterMenu").querySelectorAll("[role=option]"), function (option) {
      option.setAttribute("aria-selected", option.getAttribute("data-value") === value ? "true" : "false");
    });
    closeStatusMenu();
  }
  function closeStatusMenu() {
    byId("statusFilterMenu").hidden = true;
    byId("statusFilterButton").setAttribute("aria-expanded", "false");
  }

  function bindHeaderLookups() {
    Object.keys(HEADER_LOOKUPS).forEach(function (key) {
      var input = headerLookupInput(key);
      var results = headerLookupResults(key);
      var openButton = document.querySelector('[data-header-lookup-open="' + key + '"]');
      var delayedSearch = debounce(function () { searchHeaderLookup(key, input.value); }, 320);
      input.addEventListener("focus", function () {
        closeHeaderLookups(key);
        if (!input.getAttribute("data-selected-code")) searchHeaderLookup(key, input.value);
      });
      input.addEventListener("input", function () {
        input.removeAttribute("data-selected-code");
        input.removeAttribute("data-selected-description");
        input.removeAttribute("title");
        state.dirty = true;
        delayedSearch();
      });
      input.addEventListener("keydown", function (event) {
        var firstResult;
        if (event.key === "Escape") { closeHeaderLookup(key); return; }
        if (event.key === "Enter") {
          event.preventDefault();
          searchHeaderLookup(key, input.value);
          return;
        }
        if (event.key === "ArrowDown") {
          firstResult = results.querySelector("[data-header-lookup-select]");
          if (firstResult) { event.preventDefault(); firstResult.focus(); }
        }
      });
      openButton.addEventListener("click", function () {
        input.focus();
        input.select();
        if (input.getAttribute("data-selected-code") || input.getAttribute("data-selected-description")) {
          showHeaderLookupMessage(key, "Digite um código ou parte da descrição para substituir a seleção.");
        } else searchHeaderLookup(key, input.value);
      });
      results.addEventListener("click", function (event) {
        var result = event.target.closest("[data-header-lookup-select]");
        if (!result) return;
        setHeaderLookupValue(key, result.getAttribute("data-lookup-code"), result.getAttribute("data-lookup-description"), true);
        input.focus();
      });
      results.addEventListener("keydown", function (event) {
        if (event.key === "Escape") { closeHeaderLookup(key); input.focus(); }
      });
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest("[data-header-lookup]")) closeHeaderLookups();
    });
  }

  function bindEvents() {
    bindHeaderLookups();
    byId("openPartnerRegistrationButton").addEventListener("click", openPartnerRegistration);
    byId("openKitRegistrationButton").addEventListener("click", openKitRegistration);
    byId("refreshButton").addEventListener("click", loadOpportunities);
    byId("applyFiltersButton").addEventListener("click", applyFilters);
    byId("clearFiltersButton").addEventListener("click", clearFilters);
    byId("searchFilter").addEventListener("input", debounce(applyFilters, 180));
    byId("statusFilterButton").addEventListener("click", function () {
      var menu = byId("statusFilterMenu");
      menu.hidden = !menu.hidden;
      byId("statusFilterButton").setAttribute("aria-expanded", menu.hidden ? "false" : "true");
    });
    byId("statusFilterMenu").addEventListener("click", function (event) {
      var option = event.target.closest("[role=option]");
      if (option) selectStatus(option.getAttribute("data-value"), option.querySelector("span").textContent);
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest("[data-choice-field]")) closeStatusMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !byId("statusFilterMenu").hidden) closeStatusMenu();
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-calendar-for]"), function (button) {
      button.addEventListener("click", function () {
        var input = byId(button.getAttribute("data-calendar-for"));
        if (input && typeof input.showPicker === "function") input.showPicker();
        else if (input) input.focus();
      });
    });
    byId("opportunityGrid").addEventListener("click", function (event) {
      var button = event.target.closest("[data-open-opportunity]");
      var opportunity = button && findOpportunity(button.getAttribute("data-open-opportunity"));
      if (opportunity) openOpportunity(opportunity);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-assessment-tab]"), function (button) {
      button.addEventListener("click", function () { selectAssessmentTab(button.getAttribute("data-assessment-tab"), false); });
      button.addEventListener("keydown", function (event) {
        var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-assessment-tab]"));
        var current = tabs.indexOf(button);
        var next;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        next = event.key === "ArrowRight" ? (current + 1) % tabs.length : (current - 1 + tabs.length) % tabs.length;
        selectAssessmentTab(tabs[next].getAttribute("data-assessment-tab"), true);
      });
    });
    byId("searchOpportunityButton").addEventListener("click", function () {
      byId("dealSearchInput").value = "";
      setFeedback(byId("dealSearchFeedback"), "");
      byId("dealSearchDialog").showModal();
      byId("dealSearchInput").focus();
    });
    byId("dealSearchForm").addEventListener("submit", function (event) {
      var deal = text(byId("dealSearchInput").value);
      var opportunity;
      event.preventDefault();
      if (!deal) { setFeedback(byId("dealSearchFeedback"), "Informe o ID do Deal."); return; }
      opportunity = state.opportunities.filter(function (item) { return item.dealId === deal || item.id === deal; })[0];
      if (!opportunity) { setFeedback(byId("dealSearchFeedback"), "A oportunidade ainda não foi recebida no ERP."); return; }
      byId("dealSearchDialog").close();
      openOpportunity(opportunity);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-close-dialog]"), function (button) {
      button.addEventListener("click", function () { byId(button.getAttribute("data-close-dialog")).close(); });
    });
    byId("closeOpportunityButton").addEventListener("click", requestCloseOpportunity);
    byId("cancelOpportunityButton").addEventListener("click", requestCloseOpportunity);
    byId("saveAssessmentButton").addEventListener("click", saveAssessment);
    byId("createOrderButton").addEventListener("click", createOrder);
    byId("addKitButton").addEventListener("click", function () { openManualEntry("kit"); });
    byId("manualEntryForm").addEventListener("submit", function (event) {
      var value = text(byId("manualEntryInput").value);
      event.preventDefault();
      if (!value) { setFeedback(byId("manualEntryFeedback"), "Informe uma descrição."); return; }
      try {
        if (state.manualEntryTarget && state.manualEntryTarget.type === "component") addManualComponent(state.manualEntryTarget.key, value);
        else createManualKit(value);
        state.dirty = true;
        byId("manualEntryDialog").close();
        renderLines();
      } catch (error) {
        setFeedback(byId("manualEntryFeedback"), error.message || "Não foi possível incluir o item.");
      }
    });
    byId("opportunityDialog").addEventListener("cancel", function (event) { event.preventDefault(); requestCloseOpportunity(); });
    byId("opportunityForm").addEventListener("input", function (event) {
      var quantityIndex = event.target.getAttribute("data-line-quantity");
      var priceIndex = event.target.getAttribute("data-line-price");
      state.dirty = true;
      if (quantityIndex != null && state.lines[Number(quantityIndex)]) state.lines[Number(quantityIndex)].quantity = number(event.target.value, 0);
      if (priceIndex != null && state.lines[Number(priceIndex)]) state.lines[Number(priceIndex)].unitPrice = number(event.target.value, 0);
      if (quantityIndex != null || priceIndex != null) {
        updateItemsValueComparison();
        updateKitGroupSubtotals();
      }
    });
    byId("opportunityForm").addEventListener("focusin", function (event) {
      var quantityIndex = event.target.getAttribute("data-line-quantity");
      var priceIndex = event.target.getAttribute("data-line-price");
      if (quantityIndex != null && state.lines[Number(quantityIndex)]) {
        event.target.value = String(number(state.lines[Number(quantityIndex)].quantity, 0)).replace(".", ",");
      }
      if (priceIndex != null && state.lines[Number(priceIndex)]) {
        event.target.value = number(state.lines[Number(priceIndex)].unitPrice, 0).toFixed(2).replace(".", ",");
      }
    });
    byId("opportunityForm").addEventListener("focusout", function (event) {
      var quantityIndex = event.target.getAttribute("data-line-quantity");
      var priceIndex = event.target.getAttribute("data-line-price");
      if (quantityIndex != null) event.target.value = quantityValue(event.target.value);
      if (priceIndex != null) event.target.value = unitPriceValue(event.target.value);
    });
    byId("itemList").addEventListener("click", function (event) {
      var link = event.target.closest("[data-link-product]");
      var directLink = event.target.closest("[data-link-kit-product]");
      var directRemove = event.target.closest("[data-remove-kit-product]");
      var remove = event.target.closest("[data-remove-line]");
      var addComponent = event.target.closest("[data-add-component]");
      var group;
      if (addComponent) openManualEntry("component", addComponent.getAttribute("data-add-component"));
      if (link) openProductDialog({ type: "component", index: Number(link.getAttribute("data-link-product")) });
      if (directLink) openProductDialog({ type: "kit", key: directLink.getAttribute("data-link-kit-product") });
      if (directRemove) {
        group = componentGroups().filter(function (item) { return item.key === directRemove.getAttribute("data-remove-kit-product"); })[0];
        if (group) group.entries.forEach(function (entry) {
          entry.line.directProductCode = "";
          entry.line.directProductDescription = "";
          entry.line.directProductManual = true;
        });
        state.dirty = true;
        renderLines();
      }
      if (remove) {
        var removeIndex = Number(remove.getAttribute("data-remove-line"));
        var removeLine = state.lines[removeIndex];
        var removeGroup = componentGroups().filter(function (item) {
          return item.entries.some(function (entry) { return entry.index === removeIndex; });
        })[0];
        if (removeLine && removeGroup && removeGroup.entries.length === 1) {
          removeLine.isComponent = false;
          removeLine.componentText = "";
          removeLine.productCode = "";
          removeLine.productDescription = "";
          removeLine.manual = false;
          removeLine.addedManually = false;
          removeLine.matchReason = "Item CRM sem componentes";
        } else state.lines.splice(removeIndex, 1);
        state.dirty = true;
        renderLines();
      }
    });
    byId("productSearchForm").addEventListener("submit", function (event) { event.preventDefault(); searchProducts(byId("productSearchInput").value); });
    byId("productSearchInput").addEventListener("input", debounce(function (event) { searchProducts(event.target.value); }, 350));
    byId("productResults").addEventListener("click", function (event) {
      var confirm = event.target.closest("[data-confirm-product]");
      var result = event.target.closest("tr[data-select-product]");
      if (!result) return;
      markProductResult(result);
      if (confirm) chooseProduct(result.getAttribute("data-select-product"), result.getAttribute("data-product-description"));
    });
    byId("productResults").addEventListener("dblclick", function (event) {
      var result = event.target.closest("tr[data-select-product]");
      if (result) chooseProduct(result.getAttribute("data-select-product"), result.getAttribute("data-product-description"));
    });
    byId("productResults").addEventListener("keydown", function (event) {
      var result = event.target.closest("tr[data-select-product]");
      if (!result || event.target.closest("button") || (event.key !== " " && event.key !== "Spacebar")) return;
      event.preventDefault();
      markProductResult(result);
    });
  }

  function init() {
    bindEvents();
    loadOpportunities();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);

