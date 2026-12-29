/**
 * Desktop configuration loaded from the gateway bootstrap endpoint.
 *
 * The desktop app calls GET /v1/desktop/config on startup to receive its
 * gatewayUrl and appUrl from the server instead of baking them in at build
 * time. Build-time VITE_DESKTOP_* variables are removed; local development
 * uses the same bootstrap mechanism with a local gateway.
 *
 * The bootstrap endpoint is unauthenticated and returns:
 *   { gatewayUrl?: string; appUrl?: string }
 *
 * Missing fields fall back to the built-in defaults for each build type
 * (DEV vs production build). This keeps local development working without
 * any environment configuration.
 */

const LOCAL_DEFAULTS = {
  gatewayUrl: "http://127.0.0.1:8081",
  appUrl: "http://localhost:4173",
};

const PRODUCTION_DEFAULTS = {
  gatewayUrl: "https://api.kasuvia.com",
  appUrl: "https://app.kasuvia.com",
};

const BUILT_IN_DEFAULTS = import.meta.env.DEV ? LOCAL_DEFAULTS : PRODUCTION_DEFAULTS;

// The bootstrap URL is the only build-time constant: it points at the gateway
// on the same address the desktop was opened from. In local dev that is the
// local gateway; in a built app it is replaced by the production gateway
// through the electron shell / webview origin.
const BOOTSTRAP_GATEWAY_URL = import.meta.env.DEV
  ? LOCAL_DEFAULTS.gatewayUrl
  : PRODUCTION_DEFAULTS.gatewayUrl;

export type DesktopConfig = {
  gatewayUrl: string;
  appUrl: string;
  allowEndpointOverrides: boolean;
};

type BootstrapResponse = {
  gatewayUrl?: string;
  appUrl?: string;
};

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

/**
 * Load desktop configuration from the gateway bootstrap endpoint.
 *
 * Returns immediately with built-in defaults when the bootstrap request
 * fails so the app can still open in local development without a running
 * gateway.
 */
export async function loadDesktopConfig(): Promise<DesktopConfig> {
  let bootstrapped: BootstrapResponse = {};
  try {
    const response = await fetch(`${BOOTSTRAP_GATEWAY_URL}/v1/desktop/config`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
    });
    if (response.ok) {
      const body: unknown = await response.json();
      if (body !== null && typeof body === "object") {
        const record = body as Record<string, unknown>;
        if (typeof record.gatewayUrl === "string" && record.gatewayUrl.trim() !== "") {
          bootstrapped.gatewayUrl = record.gatewayUrl.trim();
        }
        if (typeof record.appUrl === "string" && record.appUrl.trim() !== "") {
          bootstrapped.appUrl = record.appUrl.trim();
        }
      }
    }
  } catch {
    // Bootstrap failed -- fall through to built-in defaults.
    // This is expected in local development when the gateway is not running.
  }

  return {
    gatewayUrl: normalizeBaseUrl(bootstrapped.gatewayUrl ?? BUILT_IN_DEFAULTS.gatewayUrl),
    appUrl: normalizeBaseUrl(bootstrapped.appUrl ?? BUILT_IN_DEFAULTS.appUrl),
    allowEndpointOverrides: import.meta.env.DEV,
  };
}

export function toGatewayWebSocketUrl(gatewayUrl: string): string {
  return `${gatewayUrl.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:")}/v1/desktop/ws`;
}
