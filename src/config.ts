import { fetch } from "@tauri-apps/plugin-http";

/**
 * Desktop configuration loaded from the gateway bootstrap endpoint.
 *
 * The desktop app calls GET /v1/desktop/config on startup to receive its
 * gatewayUrl and appUrl from the server instead of baking them in at build
 * time. The local, staging, or production build profile selects the bootstrap
 * gateway and fallback URLs.
 *
 * The bootstrap endpoint is unauthenticated and returns:
 *   { gatewayUrl?: string; appUrl?: string }
 *
 * Missing fields fall back to the built-in defaults for the selected profile.
 */

export const LOCAL_DEFAULTS = {
  gatewayUrl: "http://127.0.0.1:8081",
  appUrl: "http://localhost:4173",
};

const STAGING_DEFAULTS = {
  gatewayUrl: "https://staging-api.kasuvia.com",
  appUrl: "https://staging-app.kasuvia.com",
};

const PRODUCTION_DEFAULTS = {
  gatewayUrl: "https://api.kasuvia.com",
  appUrl: "https://app.kasuvia.com",
};

type BuildProfile = "local" | "staging" | "production";

// Detect if running in Tauri dev mode
const isTauriDev = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const requestedProfile = import.meta.env.VITE_DESKTOP_ENV;
const BUILD_PROFILE: BuildProfile =
  requestedProfile === "local" || requestedProfile === "staging" || requestedProfile === "production"
    ? requestedProfile
    : isTauriDev || import.meta.env.DEV
      ? "local"
      : "production";

const BUILT_IN_DEFAULTS =
  BUILD_PROFILE === "local"
    ? LOCAL_DEFAULTS
    : BUILD_PROFILE === "staging"
      ? STAGING_DEFAULTS
      : PRODUCTION_DEFAULTS;

const BOOTSTRAP_GATEWAY_URL =
  import.meta.env.VITE_GATEWAY_OVERRIDE_URL?.trim() || BUILT_IN_DEFAULTS.gatewayUrl;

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
 * Uses profile defaults when the bootstrap request fails so the app can still
 * open if the selected gateway is unavailable.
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
    allowEndpointOverrides: BUILD_PROFILE !== "production",
  };
}

export function toGatewayWebSocketUrl(gatewayUrl: string): string {
  return `${gatewayUrl.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:")}/v1/desktop/ws`;
}
