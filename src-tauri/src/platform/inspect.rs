use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A single visible, relevant UI element from accessibility tree (UIA/AX/AT-SPI)
/// or browser DOM inspection.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct UiElement {
    pub id: String,
    pub role: String,
    pub name: String,
    pub value: Option<String>,
    pub visible: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InspectionDiff {
    pub added: Vec<UiElement>,
    pub changed: Vec<UiElement>,
    pub removed_ids: Vec<String>,
}

/// Filter to visible, labeled elements and compute only what changed since the
/// previous snapshot to minimize tokens and bandwidth on slow connections.
pub fn diff_visible_elements(previous: &[UiElement], current: &[UiElement]) -> InspectionDiff {
    let prev_map: HashMap<&str, &UiElement> = previous
        .iter()
        .filter(|e| e.visible && !e.name.trim().is_empty())
        .map(|e| (e.id.as_str(), e))
        .collect();

    let curr_visible: Vec<&UiElement> = current
        .iter()
        .filter(|e| e.visible && !e.name.trim().is_empty())
        .collect();

    let mut added = Vec::new();
    let mut changed = Vec::new();
    let mut curr_ids = std::collections::HashSet::with_capacity(curr_visible.len());

    for elem in curr_visible {
        curr_ids.insert(elem.id.as_str());
        match prev_map.get(elem.id.as_str()) {
            None => added.push(elem.clone()),
            Some(old) if *old != elem => changed.push(elem.clone()),
            Some(_) => {}
        }
    }

    let removed_ids = prev_map
        .keys()
        .filter(|id| !curr_ids.contains(**id))
        .map(|id| (*id).to_string())
        .collect();

    InspectionDiff {
        added,
        changed,
        removed_ids,
    }
}
