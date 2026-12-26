import { useEffect, useState } from "react";
import { StatusBar } from "./components/StatusBar";
import { Wordmark } from "./components/Wordmark";
import {
  deriveRelayState,
  emergencyStop,
  getRelayStatus,
  getSystemSnapshot,
  isTauriRuntime,
  type RelayStateName,
  type RelayStatus,
  type SystemSnapshot,
} from "./ipc";
import { HomeView } from "./views/HomeView";

type Tab = "home" | "activity" | "permissions";

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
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
    void getSystemSnapshot().then(setSnapshot).catch(() => {});
    void getRelayStatus().then(setRelay).catch(() => {});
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
              : "No active task."
        }
      />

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
          <p style={{ fontSize: 13, color: "var(--atunse-muted)", margin: 0 }}>
            No recorded actions yet. Activity view ships in Batch 5.
          </p>
        )}
        {tab === "permissions" && (
          <p style={{ fontSize: 13, color: "var(--atunse-muted)", margin: 0 }}>
            All permissions are off by default. Controls ship in Batch 4.
          </p>
        )}
      </main>
    </div>
  );
}
