use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RelayStatus {
    pub connected: bool,
    pub ai_in_control: bool,
    pub emergency_stopped: bool,
}

/// Manages outbound WSS state and the global Emergency Stop kill switch.
#[derive(Clone, Default)]
pub struct RelayController {
    connected: Arc<AtomicBool>,
    ai_in_control: Arc<AtomicBool>,
    emergency_stopped: Arc<AtomicBool>,
}

impl RelayController {
    pub fn status(&self) -> RelayStatus {
        RelayStatus {
            connected: self.connected.load(Ordering::SeqCst),
            ai_in_control: self.ai_in_control.load(Ordering::SeqCst),
            emergency_stopped: self.emergency_stopped.load(Ordering::SeqCst),
        }
    }

    pub fn trigger_emergency_stop(&self) {
        self.emergency_stopped.store(true, Ordering::SeqCst);
        self.ai_in_control.store(false, Ordering::SeqCst);
        self.connected.store(false, Ordering::SeqCst);
    }

    pub fn reset_emergency_stop(&self) {
        self.emergency_stopped.store(false, Ordering::SeqCst);
    }
}
