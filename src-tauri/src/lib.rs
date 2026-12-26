pub mod config;
pub mod platform;
pub mod relay;
pub mod security;

use platform::{
    collect_system_snapshot,
    inspect::{diff_visible_elements, InspectionDiff, UiElement},
    SystemSnapshot, DEFAULT_ALLOWED_PREFIXES,
};
use relay::{RelayController, RelayStatus};
use security::idempotency::{CachedActionResult, IdempotencyStore};
use tauri::State;

pub struct AppState {
    pub relay: RelayController,
    pub idempotency: IdempotencyStore,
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
fn run_local_command(
    action_id: String,
    command: String,
    state: State<'_, AppState>,
) -> Result<CachedActionResult, String> {
    if state.relay.status().emergency_stopped {
        return Err("Emergency stop is active. Reset before running commands.".into());
    }
    if let Some(cached) = state.idempotency.get(&action_id) {
        return Ok(cached);
    }

    #[cfg(target_os = "windows")]
    let outcome = {
        use platform::{windows::WindowsAdapter, PlatformAdapter};
        WindowsAdapter.run_command(&command, DEFAULT_ALLOWED_PREFIXES)?
    };
    #[cfg(not(target_os = "windows"))]
    let outcome = return Err("Command runner is currently implemented for Windows only.".into());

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
        .manage(AppState {
            relay: RelayController::default(),
            idempotency: IdempotencyStore::default(),
        })
        .invoke_handler(tauri::generate_handler![
            get_system_snapshot,
            get_relay_status,
            emergency_stop,
            run_local_command,
            compute_ui_diff,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Àtúnṣe Desktop");
}
