import { useState } from "react";

const DEFAULT_GATEWAY_URL = "wss://staging-api.kasuvia.com/v1/desktop/ws";

export function PairView({
  onPaired,
}: {
  onPaired: (deviceId: string, gatewayUrl: string) => void;
}) {
  const [code, setCode] = useState("");
  const [gatewayUrl, setGatewayUrl] = useState(DEFAULT_GATEWAY_URL);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedCode = code.trim();
    const trimmedUrl = gatewayUrl.trim();
    if (!trimmedCode || trimmedCode.length < 4) {
      setError("Invalid pairing code. Copy the one-time code from /access in the Àtúnṣe web app.");
      return;
    }
    if (!trimmedUrl.toLowerCase().startsWith("wss://")) {
      setError("Gateway URL must start with wss:// for an encrypted connection.");
      return;
    }
    setBusy(true);
    // Uses paired preview confirmation until Rust pair_device IPC is wired.
    window.setTimeout(() => {
      setBusy(false);
      onPaired(`dev-${trimmedCode.slice(0, 6).toLowerCase()}`, trimmedUrl);
    }, 150);
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Pair this computer</h2>
        <p style={{ margin: "6px 0 12px", fontSize: 12, color: "var(--atunse-muted)" }}>
          Enter the one-time code from the /access page in the Àtúnṣe web app.
        </p>

        <label htmlFor="pair-code" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
          One-time code
        </label>
        <input
          autoComplete="off"
          id="pair-code"
          onChange={(e) => setCode(e.target.value)}
          placeholder="XXXX-XXXX"
          required
          style={{
            width: "100%",
            padding: "8px 10px",
            borderRadius: "var(--atunse-radius-sm)",
            border: "1px solid var(--atunse-border)",
            background: "var(--atunse-bg)",
            color: "var(--atunse-text)",
            fontSize: 13,
          }}
          type="text"
          value={code}
        />

        <button
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((prev) => !prev)}
          style={{
            marginTop: 10,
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

        {advancedOpen && (
          <div style={{ marginTop: 8 }}>
            <label htmlFor="gateway-url" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
              Gateway URL (wss:// required)
            </label>
            <input
              id="gateway-url"
              onChange={(e) => setGatewayUrl(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "var(--atunse-radius-sm)",
                border: "1px solid var(--atunse-border)",
                background: "var(--atunse-bg)",
                color: "var(--atunse-text)",
                fontSize: 12,
              }}
              type="url"
              value={gatewayUrl}
            />
          </div>
        )}

        {error && (
          <p role="alert" style={{ margin: "10px 0 0", fontSize: 12, color: "var(--atunse-danger)" }}>
            {error}
          </p>
        )}

        <button
          disabled={busy}
          style={{
            marginTop: 14,
            width: "100%",
            padding: "9px 12px",
            borderRadius: "var(--atunse-radius-sm)",
            border: "none",
            background: "var(--atunse-accent)",
            color: "var(--atunse-action-text)",
            fontSize: 13,
            fontWeight: 600,
            cursor: busy ? "wait" : "pointer",
          }}
          type="submit"
        >
          {busy ? "Pairing…" : "Pair device"}
        </button>
      </section>
    </form>
  );
}
