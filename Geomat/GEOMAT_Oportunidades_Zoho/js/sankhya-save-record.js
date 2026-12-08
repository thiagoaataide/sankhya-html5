(function (global) {
  "use strict";

  var SERVICE_NAME = "CRUDServiceProvider.saveRecord";
  var SERVICE_PATH = "/mge/service.sbr?serviceName=" + SERVICE_NAME + "&outputType=json";

  function clean(value) {
    return String(value === null || value === undefined ? "" : value).replace(/^\s+|\s+$/g, "");
  }

  function assertIdentifier(value, label, preserveCase) {
    var identifier = clean(value);
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(identifier)) {
      throw new Error((label || "Identificador") + " invalido.");
    }
    return preserveCase ? identifier : identifier.toUpperCase();
  }

  function ownKeys(value) {
    return value && typeof value === "object" ? Object.keys(value) : [];
  }

  function fieldsPayload(fields) {
    var names = ownKeys(fields);
    var normalizedNames = [];
    var localFields = {};
    if (!names.length) throw new Error("Informe ao menos um campo para gravacao.");

    for (var i = 0; i < names.length; i += 1) {
      var name = assertIdentifier(names[i], "Campo");
      var value = fields[names[i]];
      if (value === null || value === undefined) {
        throw new Error("O campo " + name + " nao aceita valor JavaScript nulo no helper. Use o valor confirmado pelo contrato da entidade.");
      }
      normalizedNames.push(name);
      localFields[name] = { $: String(value) };
    }

    return { names: normalizedNames, localFields: localFields };
  }

  function keyPayload(key) {
    if (key === null || key === undefined) return null;
    if (typeof key !== "object" || Array.isArray(key)) {
      throw new Error("A chave deve ser um objeto com os campos primarios confirmados.");
    }
    var names = ownKeys(key);
    var normalized = {};
    if (!names.length) {
      throw new Error("A chave de atualizacao nao pode estar vazia. Para incluir, omita o terceiro argumento.");
    }
    for (var i = 0; i < names.length; i += 1) {
      var name = assertIdentifier(names[i], "Chave");
      var value = key[names[i]];
      if (value === null || value === undefined || clean(value) === "") {
        throw new Error("A chave " + name + " deve possuir valor.");
      }
      normalized[name] = { $: String(value) };
    }
    return normalized;
  }

  function requestPayload(entity, fields, key) {
    var rootEntity = assertIdentifier(entity, "Entidade", true);
    var fieldData = fieldsPayload(fields);
    var dataRow = {
      localFields: fieldData.localFields,
      entity: { fieldset: { list: fieldData.names.join(",") } }
    };
    var normalizedKey = keyPayload(key);
    if (normalizedKey) dataRow.key = normalizedKey;

    return {
      serviceName: SERVICE_NAME,
      requestBody: {
        dataSet: {
          rootEntity: rootEntity,
          includePresentationFields: "N",
          dataRow: dataRow,
          entity: { fieldset: { list: fieldData.names.join(",") } }
        }
      }
    };
  }

  function responseMessage(response, status) {
    return clean(response && response.statusMessage) ||
      clean(response && response.message) ||
      "O Sankhya rejeitou a gravacao. HTTP " + status + ".";
  }

  function post(payload, options) {
    var settings = options || {};
    var url = settings.url || (global.location ? global.location.origin : "") + SERVICE_PATH;
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open("POST", url, true);
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        var response;
        try {
          response = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        } catch (ignored) {
          reject(new Error("O retorno do Sankhya nao pode ser interpretado."));
          return;
        }
        if (xhr.status < 200 || xhr.status >= 300 || String(response.status) === "0") {
          reject(new Error(responseMessage(response, xhr.status)));
          return;
        }
        resolve(response);
      };
      xhr.onerror = function () {
        reject(new Error("Falha de comunicacao com o Sankhya."));
      };
      xhr.send(JSON.stringify(payload));
    });
  }

  function save(entity, fields, key, options) {
    var payload;
    try {
      payload = requestPayload(entity, fields, key);
    } catch (error) {
      return Promise.reject(error);
    }
    return post(payload, options);
  }

  function isValidUserId(value) {
    var userId = clean(value);
    return /^\d+$/.test(userId);
  }

  function dateTime(value) {
    var date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) throw new Error("Data invalida.");
    function pad(number) { return number < 10 ? "0" + number : String(number); }
    return [pad(date.getDate()), pad(date.getMonth() + 1), date.getFullYear()].join("/") + " " +
      [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join(":");
  }

  global.SankhyaSaveRecord = {
    save: save,
    requestPayload: requestPayload,
    isValidUserId: isValidUserId,
    dateTime: dateTime
  };
})(window);
