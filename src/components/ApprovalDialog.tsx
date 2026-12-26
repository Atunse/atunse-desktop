import { useEffect, useState } from "react";
import type { ApprovalRequest } from "../ipc";

export function ApprovalDialog({
  request,
  onApprove,
  onDeny,
}: {
  request: ApprovalRequest;
  onApprove: () => void;
  onDeny: () => void;
}) {
  const [remaining, setRemaining] = useState(request.timeout_seconds);

  useEffect(() => {
    setRemaining(request.timeout_seconds);
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          onDeny();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [request, onDeny]);

  return (
    <div
      aria-labelledby="approval-title"
      aria-modal="true"
      role="dialog"
      style={{
        position: "fixed",
        inset: "auto 12px 12px 12px",
        zIndex: 50,
        border: "1px solid var(--atunse-border)",
        borderRadius: "var(--atunse-radius-sm)",
        background: "var(--atunse-surface)",
        padding: 14,
        boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
      }}
    >
      <h2 id="approval-title" style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
        Approve action
      </h2>
      <p style={{ margin: "6px 0 10px", fontSize: 13, color: "var(--atunse-text)" }}>
        {request.summary}
      </p>
      <div
        className="mono"
        style={{
          fontSize: 11,
          background: "var(--atunse-code-bg)",
          color: "var(--atunse-code-text)",
          border: "1px solid var(--atunse-border)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 8,
          lineHeight: 1.5,
          wordBreak: "break-word",
        }}
      >
        {request.kind === "command" ? (
          <>
            <div>Program: {request.program ?? "—"}</div>
            <div>Args: {(request.args ?? []).join(" ") || "(none)"}</div>
            <div>Folder: {request.working_folder ?? "—"}</div>
          </>
        ) : (
          <>
            <div>Target app: {request.target_app ?? "—"}</div>
            <div>Action: {request.action_label ?? "—"}</div>
          </>
        )}
        <div>
          Risk: {request.risk} · Expires in {remaining}s (expiry = denied)
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
        <button
          autoFocus
          onClick={onDeny}
          style={{
            padding: "7px 12px",
            borderRadius: "var(--atunse-radius-sm)",
            border: "1px solid var(--atunse-border)",
            background: "var(--atunse-surface-2)",
            color: "var(--atunse-text)",
            fontSize: 12,
            fontWeight: 500,
            cursor: "pointer",
          }}
          type="button"
        >
          Deny
        </button>
        <button
          onClick={onApprove}
          style={{
            padding: "7px 12px",
            borderRadius: "var(--atunse-radius-sm)",
            border: "none",
            background: "var(--atunse-accent)",
            color: "var(--atunse-action-text)",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
          type="button"
        >
          Approve command
        </button>
      </div>
    </div>
  );
}
