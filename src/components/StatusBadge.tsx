import type { RelayStateName } from "../ipc";

const STATE_META: Record<RelayStateName, { label: string; symbol: string; color: string }> = {
  disconnected: { label: "Disconnected", symbol: "○", color: "var(--atunse-muted)" },
  connecting: { label: "Connecting…", symbol: "◌", color: "var(--atunse-info)" },
  connected: { label: "Connected", symbol: "●", color: "var(--atunse-success)" },
  ai_in_control: { label: "AI in control", symbol: "●", color: "var(--atunse-accent)" },
  awaiting_approval: { label: "Awaiting approval", symbol: "▲", color: "var(--atunse-attention)" },
  paused: { label: "Paused", symbol: "❚❚", color: "var(--atunse-attention)" },
  stopping: { label: "Stopping…", symbol: "◌", color: "var(--atunse-danger)" },
  emergency_stopped: { label: "Emergency stopped", symbol: "■", color: "var(--atunse-danger)" },
  stop_failed: { label: "Stop failed", symbol: "▲", color: "var(--atunse-danger)" },
};

export function StatusBadge({ state }: { state: RelayStateName }) {
  const meta = STATE_META[state];
  return (
    <span
      role="status"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 12,
        fontWeight: 500,
        color: meta.color,
      }}
    >
      <span aria-hidden="true">{meta.symbol}</span>
      <span>{meta.label}</span>
    </span>
  );
}
