use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RelayConfig {
    pub gateway_wss_url: String,
    pub device_id: Option<String>,
    pub paired: bool,
}

impl Default for RelayConfig {
    fn default() -> Self {
        Self {
            gateway_wss_url: "wss://staging-api.kasuvia.com/v1/desktop/ws".into(),
            device_id: None,
            paired: false,
        }
    }
}
