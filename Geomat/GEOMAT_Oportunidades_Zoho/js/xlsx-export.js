/* Exportador XLSX autocontido para os componentes compartilhados do repositorio. */
(function (window, document) {
  "use strict";

  var crcTable = null;

  function xmlEscape(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function utf8(value) {
    var text = String(value == null ? "" : value);
    var encoded;
    var bytes;
    var i;

    if (typeof window.TextEncoder === "function") return new window.TextEncoder().encode(text);

    encoded = unescape(encodeURIComponent(text));
    bytes = new Uint8Array(encoded.length);
    for (i = 0; i < encoded.length; i += 1) bytes[i] = encoded.charCodeAt(i);
    return bytes;
  }

  function buildCrcTable() {
    var table = [];
    var n;
    var c;
    var k;

    for (n = 0; n < 256; n += 1) {
      c = n;
      for (k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  }

  function crc32(bytes) {
    var crc = 0xffffffff;
    var i;
    if (!crcTable) crcTable = buildCrcTable();
    for (i = 0; i < bytes.length; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function writeUint16(target, offset, value) {
    target[offset] = value & 0xff;
    target[offset + 1] = (value >>> 8) & 0xff;
  }

  function writeUint32(target, offset, value) {
    target[offset] = value & 0xff;
    target[offset + 1] = (value >>> 8) & 0xff;
    target[offset + 2] = (value >>> 16) & 0xff;
    target[offset + 3] = (value >>> 24) & 0xff;
  }

  function concatBytes(parts) {
    var length = 0;
    var result;
    var offset = 0;
    var i;
    for (i = 0; i < parts.length; i += 1) length += parts[i].length;
    result = new Uint8Array(length);
    for (i = 0; i < parts.length; i += 1) {
      result.set(parts[i], offset);
      offset += parts[i].length;
    }
    return result;
  }

  function dosDateTime(date) {
    var year = Math.max(date.getFullYear(), 1980);
    return {
      time: ((date.getHours() & 31) << 11) | ((date.getMinutes() & 63) << 5) | ((Math.floor(date.getSeconds() / 2)) & 31),
      date: (((year - 1980) & 127) << 9) | (((date.getMonth() + 1) & 15) << 5) | (date.getDate() & 31)
    };
  }

  function createZip(entries) {
    var localParts = [];
    var centralParts = [];
    var localOffset = 0;
    var centralOffset;
    var centralSize;
    var stamp = dosDateTime(new Date());
    var i;

    for (i = 0; i < entries.length; i += 1) {
      var name = utf8(entries[i].name);
      var data = utf8(entries[i].content);
      var checksum = crc32(data);
      var local = new Uint8Array(30 + name.length);
      var central = new Uint8Array(46 + name.length);

      writeUint32(local, 0, 0x04034b50);
      writeUint16(local, 4, 20);
      writeUint16(local, 6, 0x0800);
      writeUint16(local, 8, 0);
      writeUint16(local, 10, stamp.time);
      writeUint16(local, 12, stamp.date);
      writeUint32(local, 14, checksum);
      writeUint32(local, 18, data.length);
      writeUint32(local, 22, data.length);
      writeUint16(local, 26, name.length);
      writeUint16(local, 28, 0);
      local.set(name, 30);

      writeUint32(central, 0, 0x02014b50);
      writeUint16(central, 4, 20);
      writeUint16(central, 6, 20);
      writeUint16(central, 8, 0x0800);
      writeUint16(central, 10, 0);
      writeUint16(central, 12, stamp.time);
      writeUint16(central, 14, stamp.date);
      writeUint32(central, 16, checksum);
      writeUint32(central, 20, data.length);
      writeUint32(central, 24, data.length);
      writeUint16(central, 28, name.length);
      writeUint16(central, 30, 0);
      writeUint16(central, 32, 0);
      writeUint16(central, 34, 0);
      writeUint16(central, 36, 0);
      writeUint32(central, 38, 0);
      writeUint32(central, 42, localOffset);
      central.set(name, 46);

      localParts.push(local, data);
      centralParts.push(central);
      localOffset += local.length + data.length;
    }

    centralOffset = localOffset;
    centralSize = 0;
    for (i = 0; i < centralParts.length; i += 1) centralSize += centralParts[i].length;

    var end = new Uint8Array(22);
    writeUint32(end, 0, 0x06054b50);
    writeUint16(end, 4, 0);
    writeUint16(end, 6, 0);
    writeUint16(end, 8, entries.length);
    writeUint16(end, 10, entries.length);
    writeUint32(end, 12, centralSize);
    writeUint32(end, 16, centralOffset);
    writeUint16(end, 20, 0);

    return concatBytes(localParts.concat(centralParts, [end]));
  }

  function columnName(index) {
    var name = "";
    var current = index + 1;
    while (current > 0) {
      current -= 1;
      name = String.fromCharCode(65 + (current % 26)) + name;
      current = Math.floor(current / 26);
    }
    return name;
  }

  function cellXml(cell, reference, header) {
    var value = cell && cell.value != null ? cell.value : "";
    var numeric = cell && cell.type === "number" && typeof value === "number" && isFinite(value);
    var style = header ? 1 : (cell && cell.style === "decimal" ? 2 : (cell && cell.style === "integer" ? 3 : 0));
    if (numeric) return '<c r="' + reference + '" s="' + style + '"><v>' + value + '</v></c>';
    return '<c r="' + reference + '" t="inlineStr" s="' + style + '"><is><t xml:space="preserve">' + xmlEscape(value) + '</t></is></c>';
  }

  function worksheetXml(rows) {
    var xmlRows = [];
    var maxColumns = 1;
    var rowIndex;
    var columnIndex;

    for (rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      var row = rows[rowIndex] || [];
      var cells = [];
      maxColumns = Math.max(maxColumns, row.length);
      for (columnIndex = 0; columnIndex < row.length; columnIndex += 1) {
        cells.push(cellXml(row[columnIndex], columnName(columnIndex) + (rowIndex + 1), rowIndex === 0));
      }
      xmlRows.push('<row r="' + (rowIndex + 1) + '">' + cells.join("") + '</row>');
    }

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<dimension ref="A1:' + columnName(maxColumns - 1) + Math.max(rows.length, 1) + '"/>' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      '<sheetData>' + xmlRows.join("") + '</sheetData>' +
      '<autoFilter ref="A1:' + columnName(maxColumns - 1) + Math.max(rows.length, 1) + '"/>' +
      '</worksheet>';
  }

  function sanitizeSheetName(value) {
    var name = String(value || "Dados").replace(/[\\\/?*\[\]:]/g, " ").replace(/^\s+|\s+$/g, "");
    return (name || "Dados").substring(0, 31);
  }

  function workbookEntries(rows, sheetName) {
    var safeName = sanitizeSheetName(sheetName);
    var now = new Date().toISOString();
    return [
      { name: "[Content_Types].xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>' },
      { name: "_rels/.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>' },
      { name: "docProps/app.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Dashboards Sankhya</Application></Properties>' },
      { name: "docProps/core.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>Dashboards Sankhya</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + xmlEscape(now) + '</dcterms:created></cp:coreProperties>' },
      { name: "xl/workbook.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xmlEscape(safeName) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: "xl/styles.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF068146"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: "xl/worksheets/sheet1.xml", content: worksheetXml(rows) }
    ];
  }

  function normalizeSheets(sheets) {
    var source = Array.isArray(sheets) && sheets.length ? sheets : [{ name: "Dados", rows: [] }];
    var usedNames = {};
    var normalized = [];
    var i;
    for (i = 0; i < source.length; i += 1) {
      var baseName = sanitizeSheetName(source[i] && source[i].name);
      var safeName = baseName;
      var suffixIndex = 2;
      while (usedNames[safeName.toLowerCase()]) {
        var suffix = " (" + suffixIndex + ")";
        safeName = baseName.substring(0, 31 - suffix.length) + suffix;
        suffixIndex += 1;
      }
      usedNames[safeName.toLowerCase()] = true;
      normalized.push({
        name: safeName,
        rows: source[i] && Array.isArray(source[i].rows) ? source[i].rows : []
      });
    }
    return normalized;
  }

  function workbookEntriesForSheets(requestedSheets) {
    var sheets = normalizeSheets(requestedSheets);
    var entries = workbookEntries(sheets[0].rows, sheets[0].name);
    var contentTypeSheets = [];
    var workbookSheets = [];
    var workbookRelationships = [];
    var i;
    for (i = 0; i < sheets.length; i += 1) {
      contentTypeSheets.push('<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
      workbookSheets.push('<sheet name="' + xmlEscape(sheets[i].name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>');
      workbookRelationships.push('<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>');
    }
    workbookRelationships.push('<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>');
    entries[0].content = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + contentTypeSheets.join("") + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
    entries[4].content = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + workbookSheets.join("") + '</sheets></workbook>';
    entries[5].content = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + workbookRelationships.join("") + '</Relationships>';
    for (i = 1; i < sheets.length; i += 1) {
      entries.push({ name: "xl/worksheets/sheet" + (i + 1) + ".xml", content: worksheetXml(sheets[i].rows) });
    }
    return entries;
  }

  function download(rows, filename, sheetName) {
    var bytes = createZip(workbookEntries(rows, sheetName));
    var blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var link = document.createElement("a");
    var url = window.URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 0);
  }

  function downloadWorkbook(sheets, filename) {
    var bytes = createZip(workbookEntriesForSheets(sheets));
    var blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var link = document.createElement("a");
    var url = window.URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 0);
  }

  window.SankhyaXlsxExporter = {
    create: function (rows, sheetName) {
      return createZip(workbookEntries(rows, sheetName));
    },
    createWorkbook: function (sheets) {
      return createZip(workbookEntriesForSheets(sheets));
    },
    download: download,
    downloadWorkbook: downloadWorkbook
  };
})(window, document);
