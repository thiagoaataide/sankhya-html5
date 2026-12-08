(function (global) {
  "use strict";

  var activeRuns = 0;
  var overlay = null;

  function scopeFor(element) {
    if (element && typeof element.closest === "function") {
      return element.closest("[data-loading-scope]") || document.body;
    }
    return document.body;
  }

  function setScopeBusy(scope, busy) {
    if (!scope) return;
    scope.classList.toggle("loading-overlay-standard-open", busy);
    if (busy) scope.setAttribute("aria-busy", "true");
    else scope.removeAttribute("aria-busy");
  }

  function create() {
    if (overlay && document.documentElement.contains(overlay)) return overlay;
    overlay = document.querySelector("[data-loading-overlay]");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.className = "loading-overlay-standard";
    overlay.setAttribute("data-loading-overlay", "");
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.setAttribute("aria-hidden", "true");
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="loading-overlay-standard__content">' +
      '<span class="loading-overlay-standard__spinner" aria-hidden="true"></span>' +
      '<strong class="loading-overlay-standard__title" data-loading-title>Carregando dados</strong>' +
      '<span class="loading-overlay-standard__message" data-loading-message>Aguarde enquanto os dados s\u00e3o processados.</span>' +
      "</div>";
    document.body.appendChild(overlay);
    return overlay;
  }

  function normalizeOptions(options) {
    if (typeof options === "string") return { message: options };
    return options || {};
  }

  function show(options) {
    var settings = normalizeOptions(options);
    var element = create();
    var title = element.querySelector("[data-loading-title]");
    var message = element.querySelector("[data-loading-message]");
    title.textContent = settings.title || "Carregando dados";
    message.textContent = settings.message || "Aguarde enquanto os dados s\u00e3o processados.";
    element.hidden = false;
    element.setAttribute("aria-hidden", "false");
    setScopeBusy(scopeFor(element), true);
    return element;
  }

  function hide() {
    var element = create();
    element.hidden = true;
    element.setAttribute("aria-hidden", "true");
    setScopeBusy(scopeFor(element), false);
  }

  function afterPaint(callback) {
    var schedule = global.requestAnimationFrame || function (next) { global.setTimeout(next, 0); };
    schedule(function () {
      global.setTimeout(callback, 0);
    });
  }

  function run(task, options) {
    activeRuns += 1;
    show(options);
    return new Promise(function (resolve, reject) {
      afterPaint(function () {
        var result;
        try {
          result = task();
        } catch (error) {
          activeRuns -= 1;
          if (activeRuns === 0) hide();
          reject(error);
          return;
        }
        Promise.resolve(result).then(function (value) {
          activeRuns -= 1;
          if (activeRuns === 0) hide();
          resolve(value);
        }, function (error) {
          activeRuns -= 1;
          if (activeRuns === 0) hide();
          reject(error);
        });
      });
    });
  }

  global.SankhyaLoading = {
    create: create,
    show: show,
    hide: hide,
    run: run
  };
})(window);
