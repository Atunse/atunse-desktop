use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CachedActionResult {
    pub action_id: String,
    pub ok: bool,
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

/// Thread-safe action_id cache ensuring reconnects never blindly repeat
/// an already-executed command on the user's computer.
#[derive(Clone, Default)]
pub struct IdempotencyStore {
    inner: Arc<Mutex<HashMap<String, CachedActionResult>>>,
}

impl IdempotencyStore {
    pub fn get(&self, action_id: &str) -> Option<CachedActionResult> {
        self.inner.lock().ok()?.get(action_id).cloned()
    }

    pub fn record(&self, result: CachedActionResult) {
        if let Ok(mut guard) = self.inner.lock() {
            guard.insert(result.action_id.clone(), result);
        }
    }
}
