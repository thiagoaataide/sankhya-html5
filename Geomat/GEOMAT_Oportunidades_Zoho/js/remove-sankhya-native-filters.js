(function (global) {
  "use strict";

  function hideSankhyaTools() {
    var documents = [];
    var index;

    try {
      if (global.document) documents.push(global.document);
      if (global.parent && global.parent.document) documents.push(global.parent.document);
      if (global.top && global.top.document) documents.push(global.top.document);
    } catch (error) {
      documents = [global.document];
    }

    for (index = 0; index < documents.length; index += 1) {
      try {
        var documentRef = documents[index];
        var style;
        if (!documentRef || !documentRef.head || documentRef.getElementById("get-hide-sankhya-tools")) continue;
        style = documentRef.createElement("style");
        style.id = "get-hide-sankhya-tools";
        style.type = "text/css";
        style.appendChild(documentRef.createTextNode(
          ".VCompactBar.VCompactBar-opened{display:none!important;width:0!important;max-width:0!important;min-width:0!important;overflow:hidden!important;}" +
          ".GI-BUHVBCWC{display:none!important;width:0!important;max-width:0!important;min-width:0!important;overflow:hidden!important;}" +
          "button.chartConfigButton{display:none!important;visibility:hidden!important;}"
        ));
        documentRef.head.appendChild(style);
      } catch (ignored) {
        // Frames de outra origem não impedem o dashboard de abrir.
      }
    }
  }

  hideSankhyaTools();
  global.setInterval(hideSankhyaTools, 1500);
  global.GeomatHideSankhyaTools = hideSankhyaTools;
})(window);

