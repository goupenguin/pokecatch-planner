/**
 * Poke'Catch Planner v4.0.0 — Safe Content-Script Update Recovery Guard
 * Detects chrome.runtime invalidation after extension hot-reload and prompts clean refresh.
 */
(function (root) {
  "use strict";
  if (root.__PCP_UPDATE_RECOVERY_V4__) return;
  root.__PCP_UPDATE_RECOVERY_V4__ = true;
  root.PCP_IS_RUNTIME_ALIVE = function () {
    try {
      return !!(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
