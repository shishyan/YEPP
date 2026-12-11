/**
 * YEPP! Extension Options Page Script
 */

const extApi = typeof browser !== "undefined" ? browser : chrome;

const DEFAULT_SETTINGS = {
  serverUrl: "http://127.0.0.1:8787",
  autoInject: true,
  strictZeroCta: true,
  defaultHandle: ""
};

function getStorageArea() {
  return extApi.storage && (extApi.storage.sync || extApi.storage.local);
}

function setStatus(text, isError = false) {
  const el = document.getElementById("status");
  el.textContent = text;
  el.style.color = isError ? "#fbbf24" : "#34d399";
}

function loadSettings() {
  const area = getStorageArea();
  if (!area) return;
  area.get(DEFAULT_SETTINGS, (items) => {
    const cfg = { ...DEFAULT_SETTINGS, ...(items || {}) };
    document.getElementById("server-url").value = cfg.serverUrl;
    document.getElementById("default-handle").value = cfg.defaultHandle || "";
    document.getElementById("auto-inject").checked = Boolean(cfg.autoInject);
    document.getElementById("strict-zero-cta").checked = Boolean(cfg.strictZeroCta);
  });
}

function saveSettings() {
  const rawUrl = document.getElementById("server-url").value.trim() || DEFAULT_SETTINGS.serverUrl;
  const normalizedUrl = rawUrl.replace(/\/+$/, "");
  const payload = {
    serverUrl: normalizedUrl,
    defaultHandle: document.getElementById("default-handle").value.trim(),
    autoInject: document.getElementById("auto-inject").checked,
    strictZeroCta: document.getElementById("strict-zero-cta").checked
  };

  const area = getStorageArea();
  if (!area) {
    setStatus("Storage API unavailable.", true);
    return;
  }

  area.set(payload, () => {
    if (extApi.runtime && extApi.runtime.lastError) {
      setStatus(`Failed to save: ${extApi.runtime.lastError.message}`, true);
      return;
    }
    document.getElementById("server-url").value = normalizedUrl;
    setStatus("Settings saved.");
  });
}

function testConnection() {
  setStatus("Testing connection...");
  extApi.runtime.sendMessage(
    {
      type: "YEPP_API_CALL",
      payload: { endpoint: "/api/health", method: "GET" }
    },
    (resp) => {
      if (resp && resp.ok) {
        const mode = (resp.data && (resp.data.llm_mode || resp.data.status)) || "ok";
        setStatus(`Connected to ${resp.serverUrl} (mode: ${mode}).`);
      } else {
        setStatus((resp && resp.error) || "Could not reach local YEPP! server.", true);
      }
    }
  );
}

function resetDefaults() {
  const area = getStorageArea();
  if (!area) return;
  area.set(DEFAULT_SETTINGS, () => {
    loadSettings();
    setStatus("Reset to defaults.");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadSettings();
  document.getElementById("save-btn").addEventListener("click", saveSettings);
  document.getElementById("test-btn").addEventListener("click", testConnection);
  document.getElementById("reset-btn").addEventListener("click", resetDefaults);
});
