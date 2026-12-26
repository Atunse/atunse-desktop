import type { SystemSnapshot } from "../ipc";

export function HomeView({
  snapshot,
  isPreview,
}: {
  snapshot: SystemSnapshot | null;
  isPreview: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {isPreview && (
        <div
          style={{
            fontSize: 11,
            color: "var(--atunse-attention)",
            background: "var(--atunse-attention-bg)",
            border: "1px solid var(--atunse-border)",
            borderRadius: "var(--atunse-radius-sm)",
            padding: "6px 10px",
          }}
        >
          Browser preview — sample hardware data shown. Real checks run inside Tauri.
        </div>
      )}

      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 12,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 12, color: "var(--atunse-muted)", fontWeight: 500 }}>
          Current task
        </h2>
        <p style={{ margin: "6px 0 0", fontSize: 13 }}>No active task. Start a task in the Àtúnṣe web app.</p>
      </section>

      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 12,
          fontSize: 13,
          lineHeight: 1.7,
        }}
      >
        <h2 style={{ margin: "0 0 6px", fontSize: 12, color: "var(--atunse-muted)", fontWeight: 500 }}>
          System snapshot
        </h2>
        {snapshot ? (
          <>
            <div><span style={{ color: "var(--atunse-muted)" }}>Host:</span> {snapshot.host_name}</div>
            <div><span style={{ color: "var(--atunse-muted)" }}>OS:</span> {snapshot.os_name} {snapshot.os_version}</div>
            <div><span style={{ color: "var(--atunse-muted)" }}>CPU:</span> {snapshot.cpu_count} cores</div>
            <div>
              <span style={{ color: "var(--atunse-muted)" }}>RAM:</span>{" "}
              {snapshot.used_memory_mb} / {snapshot.total_memory_mb} MB
            </div>
          </>
        ) : (
          <div style={{ color: "var(--atunse-muted)" }}>Loading device information…</div>
        )}
      </section>
    </div>
  );
}
