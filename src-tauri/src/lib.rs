pub mod config;
pub mod platform;
pub mod relay;
pub mod security;

#[cfg(target_os = "windows")]
use platform::DEFAULT_ALLOWED_PREFIXES;
use platform::{
    collect_system_snapshot,
    inspect::{diff_visible_elements, InspectionDiff, UiElement},
    SystemSnapshot,
};
use relay::{RelayController, RelayStatus};
use security::idempotency::{CachedActionResult, IdempotencyStore};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Mutex;
use tauri::State;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PairingState {
    pub paired: bool,
    pub device_id: Option<String>,
    pub gateway_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandRule {
    pub id: String,
    pub program: String,
    pub args: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActivityEntry {
    pub action_id: String,
    pub task_title: String,
    pub wrong: String,
    pub changed: String,
    pub undoable: bool,
    pub program: String,
    pub args: Vec<String>,
    pub exit_code: Option<i32>,
    pub redacted_output: String,
    pub timestamp: String,
    pub result: String,
}

pub struct AppState {
    pub relay: RelayController,
    pub idempotency: IdempotencyStore,
    pub pairing: Mutex<PairingState>,
    pub paused: Mutex<bool>,
    pub permissions: Mutex<HashMap<String, bool>>,
    pub command_rules: Mutex<Vec<CommandRule>>,
    pub activity_log: Mutex<Vec<ActivityEntry>>,
    pub approvals: Mutex<HashMap<String, bool>>,
}

impl Default for AppState {
    fn default() -> Self {
        let mut perms = HashMap::new();
        for key in [
            "read_system_logs",
            "inspect_browser",
            "read_app_controls",
            "control_input",
            "capture_screen",
        ] {
            perms.insert(key.to_string(), false);
        }
        Self {
            relay: RelayController::default(),
            idempotency: IdempotencyStore::default(),
            pairing: Mutex::new(PairingState {
                paired: false,
                device_id: None,
                gateway_url: "wss://staging-api.kasuvia.com/v1/desktop/ws".into(),
            }),
            paused: Mutex::new(false),
            permissions: Mutex::new(perms),
            command_rules: Mutex::new(Vec::new()),
            activity_log: Mutex::new(Vec::new()),
            approvals: Mutex::new(HashMap::new()),
        }
    }
}

#[tauri::command]
fn get_system_snapshot() -> SystemSnapshot {
    collect_system_snapshot()
}

#[tauri::command]
fn get_relay_status(state: State<'_, AppState>) -> RelayStatus {
    state.relay.status()
}

#[tauri::command]
fn emergency_stop(state: State<'_, AppState>) -> RelayStatus {
    state.relay.trigger_emergency_stop();
    state.relay.status()
}

#[tauri::command]
fn reset_emergency_stop(state: State<'_, AppState>) -> RelayStatus {
    state.relay.reset_emergency_stop();
    state.relay.status()
}

#[tauri::command]
fn pair_device(
    code: String,
    gateway_url: String,
    state: State<'_, AppState>,
) -> Result<PairingState, String> {
    let trimmed_code = code.trim();
    let trimmed_url = gateway_url.trim();
    if trimmed_code.len() < 4 {
        return Err("Invalid pairing code.".into());
    }
    if !trimmed_url.to_ascii_lowercase().starts_with("wss://") {
        return Err("Gateway URL must start with wss://.".into());
    }
    let device_id = format!("dev-{}", &trimmed_code[..trimmed_code.len().min(6)].to_ascii_lowercase());
    let next = PairingState {
        paired: true,
        device_id: Some(device_id),
        gateway_url: trimmed_url.to_string(),
    };
    if let Ok(mut guard) = state.pairing.lock() {
        *guard = next.clone();
    }
    Ok(next)
}

#[tauri::command]
fn unpair_device(state: State<'_, AppState>) -> PairingState {
    state.relay.trigger_emergency_stop();
    let mut guard = state.pairing.lock().unwrap();
    guard.paired = false;
    guard.device_id = None;
    guard.clone()
}

#[tauri::command]
fn get_pairing_state(state: State<'_, AppState>) -> PairingState {
    state.pairing.lock().unwrap().clone()
}

#[tauri::command]
fn pause_task(state: State<'_, AppState>) -> bool {
    let mut guard = state.paused.lock().unwrap();
    *guard = true;
    true
}

#[tauri::command]
fn resume_task(state: State<'_, AppState>) -> bool {
    let mut guard = state.paused.lock().unwrap();
    *guard = false;
    false
}

#[tauri::command]
fn get_permissions(state: State<'_, AppState>) -> HashMap<String, bool> {
    state.permissions.lock().unwrap().clone()
}

#[tauri::command]
fn set_permission(
    key: String,
    enabled: bool,
    state: State<'_, AppState>,
) -> HashMap<String, bool> {
    let mut guard = state.permissions.lock().unwrap();
    if guard.contains_key(&key) {
        guard.insert(key, enabled);
    }
    guard.clone()
}

#[tauri::command]
fn set_command_rules(
    rules: Vec<CommandRule>,
    state: State<'_, AppState>,
) -> Vec<CommandRule> {
    let mut guard = state.command_rules.lock().unwrap();
    *guard = rules;
    guard.clone()
}

#[tauri::command]
fn get_activity_log(state: State<'_, AppState>) -> Vec<ActivityEntry> {
    state.activity_log.lock().unwrap().clone()
}

#[tauri::command]
fn respond_approval(
    action_id: String,
    approved: bool,
    state: State<'_, AppState>,
) -> bool {
    let mut guard = state.approvals.lock().unwrap();
    guard.insert(action_id, approved);
    approved
}

#[tauri::command]
fn run_local_command(
    action_id: String,
    _command: String,
    state: State<'_, AppState>,
) -> Result<CachedActionResult, String> {
    if state.relay.status().emergency_stopped {
        return Err("Emergency stop is active. Reset before running commands.".into());
    }
    if let Some(cached) = state.idempotency.get(&action_id) {
        return Ok(cached);
    }

    #[cfg(not(target_os = "windows"))]
    return Err("Command runner is currently implemented for Windows only.".into());

    #[cfg(target_os = "windows")]
    {
        use platform::{windows::WindowsAdapter, PlatformAdapter};

        let outcome = WindowsAdapter.run_command(&_command, DEFAULT_ALLOWED_PREFIXES)?;
        let result = CachedActionResult {
            action_id,
            ok: outcome.ok,
            stdout: outcome.stdout,
            stderr: outcome.stderr,
            exit_code: outcome.exit_code,
        };
        state.idempotency.record(result.clone());
        Ok(result)
    }
}

#[tauri::command]
fn compute_ui_diff(
    previous: Vec<UiElement>,
    current: Vec<UiElement>,
    state: State<'_, AppState>,
) -> Result<InspectionDiff, String> {
    if state.relay.status().emergency_stopped {
        return Err("Emergency stop is active.".into());
    }
    Ok(diff_visible_elements(&previous, &current))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_shell::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            get_system_snapshot,
            get_relay_status,
            emergency_stop,
            reset_emergency_stop,
            pair_device,
            unpair_device,
            get_pairing_state,
            pause_task,
            resume_task,
            get_permissions,
            set_permission,
            set_command_rules,
            get_activity_log,
            respond_approval,
            run_local_command,
            compute_ui_diff,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Àtúnṣe Desktop");
}
