/**
 * YEPP! Extension Popup Script
 */

const extApi = typeof browser !== "undefined" ? browser : chrome;

let currentServerUrl = "http://127.0.0.1:8787";

function sendMsg(type, payload = {}) {
  return new Promise((resolve) => {
    extApi.runtime.sendMessage({ type, payload }, (resp) => {
      if (extApi.runtime && extApi.runtime.lastError) {
        resolve({ ok: false, error: extApi.runtime.lastError.message });
        return;
      }
      resolve(resp || { ok: false });
    });
  });
}

function openStudioTab(hashOrPath = "") {
  const target = `${currentServerUrl}${hashOrPath}`;
  if (extApi.tabs && extApi.tabs.create) {
    extApi.tabs.create({ url: target });
  } else {
    window.open(target, "_blank", "noopener");
  }
}

async function checkHealth() {
  const badge = document.getElementById("health-badge");
  const llmEl = document.getElementById("llm-mode");
  const hint = document.getElementById("offline-hint");

  badge.textContent = "Checking...";
  badge.className = "badge badge-off";

  const res = await sendMsg("YEPP_API_CALL", {
    endpoint: "/api/health",
    method: "GET"
  });

  if (res && res.ok) {
    badge.textContent = "Online";
    badge.className = "badge badge-ok";
    const mode = (res.data && (res.data.llm_mode || res.data.status)) || "ready";
    llmEl.textContent = `mode: ${mode}`;
    hint.style.display = "none";
  } else {
    badge.textContent = "Offline";
    badge.className = "badge badge-off";
    llmEl.textContent = "unreachable";
    hint.style.display = "block";
  }
}

async function initPopup() {
  const res = await sendMsg("YEPP_GET_SETTINGS");
  if (res && res.ok && res.settings) {
    currentServerUrl = res.settings.serverUrl || currentServerUrl;
    document.getElementById("server-url").textContent = currentServerUrl;
    document.getElementById("setting-inject").textContent = res.settings.autoInject ? "Enabled" : "Disabled";
    document.getElementById("setting-zerocta").textContent = res.settings.strictZeroCta ? "Strict" : "Advisory";
  }

  document.getElementById("open-studio").addEventListener("click", () => openStudioTab("/"));
  document.getElementById("open-auditor").addEventListener("click", () => openStudioTab("/?tab=auditor"));
  document.getElementById("open-research").addEventListener("click", () => openStudioTab("/?tab=research"));
  document.getElementById("open-coach").addEventListener("click", () => openStudioTab("/?tab=coach"));
  document.getElementById("open-autopilot").addEventListener("click", () => openStudioTab("/?tab=autopilot"));
  document.getElementById("recheck-btn").addEventListener("click", checkHealth);
  document.getElementById("options-btn").addEventListener("click", () => {
    if (extApi.runtime.openOptionsPage) {
      extApi.runtime.openOptionsPage();
    } else {
      sendMsg("YEPP_OPEN_OPTIONS");
    }
  });

  await checkHealth();
}

document.addEventListener("DOMContentLoaded", initPopup);
