use std::path::Path;

use serde_json::{json, Value};
use tauri::AppHandle;

use crate::helpers;
use crate::state::AppState;
use crate::tweaks::journal::{Journal, JournalEntry};

pub const DVR_VALUES: &[(&str, &str, &str, u32)] = &[
    (
        "HKCU",
        "Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR",
        "AppCaptureEnabled",
        0,
    ),
    ("HKCU", "System\\GameConfigStore", "GameDVR_Enabled", 0),
    ("HKCU", "System\\GameConfigStore", "GameDVR_FSEBehaviorMode", 2),
    ("HKCU", "System\\GameConfigStore", "GameDVR_HonorUserFSEBehaviorMode", 1),
    (
        "HKCU",
        "System\\GameConfigStore",
        "GameDVR_DXGIHonorFSEWindowsCompatible",
        1,
    ),
    ("HKCU", "Software\\Microsoft\\GameBar", "AutoGameModeEnabled", 1),
    (
        "HKCU",
        "Software\\Microsoft\\GameBar",
        "UseNexusForGameBarEnabled",
        0,
    ),
];

pub const ROBLOX_CPU: (&str, &str, &str, u32) = (
    "HKLM",
    "SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Image File Execution Options\\RobloxPlayerBeta.exe\\PerfOptions",
    "CpuPriorityClass",
    3,
);

pub fn apply_ops(
    app: &AppHandle,
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
    ops: &[(&str, &str, &str, u32)],
) -> Result<u32, String> {
    if ops.is_empty() {
        return Ok(0);
    }
    let entries: Vec<Value> = ops
        .iter()
        .map(|(hive, path, name, value)| {
            json!({
                "hive": hive,
                "path": path,
                "name": name,
                "type": "u32",
                "value": value.to_string(),
            })
        })
        .collect();

    let res = helpers::elevate(
        app,
        &json!({ "op": "apply", "gameId": game_id, "tweakId": tweak_id, "entries": entries }),
    )?;

    let originals = res
        .get("data")
        .and_then(|d| d.get("originals"))
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();

    let mut count = 0;
    for o in originals {
        state.journal.push(JournalEntry {
            game_id: game_id.to_string(),
            tweak_id: tweak_id.to_string(),
            kind: "registry".into(),
            hive: o.get("hive").and_then(Value::as_str).map(str::to_string),
            path: o
                .get("path")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string(),
            name: o.get("name").and_then(Value::as_str).map(str::to_string),
            vtype: Some("u32".into()),
            original: o.get("original").and_then(Value::as_str).map(str::to_string),
        });
        count += 1;
    }
    Ok(count)
}

pub fn restore_entries(app: &AppHandle, entries: &[JournalEntry]) -> (u32, Vec<String>) {
    let mut ok = 0u32;
    let mut errs = Vec::new();

    let mut privileged: Vec<Value> = Vec::new();
    for e in entries.iter().rev() {
        match e.kind.as_str() {
            "registry" | "power" => privileged.push(json!({
                "kind": e.kind,
                "hive": e.hive,
                "path": e.path,
                "name": e.name,
                "type": e.vtype.clone().unwrap_or_else(|| "u32".into()),
                "original": e.original,
            })),
            "file" => match e.original.as_deref() {
                Some(backup) => match std::fs::copy(backup, &e.path) {
                    Ok(_) => ok += 1,
                    Err(err) => errs.push(format!("restore {}: {err}", e.path)),
                },
                None => ok += 1,
            },
            _ => ok += 1,
        }
    }

    if !privileged.is_empty() {
        match helpers::elevate(app, &json!({ "op": "restore", "entries": privileged })) {
            Ok(res) => {
                let restored = res
                    .get("data")
                    .and_then(|d| d.get("restored"))
                    .and_then(Value::as_u64)
                    .unwrap_or(privileged.len() as u64);
                ok += restored as u32;
            }
            Err(err) => errs.push(err),
        }
    }

    (ok, errs)
}

pub fn backup_file(state: &AppState, game_id: &str, tweak_id: &str, target: &Path) -> Option<String> {
    let dir = state.config_dir.join("backup");
    let _ = std::fs::create_dir_all(&dir);
    let name = format!(
        "{}_{}_{}.bak",
        game_id,
        tweak_id,
        target
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("file")
    );
    let dest = dir.join(name);
    std::fs::copy(target, &dest).ok()?;
    Some(dest.display().to_string())
}

pub fn journal_for_game(journal: &mut Journal, game_id: &str) -> Vec<JournalEntry> {
    journal.remove_game(game_id)
}

pub const ROBLOX_GPU: (&str, &str, &str, &str) = (
    "HKCU",
    "Software\\Microsoft\\DirectX\\UserGpuPreferences",
    "DirectXUserGlobalSettings",
    "GpuPreference=2;",
);

pub fn apply_string_ops(
    app: &AppHandle,
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
    ops: &[(&str, &str, &str, &str)],
) -> Result<u32, String> {
    if ops.is_empty() {
        return Ok(0);
    }
    let entries: Vec<Value> = ops
        .iter()
        .map(|(hive, path, name, value)| {
            json!({
                "hive": hive,
                "path": path,
                "name": name,
                "type": "string",
                "value": value,
            })
        })
        .collect();

    let res = helpers::elevate(
        app,
        &json!({ "op": "apply", "gameId": game_id, "tweakId": tweak_id, "entries": entries }),
    )?;

    let originals = res
        .get("data")
        .and_then(|d| d.get("originals"))
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();

    let mut count = 0;
    for o in originals {
        state.journal.push(JournalEntry {
            game_id: game_id.to_string(),
            tweak_id: tweak_id.to_string(),
            kind: "registry".into(),
            hive: o.get("hive").and_then(Value::as_str).map(str::to_string),
            path: o
                .get("path")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string(),
            name: o.get("name").and_then(Value::as_str).map(str::to_string),
            vtype: Some("string".into()),
            original: o.get("original").and_then(Value::as_str).map(str::to_string),
        });
        count += 1;
    }
    Ok(count)
}
