use std::path::PathBuf;

use crate::state::AppState;
use crate::tweaks::journal::JournalEntry;
use crate::tweaks::registry::backup_file;

pub fn settings_path() -> Option<PathBuf> {
    let base = std::env::var("LOCALAPPDATA").ok()?;
    let p = PathBuf::from(base)
        .join("Roblox")
        .join("GlobalBasicSettings_13.xml");
    if p.exists() {
        Some(p)
    } else {
        None
    }
}

fn replace_value(xml: &str, key: &str, value: &str) -> Option<String> {
    let needle = format!("name=\"{key}\"");
    let idx = xml.find(&needle)?;
    let open = xml[idx..].find('>')? + idx;
    let close = xml[open..].find('<')? + open;
    let mut out = String::with_capacity(xml.len() + 8);
    out.push_str(&xml[..open + 1]);
    out.push_str(value);
    out.push_str(&xml[close..]);
    Some(out)
}

pub fn apply_fps_cap(state: &mut AppState, game_id: &str) -> Result<String, String> {
    let path = settings_path().ok_or_else(|| "GlobalBasicSettings_13.xml tidak ditemukan".to_string())?;
    let raw = std::fs::read_to_string(&path).map_err(|e| format!("baca settings: {e}"))?;

    let already = state
        .journal
        .entries
        .iter()
        .any(|e| e.game_id == game_id && e.tweak_id == "fps");

    if !already {
        let backup = backup_file(state, game_id, "fps", &path);
        state.journal.push(JournalEntry {
            game_id: game_id.to_string(),
            tweak_id: "fps".into(),
            kind: "file".into(),
            hive: None,
            path: path.display().to_string(),
            name: None,
            vtype: None,
            original: backup,
        });
    }

    let patched = replace_value(&raw, "FramerateCap", "9999")
        .ok_or_else(|| "tag FramerateCap tidak ditemukan".to_string())?;

    let tmp = path.with_extension("xml.tmp");
    std::fs::write(&tmp, patched.as_bytes()).map_err(|e| format!("tulis tmp: {e}"))?;
    std::fs::rename(&tmp, &path).map_err(|e| format!("rename: {e}"))?;

    Ok("9999".into())
}
