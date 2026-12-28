import { useState } from "react";
import type { ActivityEntry, ActivityResult } from "../ipc";

const RESULT_META: Record<ActivityResult, { label: string; color: string }> = {
  succeeded: { label: "succeeded", color: "var(--atunse-success)" },
  failed: { label: "failed", color: "var(--atunse-danger)" },
  denied: { label: "denied", color: "var(--atunse-attention)" },
  cancelled: { label: "cancelled", color: "var(--atunse-muted)" },
  unknown: { label: "unknown", color: "var(--atunse-muted)" },
};

export function ActivityView({
  entries,
  isPreview,
}: {
  entries: ActivityEntry[];
  isPreview: boolean;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (entries.length === 0) {
    return (
      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 14,
          fontSize: 13,
          color: "var(--atunse-muted)",
        }}
      >
        No recorded actions yet. Actions executed on this computer will appear here with redacted output.
      </section>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
          Browser preview — sample activity entries shown.
        </div>
      )}

      {entries.map((entry) => {
        const open = expandedId === entry.action_id;
        const meta = RESULT_META[entry.result];
        return (
          <section
            key={entry.action_id}
            style={{
              border: "1px solid var(--atunse-border)",
              background: "var(--atunse-surface)",
              borderRadius: "var(--atunse-radius-sm)",
              padding: 12,
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 13, color: "var(--atunse-text)" }}>
              Task: {entry.task_title}
            </div>
            <div style={{ marginTop: 4, color: "var(--atunse-muted)", lineHeight: 1.5 }}>
              <div><strong style={{ color: "var(--atunse-text)", fontWeight: 500 }}>Wrong:</strong> {entry.wrong}</div>
              <div><strong style={{ color: "var(--atunse-text)", fontWeight: 500 }}>Changed:</strong> {entry.changed}</div>
              <div>
                <strong style={{ color: "var(--atunse-text)", fontWeight: 500 }}>Undo:</strong>{" "}
                {entry.undoable ? "Can be undone" : "Read-only / not needed"}
              </div>
            </div>

            <button
              aria-expanded={open}
              className="mono"
              onClick={() => setExpandedId(open ? null : entry.action_id)}
              style={{
                marginTop: 8,
                padding: 0,
                border: "none",
                background: "transparent",
                color: "var(--atunse-accent)",
                fontSize: 11,
                cursor: "pointer",
                textAlign: "left",
              }}
              type="button"
            >
              {open ? "▾" : "▸"} {entry.action_id} ·{" "}
              <span style={{ color: meta.color }}>{meta.label}</span> · {entry.timestamp}
            </button>

            {open && (
              <div
                className="mono"
                style={{
                  marginTop: 8,
                  padding: 8,
                  borderRadius: "var(--atunse-radius-sm)",
                  border: "1px solid var(--atunse-border)",
                  background: "var(--atunse-code-bg)",
                  color: "var(--atunse-code-text)",
                  fontSize: 11,
                  lineHeight: 1.5,
                  wordBreak: "break-word",
                }}
              >
                <div>Program: {entry.program}</div>
                <div>Args: {entry.args.join(" ") || "(none)"}</div>
                <div>Exit code: {entry.exit_code === null ? "—" : entry.exit_code}</div>
                <pre
                  style={{
                    margin: "6px 0 0",
                    whiteSpace: "pre-wrap",
                    color: "var(--atunse-code-muted)",
                    fontFamily: "inherit",
                  }}
                >
                  {entry.redacted_output || "(no output)"}
                </pre>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
