// src/fetch-service.js
// Cliente para invocar el webhook n8n de KPIs.
// Variables de entorno (Vite):
//   VITE_N8N_BASE_URL   -> ej. http://localhost:5678
//   VITE_N8N_API_KEY    -> opcional (si proteges el webhook)
//   VITE_N8N_ENDPOINT   -> ej. /webhook/etl-ibmi-kpis  (prod)  | /webhook-test/etl-ibmi-kpis (test)

const BASE_URL =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_N8N_BASE_URL) ||
  process.env.N8N_BASE_URL ||
  "http://localhost:5678";

const ENDPOINT =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_N8N_ENDPOINT) ||
  process.env.N8N_ENDPOINT ||
  "/webhook/etl-ibmi-kpis"; // cambia a /webhook-test/... si usas modo test

const API_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_N8N_API_KEY) ||
  process.env.N8N_API_KEY ||
  "";

// ---- Utilidades ----
function withTimeout(ms) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cancel: () => clearTimeout(id) };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function jitter(baseMs) {
  // +- 30% de jitter para evitar thundering herd
  const delta = baseMs * 0.3;
  return baseMs + (Math.random() * 2 * delta - delta);
}

function sanitizeStr(v, max = 100) {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s ? s.slice(0, max) : undefined;
}

function buildPayload(params = {}) {
  return {
    series_granularity: sanitizeStr(params.series_granularity) || "month",
    limit_top: Number.isFinite(params.limit_top) ? params.limit_top : 5,

    country: sanitizeStr(params.country),
    city: sanitizeStr(params.city),
    zone: sanitizeStr(params.zone),
    product: sanitizeStr(params.product),
    customer_email: sanitizeStr(params.customer_email),

    date_from: sanitizeStr(params.date_from),
    date_to: sanitizeStr(params.date_to),
  };
}

async function httpPostJson(url, body, { timeoutMs = 20000, headers = {} } = {}) {
  const { signal, cancel } = withTimeout(timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(API_KEY ? { "x-api-key": API_KEY } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
      signal,
    });

    const text = await res.text(); // leemos como texto para capturar errores 4xx/5xx legibles
    if (!res.ok) {
      // devolvemos error con cuerpo para facilitar debugging en UI
      throw new Error(`HTTP ${res.status} ${res.statusText} — ${text || "sin cuerpo"}`);
    }

    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Respuesta no es JSON válido.");
    }
  } catch (err) {
    // normalizamos AbortError y otros
    if (err?.name === "AbortError") {
      throw new Error(`Timeout de ${timeoutMs} ms alcanzado.`);
    }
    throw err;
  } finally {
    cancel();
  }
}

// ---- API pública ----
/**
 * Llama al webhook de KPIs con reintentos exponenciales (3 intentos).
 * @param {object} params Filtros soportados (country, city, zone, product, customer_email, date_from, date_to, series_granularity, limit_top)
 * @returns {Promise<object>} JSON con { kpis_json: { meta, datasets } }
 */
export async function fetchKpis(params = {}) {
  const url = `${BASE_URL}${ENDPOINT}`;
  const payload = buildPayload(params);

  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      return await httpPostJson(url, payload, { timeoutMs: 20000 });
    } catch (err) {
      lastErr = err;
      // Reintentos: 0 -> 500ms, 1 -> ~1000ms, 2 -> ~2000ms (con jitter)
      if (i < 2) {
        const backoff = jitter(500 * 2 ** i);
        await sleep(backoff);
      }
    }
  }
  throw lastErr;
}
