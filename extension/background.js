/**
 * YEPP! Browser Extension Background Service Worker
 * Proxies YEPP_API_CALL messages to the configurable local YEPP! server.
 */

const extApi = typeof browser !== "undefined" ? browser : chrome;

const DEFAULT_SETTINGS = {
  serverUrl: "http://127.0.0.1:8787",
  autoInject: true,
  strictZeroCta: true,
  defaultHandle: ""
};

const ALLOWED_ENDPOINTS = new Set([
  "/api/yepp/audit",
  "/api/coach/chat",
  "/api/research/outliers",
  "/api/health"
]);

function normalizeServerUrl(raw) {
  const trimmed = String(raw || DEFAULT_SETTINGS.serverUrl).trim();
  return trimmed.replace(/\/+$/, "") || DEFAULT_SETTINGS.serverUrl;
}

async function getSettings() {
  return new Promise((resolve) => {
    const area = extApi.storage && (extApi.storage.sync || extApi.storage.local);
    if (!area) {
      resolve({ ...DEFAULT_SETTINGS });
      return;
    }
    area.get(DEFAULT_SETTINGS, (items) => {
      if (extApi.runtime && extApi.runtime.lastError) {
        resolve({ ...DEFAULT_SETTINGS });
        return;
      }
      resolve({
        ...DEFAULT_SETTINGS,
        ...(items || {}),
        serverUrl: normalizeServerUrl(items && items.serverUrl)
      });
    });
  });
}

async function callYeppApi({ endpoint, method = "GET", body = null, query = null }) {
  const cleanEndpoint = String(endpoint || "").split("?")[0];
  if (!ALLOWED_ENDPOINTS.has(cleanEndpoint)) {
    return {
      ok: false,
      offline: false,
      status: 400,
      error: `Unsupported YEPP! endpoint: ${cleanEndpoint}`
    };
  }

  const settings = await getSettings();
  let url = `${settings.serverUrl}${cleanEndpoint}`;

  if (query && typeof query === "object") {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) {
      url += `?${qs}`;
    }
  }

  const controller = new AbortController();
  const timeoutMs = cleanEndpoint === "/api/yepp/audit" ? 25000 : 12000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fetchOpts = {
      method: method.toUpperCase(),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      signal: controller.signal
    };

    if (body !== null && body !== undefined && fetchOpts.method !== "GET") {
      fetchOpts.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOpts);
    clearTimeout(timer);

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : { detail: await response.text() };

    if (!response.ok) {
      return {
        ok: false,
        offline: false,
        status: response.status,
        error: data.detail || data.error || `HTTP ${response.status}`,
        data,
        serverUrl: settings.serverUrl
      };
    }

    return {
      ok: true,
      offline: false,
      status: response.status,
      data,
      serverUrl: settings.serverUrl
    };
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err && err.name === "AbortError";
    return {
      ok: false,
      offline: true,
      status: 0,
      error: isAbort
        ? `Request to ${settings.serverUrl} timed out`
        : `Local YEPP! server unreachable at ${settings.serverUrl}`,
      serverUrl: settings.serverUrl
    };
  }
}

extApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object") {
    return false;
  }

  if (message.type === "YEPP_API_CALL") {
    callYeppApi(message.payload || {})
      .then((res) => sendResponse(res))
      .catch((err) =>
        sendResponse({
          ok: false,
          offline: true,
          status: 0,
          error: err ? String(err.message || err) : "Unknown YEPP! proxy error"
        })
      );
    return true;
  }

  if (message.type === "YEPP_GET_SETTINGS") {
    getSettings().then((settings) => sendResponse({ ok: true, settings }));
    return true;
  }

  if (message.type === "YEPP_OPEN_OPTIONS") {
    if (extApi.runtime.openOptionsPage) {
      extApi.runtime.openOptionsPage();
    }
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
