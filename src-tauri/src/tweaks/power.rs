use std::process::Command;

use crate::state::AppState;
use crate::tweaks::journal::JournalEntry;

pub const ULTIMATE: &str = "e9a42b02-d5df-448d-aa00-03f14749eb61";
pub const HIGH_PERF: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";

#[cfg(windows)]
fn powercfg(args: &[&str]) -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let out = Command::new("powercfg")
        .args(args)
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| format!("powercfg: {e}"))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).to_string())
    } else {
        Err(String::from_utf8_lossy(&out.stderr).trim().to_string())
    }
}

#[cfg(not(windows))]
fn powercfg(_args: &[&str]) -> Result<String, String> {
    Err("powercfg hanya tersedia di Windows".into())
}

pub fn current_guid() -> Option<String> {
    let out = powercfg(&["/getactivescheme"]).ok()?;
    let start = out.find('(')?;
    let end = out[start..].find(')')? + start;
    Some(out[start + 1..end].trim().to_string())
}

pub fn set_ultimate(state: &mut AppState) -> Result<String, String> {
    let original = current_guid();
    if let Err(first) = powercfg(&["/setactive", ULTIMATE]) {
        powercfg(&["/setactive", HIGH_PERF]).map_err(|e| format!("{first} / {e}"))?;
        state.journal.push(JournalEntry {
            game_id: "global".into(),
            tweak_id: "power".into(),
            kind: "power".into(),
            hive: None,
            path: HIGH_PERF.into(),
            name: None,
            original,
        });
        return Ok("Power plan → High Performance".into());
    }
    state.journal.push(JournalEntry {
        game_id: "global".into(),
        tweak_id: "power".into(),
        kind: "power".into(),
        hive: None,
        path: ULTIMATE.into(),
        name: None,
        original,
    });
    Ok("Power plan → Ultimate Performance".into())
}

pub fn restore(entry: &JournalEntry) -> Result<(), String> {
    match entry.original.as_deref() {
        Some(guid) if !guid.is_empty() => powercfg(&["/setactive", guid]).map(|_| ()),
        _ => powercfg(&["/setactive", HIGH_PERF]).map(|_| ()),
    }
}
