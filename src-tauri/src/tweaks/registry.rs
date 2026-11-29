use std::path::Path;

use crate::state::AppState;
use crate::tweaks::journal::{Journal, JournalEntry};

#[cfg(windows)]
use winreg::enums::*;
#[cfg(windows)]
use winreg::RegKey;

pub const DVR_VALUES: &[(&str, &str, &str, u32)] = &[
    (
        "HKCU",
        "Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR",
        "AppCaptureEnabled",
        0,
    ),
    (
        "HKCU",
        "System\\GameConfigStore",
        "GameDVR_Enabled",
        0,
    ),
    (
        "HKCU",
        "System\\GameConfigStore",
        "GameDVR_FSEBehaviorMode",
        2,
    ),
    (
        "HKCU",
        "System\\GameConfigStore",
        "GameDVR_HonorUserFSEBehaviorMode",
        1,
    ),
    (
        "HKCU",
        "System\\GameConfigStore",
        "GameDVR_DXGIHonorFSEWindowsCompatible",
        1,
    ),
    (
        "HKCU",
        "Software\\Microsoft\\GameBar",
        "AutoGameModeEnabled",
        1,
    ),
    (
        "HKCU",
        "Software\\Microsoft\\GameBar",
        "UseNexusForGameBarEnabled",
        0,
    ),
];

#[cfg(windows)]
fn hive(name: &str) -> Option<RegKey> {
    match name {
        "HKCU" => Some(RegKey::predef(HKEY_CURRENT_USER)),
        "HKLM" => Some(RegKey::predef(HKEY_LOCAL_MACHINE)),
        _ => None,
    }
}

#[cfg(not(windows))]
fn hive(_name: &str) -> Option<()> {
    None
}

#[cfg(windows)]
fn read_raw(root: &str, path: &str, name: &str) -> Option<String> {
    let h = hive(root)?;
    let key = h.open_subkey(path).ok()?;
    if let Ok(v) = key.get_value::<u32, _>(name) {
        return Some(v.to_string());
    }
    if let Ok(v) = key.get_value::<String, _>(name) {
        return Some(v);
    }
    None
}

#[cfg(windows)]
fn write_u32(root: &str, path: &str, name: &str, value: u32) -> Result<(), String> {
    let h = hive(root).ok_or_else(|| format!("hive tidak dikenal: {root}"))?;
    let (key, _) = h
        .create_subkey(path)
        .map_err(|e| format!("buat key {path}: {e}"))?;
    key.set_value(name, &value)
        .map_err(|e| format!("tulis {path}\\{name}: {e}"))
}

#[cfg(windows)]
fn write_string(root: &str, path: &str, name: &str, value: &str) -> Result<(), String> {
    let h = hive(root).ok_or_else(|| format!("hive tidak dikenal: {root}"))?;
    let (key, _) = h
        .create_subkey(path)
        .map_err(|e| format!("buat key {path}: {e}"))?;
    key.set_value(name, &value.to_string())
        .map_err(|e| format!("tulis {path}\\{name}: {e}"))
}

#[cfg(windows)]
fn delete_value(root: &str, path: &str, name: &str) -> Result<(), String> {
    let h = hive(root).ok_or_else(|| format!("hive tidak dikenal: {root}"))?;
    let key = h.open_subkey_with_flags(path, KEY_SET_VALUE | KEY_QUERY_VALUE);
    match key {
        Ok(k) => {
            let _ = k.delete_value(name);
            Ok(())
        }
        Err(_) => Ok(()),
    }
}

pub fn apply_u32(
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
    root: &str,
    path: &str,
    name: &str,
    value: u32,
) -> Result<(), String> {
    #[cfg(windows)]
    {
        let original = read_raw(root, path, name);
        write_u32(root, path, name, value)?;
        state.journal.push(JournalEntry {
            game_id: game_id.to_string(),
            tweak_id: tweak_id.to_string(),
            kind: "registry".into(),
            hive: Some(root.to_string()),
            path: path.to_string(),
            name: Some(name.to_string()),
            original,
        });
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = (state, game_id, tweak_id, root, path, name, value);
        Err("registry hanya tersedia di Windows".into())
    }
}

pub fn apply_string(
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
    root: &str,
    path: &str,
    name: &str,
    value: &str,
) -> Result<(), String> {
    #[cfg(windows)]
    {
        let original = read_raw(root, path, name);
        write_string(root, path, name, value)?;
        state.journal.push(JournalEntry {
            game_id: game_id.to_string(),
            tweak_id: tweak_id.to_string(),
            kind: "registry".into(),
            hive: Some(root.to_string()),
            path: path.to_string(),
            name: Some(name.to_string()),
            original,
        });
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = (state, game_id, tweak_id, root, path, name, value);
        Err("registry hanya tersedia di Windows".into())
    }
}

pub fn apply_roblox_tweaks(state: &mut AppState, game_id: &str) -> Result<u32, String> {
    let mut n = 0u32;

    apply_u32(
        state,
        game_id,
        "cpu",
        "HKLM",
        "SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Image File Execution Options\\RobloxPlayerBeta.exe\\PerfOptions",
        "CpuPriorityClass",
        3,
    )?;
    n += 1;

    apply_string(
        state,
        game_id,
        "gpu",
        "HKCU",
        "Software\\Microsoft\\DirectX\\UserGpuPreferences",
        "DirectXUserGlobalSettings",
        "GpuPreference=2;",
    )?;
    n += 1;

    if state.tweak_on(game_id, "dvr") {
        for (root, path, name, val) in DVR_VALUES.iter() {
            let _ = apply_u32(state, game_id, "dvr", *root, *path, *name, *val);
            n += 1;
        }
    }
    Ok(n)
}

pub fn apply_ff_registry(state: &mut AppState, game_id: &str) -> Result<u32, String> {
    let mut n = 0u32;
    for (root, path, name, val) in DVR_VALUES.iter() {
        let _ = apply_u32(state, game_id, "reg", *root, *path, *name, *val);
        n += 1;
    }
    Ok(n)
}

pub fn restore_entries(entries: &[JournalEntry]) -> (u32, Vec<String>) {
    let mut ok = 0;
    let mut errs = Vec::new();
    for e in entries.iter().rev() {
        let r = restore_one(e);
        match r {
            Ok(_) => ok += 1,
            Err(msg) => errs.push(msg),
        }
    }
    (ok, errs)
}

pub fn restore_one(e: &JournalEntry) -> Result<(), String> {
    match e.kind.as_str() {
        "registry" => {
            #[cfg(windows)]
            {
                let (Some(root), Some(name)) = (e.hive.as_deref(), e.name.as_deref()) else {
                    return Err("entri registry tidak lengkap".into());
                };
                match e.original.as_deref() {
                    Some(orig) => {
                        if let Ok(v) = orig.parse::<u32>() {
                            write_u32(root, &e.path, name, v)
                        } else {
                            write_string(root, &e.path, name, orig)
                        }
                    }
                    None => delete_value(root, &e.path, name),
                }
            }
            #[cfg(not(windows))]
            {
                let _ = e;
                Ok(())
            }
        }
        "file" => {
            if let Some(backup) = e.original.as_deref() {
                std::fs::copy(backup, &e.path)
                    .map(|_| ())
                    .map_err(|err| format!("restore {}: {err}", e.path))
            } else {
                Ok(())
            }
        }
        "power" => crate::tweaks::power::restore(e),
        _ => Ok(()),
    }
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
