/**
 * Single typed contract for all Tauri IPC commands, events, and errors.
 *
 * Existing Rust commands in src-tauri/src/lib.rs:
 *   - get_system_snapshot
 *   - get_relay_status
 *   - emergency_stop
 *   - run_local_command
 *   - compute_ui_diff
 *
 * Missing Rust commands (typed here, awaiting backend implementation):
 *   - pair_device(code, gateway_url)
 *   - unpair_device()
 *   - get_pairing_state()
 *   - pause_task()
 *   - resume_task()
 *   - reset_emergency_stop()
 *   - get_activity_log()
 *   - get_permissions()
 *   - set_permission(key, enabled)
 *   - set_command_rules(rules)
 *   - respond_approval(action_id, approved)
 */
import { invoke } from "@tauri-apps/api/core";

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type SystemSnapshot = {
  os_name: string;
  os_version: string;
  host_name: string;
  cpu_count: number;
  total_memory_mb: number;
  used_memory_mb: number;
};

export type RelayStateName =
  | "disconnected"
  | "connecting"
  | "connected"
  | "ai_in_control"
  | "awaiting_approval"
  | "paused"
  | "stopping"
  | "emergency_stopped"
  | "stop_failed";

export type RelayStatus = {
  connected: boolean;
  ai_in_control: boolean;
  emergency_stopped: boolean;
};

export type PairingState = {
  paired: boolean;
  device_id: string | null;
  gateway_url: string;
};

export type PermissionKey =
  | "read_system_logs"
  | "inspect_browser"
  | "read_app_controls"
  | "control_input"
  | "capture_screen";

export type CommandRule = {
  id: string;
  program: string;
  args: string[];
};

export type ActivityResult =
  | "succeeded"
  | "failed"
  | "denied"
  | "cancelled"
  | "unknown";

export type ActivityEntry = {
  action_id: string;
  task_title: string;
  wrong: string;
  changed: string;
  undoable: boolean;
  program: string;
  args: string[];
  exit_code: number | null;
  redacted_output: string;
  timestamp: string;
  result: ActivityResult;
};

export type ApprovalRequest = {
  action_id: string;
  summary: string;
  kind: "command" | "ui";
  program?: string;
  args?: string[];
  working_folder?: string;
  target_app?: string;
  action_label?: string;
  risk: "low" | "medium" | "high";
  timeout_seconds: number;
};

export type IpcError = {
  code: string;
  message: string;
};

const PREVIEW_SYSTEM: SystemSnapshot = {
  os_name: "Windows",
  os_version: "11 (Browser preview)",
  host_name: "PREVIEW-LAPTOP",
  cpu_count: 8,
  total_memory_mb: 16384,
  used_memory_mb: 6420,
};

const PREVIEW_RELAY: RelayStatus = {
  connected: false,
  ai_in_control: false,
  emergency_stopped: false,
};

export async function getSystemSnapshot(): Promise<SystemSnapshot> {
  if (!isTauriRuntime()) return PREVIEW_SYSTEM;
  return invoke<SystemSnapshot>("get_system_snapshot");
}

export async function getRelayStatus(): Promise<RelayStatus> {
  if (!isTauriRuntime()) return PREVIEW_RELAY;
  return invoke<RelayStatus>("get_relay_status");
}

export async function emergencyStop(): Promise<RelayStatus> {
  if (!isTauriRuntime()) {
    return { connected: false, ai_in_control: false, emergency_stopped: true };
  }
  return invoke<RelayStatus>("emergency_stop");
}

export function deriveRelayState(status: RelayStatus): RelayStateName {
  if (status.emergency_stopped) return "emergency_stopped";
  if (status.ai_in_control) return "ai_in_control";
  if (status.connected) return "connected";
  return "disconnected";
}
