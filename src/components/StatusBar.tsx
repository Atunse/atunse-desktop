import type { RelayStateName } from "../ipc";
import { StatusBadge } from "./StatusBadge";

export function StatusBar({
  state,
  summary,
  stopping,
  onEmergencyStop,
}: {
  state: RelayStateName;
  summary: string;
  stopping: boolean;
  onEmergencyStop: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        padding: "10px 14px",
        borderBottom: "1px solid var(--atunse-border)",
        background: "var(--atunse-surface)",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <StatusBadge state={state} />
        <div
          style={{
            fontSize: 12,
            color: "var(--atunse-muted)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginTop: 2,
          }}
        >
          {summary}
        </div>
      </div>
      <button
        disabled={stopping}
        onClick={onEmergencyStop}
        style={{
          flexShrink: 0,
          padding: "7px 12px",
          borderRadius: "var(--atunse-radius-sm)",
          border: "1px solid #991b1b",
          background: "var(--atunse-danger-solid)",
          color: "var(--atunse-on-danger)",
          fontSize: 12,
          fontWeight: 600,
          cursor: stopping ? "wait" : "pointer",
        }}
        type="button"
      >
        {stopping ? "Stopping…" : "Emergency Stop"}
      </button>
    </div>
  );
}
