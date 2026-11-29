use serde_json::json;
use tauri::AppHandle;

use crate::helpers;
use crate::state::AppState;
use crate::tweaks::journal::JournalEntry;

pub const ULTIMATE: &str = "e9a42b02-d5df-448d-aa00-03f14749eb61";
pub const HIGH_PERF: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";

pub fn set_ultimate(app: &AppHandle, state: &mut AppState, game_id: &str) -> Result<String, String> {
    let res = helpers::elevate(
        app,
        &json!({ "op": "power", "scheme": "ultimate", "gameId": game_id }),
    )?;

    let scheme = res
        .get("data")
        .and_then(|d| d.get("scheme"))
        .and_then(serde_json::Value::as_str)
        .unwrap_or(ULTIMATE)
        .to_string();
    let original = res
        .get("data")
        .and_then(|d| d.get("previous"))
        .and_then(serde_json::Value::as_str)
        .map(str::to_string);

    state.journal.push(JournalEntry {
        game_id: game_id.to_string(),
        tweak_id: "power".into(),
        kind: "power".into(),
        hive: None,
        path: scheme.clone(),
        name: None,
        vtype: None,
        original,
    });

    Ok(format!("Power plan → {scheme}"))
}
