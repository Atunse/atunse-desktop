import { useState } from "react";
import type { CommandRule, PermissionKey } from "../ipc";

const PERMISSION_ITEMS: { key: PermissionKey; label: string; description: string }[] = [
  {
    key: "read_system_logs",
    label: "Read system info and logs",
    description: "Allows reading OS version, RAM, disk usage, and redacted local logs.",
  },
  {
    key: "inspect_browser",
    label: "Inspect browser pages",
    description: "Allows reading DOM structure, console errors, and network requests.",
  },
  {
    key: "read_app_controls",
    label: "Read app controls",
    description: "Allows reading visible, labeled controls from the accessibility tree.",
  },
  {
    key: "control_input",
    label: "Control mouse and keyboard",
    description: "Allows deterministic clicks, typing, scrolling, and hotkeys.",
  },
  {
    key: "capture_screen",
    label: "Capture parts of the screen",
    description: "Allows cropped screenshot fallback when other inspection tiers fail.",
  },
];

export function PermissionsView({
  permissions,
  onTogglePermission,
  rules,
  onAddRule,
  onRemoveRule,
}: {
  permissions: Record<PermissionKey, boolean>;
  onTogglePermission: (key: PermissionKey, enabled: boolean) => void;
  rules: CommandRule[];
  onAddRule: (rule: CommandRule) => void;
  onRemoveRule: (id: string) => void;
}) {
  const [program, setProgram] = useState("");
  const [argsText, setArgsText] = useState("");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const prog = program.trim();
    if (!prog) return;
    const args = argsText
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    onAddRule({
      id: `rule-${Date.now()}`,
      program: prog,
      args,
    });
    setProgram("");
    setArgsText("");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 12,
        }}
      >
        <h2 style={{ margin: "0 0 8px", fontSize: 12, color: "var(--atunse-muted)", fontWeight: 500 }}>
          Capabilities (all off by default)
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {PERMISSION_ITEMS.map((item) => {
            const enabled = permissions[item.key];
            return (
              <label
                key={item.key}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <input
                  checked={enabled}
                  onChange={(e) => onTogglePermission(item.key, e.target.checked)}
                  style={{ marginTop: 2, accentColor: "var(--atunse-accent)" }}
                  type="checkbox"
                />
                <span>
                  <span style={{ display: "block", fontWeight: 500, color: "var(--atunse-text)" }}>
                    {item.label}
                  </span>
                  <span style={{ display: "block", fontSize: 11, color: "var(--atunse-muted)" }}>
                    {item.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section
        style={{
          border: "1px solid var(--atunse-border)",
          background: "var(--atunse-surface)",
          borderRadius: "var(--atunse-radius-sm)",
          padding: 12,
        }}
      >
        <h2 style={{ margin: "0 0 6px", fontSize: 12, color: "var(--atunse-muted)", fontWeight: 500 }}>
          Command rules (program and exact arguments)
        </h2>
        <p style={{ margin: "0 0 10px", fontSize: 11, color: "var(--atunse-muted)" }}>
          Commands run directly without a shell. Rules match the exact program and argument list.
        </p>

        <form onSubmit={handleAdd} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <input
            aria-label="Program"
            onChange={(e) => setProgram(e.target.value)}
            placeholder="Program (e.g. node)"
            style={{
              flex: "1 1 110px",
              padding: "6px 8px",
              borderRadius: "var(--atunse-radius-sm)",
              border: "1px solid var(--atunse-border)",
              background: "var(--atunse-bg)",
              color: "var(--atunse-text)",
              fontSize: 12,
            }}
            type="text"
            value={program}
          />
          <input
            aria-label="Allowed arguments"
            onChange={(e) => setArgsText(e.target.value)}
            placeholder="Args (e.g. -v)"
            style={{
              flex: "1 1 110px",
              padding: "6px 8px",
              borderRadius: "var(--atunse-radius-sm)",
              border: "1px solid var(--atunse-border)",
              background: "var(--atunse-bg)",
              color: "var(--atunse-text)",
              fontSize: 12,
            }}
            type="text"
            value={argsText}
          />
          <button
            disabled={!program.trim()}
            style={{
              padding: "6px 12px",
              borderRadius: "var(--atunse-radius-sm)",
              border: "none",
              background: "var(--atunse-accent)",
              color: "var(--atunse-action-text)",
              fontSize: 12,
              fontWeight: 600,
              cursor: program.trim() ? "pointer" : "not-allowed",
              opacity: program.trim() ? 1 : 0.6,
            }}
            type="submit"
          >
            Add
          </button>
        </form>

        {rules.length === 0 ? (
          <p style={{ margin: "10px 0 0", fontSize: 12, color: "var(--atunse-muted)" }}>
            No command rules configured yet.
          </p>
        ) : (
          <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
            {rules.map((rule) => (
              <li
                key={rule.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "6px 8px",
                  borderRadius: "var(--atunse-radius-sm)",
                  border: "1px solid var(--atunse-border)",
                  background: "var(--atunse-bg)",
                  fontSize: 12,
                }}
              >
                <span className="mono" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {rule.program} {rule.args.join(" ")}
                </span>
                <button
                  onClick={() => onRemoveRule(rule.id)}
                  style={{
                    flexShrink: 0,
                    padding: "2px 6px",
                    borderRadius: "var(--atunse-radius-sm)",
                    border: "1px solid var(--atunse-border)",
                    background: "var(--atunse-surface-2)",
                    color: "var(--atunse-muted)",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                  type="button"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
