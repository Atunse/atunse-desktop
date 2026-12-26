use std::process::Command;

use crate::security::redaction::redact_secrets;

use super::{collect_system_snapshot, is_command_allowed, CommandOutcome, PlatformAdapter, SystemSnapshot};

pub struct WindowsAdapter;

impl PlatformAdapter for WindowsAdapter {
    fn system_snapshot(&self) -> SystemSnapshot {
        collect_system_snapshot()
    }

    fn run_command(&self, command: &str, allowed_prefixes: &[&str]) -> Result<CommandOutcome, String> {
        if !is_command_allowed(command, allowed_prefixes) {
            return Err(format!("Blocked command (not in local allowlist): {}", command.trim()));
        }
        let output = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", command.trim()])
            .output()
            .map_err(|e| format!("Failed to spawn PowerShell: {e}"))?;

        let raw_stdout = String::from_utf8_lossy(&output.stdout);
        let raw_stderr = String::from_utf8_lossy(&output.stderr);
        let exit_code = output.status.code().unwrap_or(-1);

        Ok(CommandOutcome {
            ok: output.status.success(),
            stdout: redact_secrets(&raw_stdout),
            stderr: redact_secrets(&raw_stderr),
            exit_code,
        })
    }
}
