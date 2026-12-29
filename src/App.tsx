import { useEffect, useState } from "react";
import { StatusBar } from "./components/StatusBar";
import { Wordmark } from "./components/Wordmark";
import { loadDesktopConfig, toGatewayWebSocketUrl, type DesktopConfig } from "./config";
import {
  deriveRelayState,
  emergencyStop,
  getRelayStatus,
  getSystemSnapshot,
  isTauriRuntime,
  type ActivityEntry,
  type CommandRule,
  type PermissionKey,
  type RelayStateName,
  type RelayStatus,
  type SystemSnapshot,
} from "./ipc";
import { ActivityView } from "./views/ActivityView";
import { HomeView } from "./views/HomeView";
import { PairView } from "./views/PairView";
import { PermissionsView } from "./views/PermissionsView";
import { SettingsView } from "./views/SettingsView";

type Tab = "home" | "activity" | "permissions";

const DEFAULT_PERMISSIONS: Record<PermissionKey, boolean> = {
  read_system_logs: false,
  inspect_browser: false,
  read_app_controls: false,
  control_input: false,
  capture_screen: false,
};

const PREVIEW_ACTIVITY: ActivityEntry[] = [
  {
    action_id: "act-101",
    task_title: "Check Node version and disk space",
    wrong: "Routine diagnostic requested",
    changed: "Read-only check (no edits)",
    undoable: false,
    program: "node",
    args: ["-v"],
    exit_code: 0,
    redacted_output: "v22.14.0",
    timestamp: "14:02",
    result: "succeeded",
  },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [desktopConfig, setDesktopConfig] = useState<DesktopConfig | null>(null);
  const [gatewayUrl, setGatewayUrl] = useState("");
  const [permissions, setPermissions] = useState<Record<PermissionKey, boolean>>(DEFAULT_PERMISSIONS);
  const [rules, setRules] = useState<CommandRule[]>([]);
  const [snapshot, setSnapshot] = useState<SystemSnapshot | null>(null);
  const [relay, setRelay] = useState<RelayStatus>({
    connected: false,
    ai_in_control: false,
    emergency_stopped: false,
  });
  const [stopping, setStopping] = useState(false);
  const [stopFailed, setStopFailed] = useState(false);
  const isPreview = !isTauriRuntime();

  useEffect(() => {
    const preventContextMenu = (event: MouseEvent) => event.preventDefault();
    document.addEventListener("contextmenu", preventContextMenu);
    void getSystemSnapshot().then(setSnapshot).catch(() => {});
    void getRelayStatus().then(setRelay).catch(() => {});
    void loadDesktopConfig().then((cfg) => {
      setDesktopConfig(cfg);
      setGatewayUrl(toGatewayWebSocketUrl(cfg.gatewayUrl));
    });
    return () => document.removeEventListener("contextmenu", preventContextMenu);
  }, []);

  const derivedState: RelayStateName = stopping
    ? "stopping"
    : stopFailed
      ? "stop_failed"
      : deriveRelayState(relay);

  async function handleEmergencyStop() {
    setStopping(true);
    setStopFailed(false);
    try {
      const next = await emergencyStop();
      setRelay(next);
    } catch {
      setStopFailed(true);
    } finally {
      setStopping(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          borderBottom: "1px solid var(--atunse-border)",
          background: "var(--atunse-bg)",
        }}
      >
        <Wordmark />
        {deviceId && (
          <button
            aria-label="Device settings"
            onClick={() => setSettingsOpen((prev) => !prev)}
            style={{
              padding: "4px 8px",
              borderRadius: "var(--atunse-radius-sm)",
              border: "1px solid var(--atunse-border)",
              background: settingsOpen ? "var(--atunse-surface-2)" : "transparent",
              color: "var(--atunse-text)",
              fontSize: 12,
              cursor: "pointer",
            }}
            type="button"
          >
            Settings
          </button>
        )}
      </header>

      <StatusBar
        onEmergencyStop={() => void handleEmergencyStop()}
        state={derivedState}
        stopping={stopping}
        summary={
          relay.emergency_stopped
            ? "Stopped — deliberate reset required to reconnect."
            : relay.connected
              ? "Ready for approved tasks from Àtúnṣe."
              : deviceId
                ? `Paired as ${deviceId} · No active task.`
                : "Not paired yet."
        }
      />

      {!deviceId ? (
        <main style={{ flex: 1, padding: 14 }}>
          <PairView
            config={desktopConfig}
            onPaired={(nextDeviceId, nextGatewayUrl) => {
              setDeviceId(nextDeviceId);
              setGatewayUrl(nextGatewayUrl);
            }}
          />
        </main>
      ) : settingsOpen ? (
        <main style={{ flex: 1, padding: 14 }}>
          <SettingsView
            deviceId={deviceId}
            gatewayUrl={gatewayUrl}
            onBack={() => setSettingsOpen(false)}
            onUnpair={() => {
              setDeviceId(null);
              setSettingsOpen(false);
              setRelay({ connected: false, ai_in_control: false, emergency_stopped: false });
            }}
          />
        </main>
      ) : (
        <>
          <nav
            aria-label="Desktop sections"
            style={{
              display: "flex",
              borderBottom: "1px solid var(--atunse-border)",
              background: "var(--atunse-bg)",
            }}
          >
            {(["home", "activity", "permissions"] as Tab[]).map((t) => {
              const active = tab === t;
              return (
                <button
                  aria-current={active ? "page" : undefined}
                  key={t}
                  onClick={() => setTab(t)}
                  style={{
                    flex: 1,
                    padding: "9px 10px",
                    border: "none",
                    borderBottom: active ? "2px solid var(--atunse-accent)" : "2px solid transparent",
                    background: "transparent",
                    color: active ? "var(--atunse-text)" : "var(--atunse-muted)",
                    fontSize: 12,
                    fontWeight: active ? 600 : 500,
                    textTransform: "capitalize",
                    cursor: "pointer",
                  }}
                  type="button"
                >
                  {t}
                </button>
              );
            })}
          </nav>

          <main style={{ flex: 1, padding: 14 }}>
            {tab === "home" && <HomeView isPreview={isPreview} snapshot={snapshot} />}
            {tab === "activity" && (
              <ActivityView entries={isPreview ? PREVIEW_ACTIVITY : []} isPreview={isPreview} />
            )}
            {tab === "permissions" && (
              <PermissionsView
                onAddRule={(rule) => setRules((prev) => [...prev, rule])}
                onRemoveRule={(id) => setRules((prev) => prev.filter((r) => r.id !== id))}
                onTogglePermission={(key, enabled) =>
                  setPermissions((prev) => ({ ...prev, [key]: enabled }))
                }
                permissions={permissions}
                rules={rules}
              />
            )}
          </main>
        </>
      )}
    </div>
  );
}
