/// Scrub obvious secrets locally before any command output or log leaves the laptop.
pub fn redact_secrets(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for line in input.lines() {
        let lower = line.to_ascii_lowercase();
        let sensitive = lower.contains("password=")
            || lower.contains("api_key=")
            || lower.contains("secret=")
            || lower.contains("vault_key=")
            || lower.contains("bearer ");
        if sensitive {
            if let Some((k, _)) = line.split_once('=') {
                out.push_str(k);
                out.push_str("=[REDACTED]");
            } else {
                out.push_str("[REDACTED_SENSITIVE_LINE]");
            }
        } else {
            out.push_str(line);
        }
        out.push('\n');
    }
    out
}
