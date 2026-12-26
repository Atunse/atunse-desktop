import { useState } from "react";

export function SettingsView({
  deviceId,
  gatewayUrl,
  onUnpair,
  onBack,
}: {
  deviceId: string | null;
  gatewayUrl: string;
  onUnpair: () => void;
  onBack: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section
      style={{
        border: "1px solid var(--atunse-border)",
        background: "var(--atunse-surface)",
        borderRadius: "var(--atunse-radius-sm)",
        padding: 14,
        fontSize: 13,
      }}
    >
      <button
        onClick={onBack}
        style={{
          padding: 0,
          border: "none",
          background: "transparent",
          color: "var(--atunse-accent)",
          fontSize: 12,
          cursor: "pointer",
          marginBottom: 10,
        }}
        type="button"
      >
        ← Back
      </button>
      <h2 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 600 }}>Device settings</h2>
      <div style={{ lineHeight: 1.7 }}>
        <div>
          <span style={{ color: "var(--atunse-muted)" }}>Paired device ID: </span>
          <span className="mono">{deviceId ?? "Not paired"}</span>
        </div>
        <div>
          <span style={{ color: "var(--atunse-muted)" }}>Gateway: </span>
          <span className="mono" style={{ fontSize: 11 }}>{gatewayUrl}</span>
        </div>
      </div>

      {deviceId && !confirming && (
        <button
          onClick={() => setConfirming(true)}
          style={{
            marginTop: 14,
            padding: "8px 12px",
            borderRadius: "var(--atunse-radius-sm)",
            border: "1px solid #991b1b",
            background: "var(--atunse-danger-solid)",
            color: "var(--atunse-on-danger)",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
          type="button"
        >
          Unpair device
        </button>
      )}

      {confirming && (
        <div
          role="alertdialog"
          style={{
            marginTop: 14,
            padding: 10,
            borderRadius: "var(--atunse-radius-sm)",
            border: "1px solid var(--atunse-border)",
            background: "var(--atunse-bg)",
          }}
        >
          <p style={{ margin: "0 0 10px", fontSize: 12 }}>
            Disconnect and remove this device pairing? You will need a new code to reconnect.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setConfirming(false)}
              style={{
                padding: "6px 10px",
                borderRadius: "var(--atunse-radius-sm)",
                border: "1px solid var(--atunse-border)",
                background: "var(--atunse-surface-2)",
                color: "var(--atunse-text)",
                fontSize: 12,
                cursor: "pointer",
              }}
              type="button"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setConfirming(false);
                onUnpair();
              }}
              style={{
                padding: "6px 10px",
                borderRadius: "var(--atunse-radius-sm)",
                border: "none",
                background: "var(--atunse-danger-solid)",
                color: "var(--atunse-on-danger)",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
              type="button"
            >
              Confirm unpair
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
