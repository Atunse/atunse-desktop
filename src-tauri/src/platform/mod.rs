use serde::{Deserialize, Serialize};
use sysinfo::System;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemSnapshot {
    pub os_name: String,
    pub os_version: String,
    pub host_name: String,
    pub cpu_count: usize,
    pub total_memory_mb: u64,
    pub used_memory_mb: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandOutcome {
    pub ok: bool,
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

/// Safe default read-only command prefixes for initial laptop diagnostics.
pub const DEFAULT_ALLOWED_PREFIXES: &[&str] = &[
    "ver",
    "hostname",
    "whoami",
    "systeminfo",
    "ipconfig",
    "node -v",
    "python --version",
    "Get-PSDrive",
    "Get-ComputerInfo",
    "dir",
    "ls",
];

/// Return true if `cmd` is non-empty and matches an allowlisted prefix.
pub fn is_command_allowed(cmd: &str, allowed_prefixes: &[&str]) -> bool {
    let trimmed = cmd.trim();
    if trimmed.is_empty() {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    allowed_prefixes.iter().any(|prefix| {
        let p = prefix.trim().to_ascii_lowercase();
        lower == p || lower.starts_with(&format!("{p} "))
    })
}

/// Cross-platform OS adapter trait. Windows ships first; macOS and Linux
/// implement this same interface without changing the relay or security layers.
pub trait PlatformAdapter: Send + Sync {
    fn system_snapshot(&self) -> SystemSnapshot;
    fn run_command(&self, command: &str, allowed_prefixes: &[&str]) -> Result<CommandOutcome, String>;
}

pub fn collect_system_snapshot() -> SystemSnapshot {
    let mut sys = System::new_all();
    sys.refresh_memory();
    SystemSnapshot {
        os_name: System::name().unwrap_or_else(|| "unknown".into()),
        os_version: System::os_version().unwrap_or_else(|| "unknown".into()),
        host_name: System::host_name().unwrap_or_else(|| "unknown".into()),
        cpu_count: sys.cpus().len(),
        total_memory_mb: sys.total_memory() / (1024 * 1024),
        used_memory_mb: sys.used_memory() / (1024 * 1024),
    }
}

pub mod inspect;

#[cfg(target_os = "windows")]
pub mod windows;
