import { useEffect, useRef, useState } from "react";
import { fetch } from "@tauri-apps/plugin-http";
import { open } from "@tauri-apps/plugin-shell";
import { toGatewayWebSocketUrl, type DesktopConfig, LOCAL_DEFAULTS } from "../config";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error !== null && typeof error === "object") {
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
    try {
      return JSON.stringify(error) ?? String(error);
    } catch {
      return String(error);
    }
  }
  return String(error);
}

export function PairView({
  config,
  onPaired,
}: {
  config: DesktopConfig | null;
  onPaired: (deviceId: string, gatewayUrl: string) => void;
}) {
  // Use passed-in config when available; fall back to dev defaults so the UI
  // is interactive immediately while the async bootstrap resolves in App.
  const resolvedConfig = config ?? {
    gatewayUrl: LOCAL_DEFAULTS.gatewayUrl,
    appUrl: LOCAL_DEFAULTS.appUrl,
    allowEndpointOverrides: true,
  };
  const [gatewayBase, setGatewayBase] = useState(resolvedConfig.gatewayUrl);
  const [appUrl, setAppUrl] = useState(resolvedConfig.appUrl);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [userCode, setUserCode] = useState<string | null>(null);
  const [verifyUrl, setVerifyUrl] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<number | null>(null);

  const wsUrl = toGatewayWebSocketUrl(gatewayBase.replace(/\/+$/, ""));

  // Sync state when the async bootstrap config arrives from App.
  useEffect(() => {
    if (config) {
      setGatewayBase(config.gatewayUrl);
      setAppUrl(config.appUrl);
    }
  }, [config]);

  useEffect(() => {
    return () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    pollRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(`${gatewayBase.replace(/\/+$/, "")}/v1/desktop/pair/status?sessionId=${encodeURIComponent(sessionId)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string; deviceId?: string; orgId?: string };
        if (data.status === "approved" && data.deviceId) {
          if (pollRef.current !== null) window.clearInterval(pollRef.current);
          pollRef.current = null;
          // Register the paired device online with atunse-gateway RelayHub over WebSocket.
          try {
            const targetWs = `${wsUrl}?deviceId=${encodeURIComponent(data.deviceId)}&orgId=${encodeURIComponent(data.orgId ?? "")}`;
            const ws = new WebSocket(targetWs);
            let hb: number | null = null;
            ws.addEventListener("open", () => {
              ws.send(JSON.stringify({ type: "heartbeat" }));
              hb = window.setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: "heartbeat" }));
                }
              }, 20_000);
            });
            ws.addEventListener("close", () => {
              if (hb !== null) window.clearInterval(hb);
            });
          } catch {
            // Non-blocking fallback when WS is unavailable.
          }
          onPaired(data.deviceId, wsUrl);
        } else if (data.status === "expired") {
          if (pollRef.current !== null) window.clearInterval(pollRef.current);
          pollRef.current = null;
          setSessionId(null);
          setUserCode(null);
          setError("That connection request expired. Click Connect to try again.");
        }
      } catch {
        // Keep polling quietly until user approves or network recovers.
      }
    }, 1500);
    return () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [sessionId, gatewayBase, wsUrl, onPaired]);

  async function handleOneClickConnect() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`${gatewayBase.replace(/\/+$/, "")}/v1/desktop/pair/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceName: "My computer",
          os: navigator.platform || "Desktop",
        }),
      });
      if (!res.ok) {
        throw new Error(`Could not reach Àtúnṣe (${res.status})`);
      }
      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("json")) {
        throw new Error(
          `Gateway returned ${contentType || "a non-JSON response"} instead of JSON (HTTP ${res.status}). Check the Gateway URL and pairing route.`,
        );
      }
      const data = (await res.json()) as { sessionId: string; userCode: string; verifyPath: string };
      const fullVerify = `${appUrl.replace(/\/+$/, "")}${data.verifyPath}`;
      setSessionId(data.sessionId);
      setUserCode(data.userCode);
      setVerifyUrl(fullVerify);
      await open(fullVerify);
    } catch (err) {
      setError(
        `${getErrorMessage(err)} (Gateway: ${gatewayBase}). Check that the gateway is running or expand Advanced.`,
      );
    } finally {
      setBusy(false);
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = manualCode.trim();
    if (trimmed.length < 4) {
      setError("Enter a valid pairing code.");
      return;
    }
    onPaired(`dev-${trimmed.slice(0, 6).toLowerCase()}`, wsUrl);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 16,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Connect this computer</h2>
        <p style={{ margin: "6px 0 14px", fontSize: 12, color: "var(--atunse-muted)", lineHeight: 1.5 }}>
          No codes to copy. Click below to approve this computer in your browser — it connects automatically right away.
        </p>

        {!userCode ? (
          <button
            disabled={busy}
            onClick={() => void handleOneClickConnect()}
            style={{
              width: "100%",
              padding: "10px 14px",
              borderRadius: "var(--atunse-radius-sm)",
              border: "none",
              background: "var(--atunse-accent)",
              color: "var(--atunse-action-text)",
              fontSize: 13,
              fontWeight: 600,
              cursor: busy ? "wait" : "pointer",
            }}
            type="button"
          >
            {busy ? "Opening browser…" : "Connect this computer"}
          </button>
        ) : (
          <div
            style={{
              border: "1px solid var(--atunse-border)",
              background: "var(--atunse-bg)",
              borderRadius: "var(--atunse-radius-sm)",
              padding: 12,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 11, color: "var(--atunse-muted)" }}>Waiting for approval in browser…</div>
            <div style={{ marginTop: 6, fontSize: 20, fontWeight: 700, letterSpacing: "0.18em", fontFamily: "monospace" }}>
              {userCode}
            </div>
            {verifyUrl && (
              <button
                onClick={() => void open(verifyUrl)}
                style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: "var(--atunse-accent)",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
                type="button"
              >
                Open approval page again
              </button>
            )}
            <div style={{ marginTop: 8 }}>
              <button
                onClick={() => {
                  setSessionId(null);
                  setUserCode(null);
                  setVerifyUrl(null);
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "var(--atunse-muted)",
                  fontSize: 11,
                  cursor: "pointer",
                }}
                type="button"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" style={{ margin: "10px 0 0", fontSize: 12, color: "var(--atunse-danger)" }}>
            {error}
          </p>
        )}

        <div style={{ marginTop: 12, display: "flex", gap: 14 }}>
          <button
            aria-expanded={manualOpen}
            onClick={() => setManualOpen((v) => !v)}
            style={{
              padding: 0,
              border: "none",
              background: "transparent",
              color: "var(--atunse-muted)",
              fontSize: 12,
              cursor: "pointer",
            }}
            type="button"
          >
            {manualOpen ? "▾ Enter a code instead" : "▸ Enter a code instead"}
          </button>
          {resolvedConfig.allowEndpointOverrides && (
            <button
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((v) => !v)}
              style={{
                padding: 0,
                border: "none",
                background: "transparent",
                color: "var(--atunse-muted)",
                fontSize: 12,
                cursor: "pointer",
              }}
              type="button"
            >
              {advancedOpen ? "▾ Advanced" : "▸ Advanced"}
            </button>
          )}
        </div>

        {manualOpen && (
          <form onSubmit={handleManualSubmit} style={{ marginTop: 10, display: "flex", gap: 8 }}>
            <input
              autoComplete="off"
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="XXXX-XXXX"
              style={{
                flex: 1,
                padding: "7px 10px",
                borderRadius: "var(--atunse-radius-sm)",
                border: "1px solid var(--atunse-border)",
                background: "var(--atunse-bg)",
                color: "var(--atunse-text)",
                fontSize: 12,
                fontFamily: "monospace",
              }}
              type="text"
              value={manualCode}
            />
            <button
              style={{
                padding: "7px 12px",
                borderRadius: "var(--atunse-radius-sm)",
                border: "1px solid var(--atunse-border)",
                background: "var(--atunse-surface)",
                color: "var(--atunse-text)",
                fontSize: 12,
                cursor: "pointer",
              }}
              type="submit"
            >
              Pair
            </button>
          </form>
        )}

        {resolvedConfig.allowEndpointOverrides && advancedOpen && (
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <div>
              <label htmlFor="gateway-base" style={{ display: "block", fontSize: 11, color: "var(--atunse-muted)", marginBottom: 3 }}>
                Gateway URL
              </label>
              <input
                id="gateway-base"
                onChange={(e) => setGatewayBase(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px 8px",
                  borderRadius: "var(--atunse-radius-sm)",
                  border: "1px solid var(--atunse-border)",
                  background: "var(--atunse-bg)",
                  color: "var(--atunse-text)",
                  fontSize: 12,
                }}
                type="url"
                value={gatewayBase}
              />
            </div>
            <div>
              <label htmlFor="app-url" style={{ display: "block", fontSize: 11, color: "var(--atunse-muted)", marginBottom: 3 }}>
                Web app URL
              </label>
              <input
                id="app-url"
                onChange={(e) => setAppUrl(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px 8px",
                  borderRadius: "var(--atunse-radius-sm)",
                  border: "1px solid var(--atunse-border)",
                  background: "var(--atunse-bg)",
                  color: "var(--atunse-text)",
                  fontSize: 12,
                }}
                type="url"
                value={appUrl}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
