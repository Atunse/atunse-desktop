import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type SystemSnapshot = {
  os_name: string;
  os_version: string;
  host_name: string;
  cpu_count: number;
  total_memory_mb: number;
  used_memory_mb: number;
};

type RelayStatus = {
  connected: boolean;
  ai_in_control: boolean;
  emergency_stopped: boolean;
};

export default function App() {
  const [sys, setSys] = useState<SystemSnapshot | null>(null);
  const [status, setStatus] = useState<RelayStatus>({
    connected: false,
    ai_in_control: false,
    emergency_stopped: false,
  });

  useEffect(() => {
    void invoke<SystemSnapshot>("get_system_snapshot").then(setSys).catch(() => {});
    void invoke<RelayStatus>("get_relay_status").then(setStatus).catch(() => {});
  }, []);

  async function handleStop() {
    const next = await invoke<RelayStatus>("emergency_stop");
    setStatus(next);
  }

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <h1 style={{ margin: 0, fontSize: 20 }}>Àtúnṣe Desktop</h1>
      <p style={{ color: "#666", fontSize: 13 }}>
        {status.connected ? "Connected to Àtúnṣe relay" : "Disconnected (waiting to pair)"}
        {status.ai_in_control ? " · AI in control" : ""}
      </p>

      {sys && (
        <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, marginTop: 16, fontSize: 13 }}>
          <div><strong>Host:</strong> {sys.host_name}</div>
          <div><strong>OS:</strong> {sys.os_name} {sys.os_version}</div>
          <div><strong>CPU:</strong> {sys.cpu_count} cores</div>
          <div><strong>RAM:</strong> {sys.used_memory_mb} / {sys.total_memory_mb} MB</div>
        </section>
      )}

      <button
        onClick={handleStop}
        style={{
          marginTop: 16,
          padding: "8px 16px",
          borderRadius: 6,
          border: "none",
          background: "#dc2626",
          color: "#fff",
          fontWeight: 600,
          cursor: "pointer",
        }}
        type="button"
      >
        Emergency Stop
      </button>
    </main>
  );
}
