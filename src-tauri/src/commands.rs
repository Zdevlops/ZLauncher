use std::path::PathBuf;
use std::sync::Mutex;

use tauri::{AppHandle, Manager, State};

use crate::games::catalog::{self, GameKind};
use crate::games::detect::{self, DetectedGame, EmulatorInfo};
use crate::games::launch::{self, LaunchResult};
use crate::state::AppState;
use crate::sysinfo::{self, SystemStats};
use crate::tweaks;

pub type SharedState<'a> = State<'a, Mutex<AppState>>;

#[derive(serde::Serialize)]
pub struct TweakDef {
    pub id: String,
    pub name: String,
    pub desc: String,
    pub value: String,
    pub on: bool,
    pub requires_admin: bool,
    pub available: bool,
    pub note: Option<String>,
}

#[derive(serde::Serialize)]
pub struct ActionReport {
    pub ok: bool,
    pub applied: u32,
    pub skipped: u32,
    pub messages: Vec<String>,
}

#[derive(serde::Serialize)]
pub struct FeatureRow {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub mode: String,
    pub letter: String,
    pub color: String,
    pub features: Vec<String>,
}

#[derive(serde::Serialize)]
pub struct AppInfo {
    pub version: String,
    pub admin: bool,
    pub os: String,
}

pub fn init(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let config_dir = app
        .path()
        .app_config_dir()
        .unwrap_or_else(|_| PathBuf::from("."));
    std::fs::create_dir_all(&config_dir)?;

    let hook_dll = app
        .path()
        .resource_dir()
        .ok()
        .map(|d| d.join("hook").join("ZLauncherHook.dll"))
        .filter(|p| p.exists());

    let state = app.state::<Mutex<AppState>>();
    let mut guard = state.lock().expect("state lock");
    guard.config_dir = config_dir;
    guard.hook_dll = hook_dll;
    guard.load_library();
    Ok(())
}

fn tweak_list(state: &AppState, game_id: &str) -> Vec<TweakDef> {
    let Some(spec) = catalog::by_id(game_id) else {
        return Vec::new();
    };
    let hook_ok = tweaks::inject::hook_available(state);
    spec.tweaks
        .iter()
        .map(|t| {
            let (available, note) = match t.id {
                "vsync" if !hook_ok => (
                    false,
                    Some("hook DLL tidak ada di bundle".to_string()),
                ),
                "cpu" if t.requires_admin && !is_admin() => (
                    true,
                    Some("butuh administrator".to_string()),
                ),
                _ => (true, None),
            };
            TweakDef {
                id: t.id.to_string(),
                name: t.name.to_string(),
                desc: t.desc.to_string(),
                value: t.value.to_string(),
                on: state.tweak_on(game_id, t.id),
                requires_admin: t.requires_admin,
                available,
                note,
            }
        })
        .collect()
}

#[tauri::command]
pub fn detect_games(state: SharedState<'_>) -> Vec<DetectedGame> {
    let guard = state.lock().expect("state lock");
    detect::detect_all(&guard.library)
}

#[tauri::command]
pub fn add_game(id: String, state: SharedState<'_>) -> Vec<DetectedGame> {
    let mut guard = state.lock().expect("state lock");
    if catalog::by_id(&id).is_some() && !guard.is_added(&id) {
        guard.library.push(id.clone());
        guard.save_library();
    }
    detect::detect_all(&guard.library)
}

#[tauri::command]
pub fn remove_game(id: String, state: SharedState<'_>) -> Vec<DetectedGame> {
    let mut guard = state.lock().expect("state lock");
    guard.library.retain(|x| x != &id);
    guard.tweak_state.remove(&id);
    let entries = guard.journal.remove_game(&id);
    let _ = tweaks::registry::restore_entries(&entries);
    guard.save_library();
    guard.save_journal();
    detect::detect_all(&guard.library)
}

#[tauri::command]
pub fn get_tweaks(game_id: String, state: SharedState<'_>) -> Vec<TweakDef> {
    let guard = state.lock().expect("state lock");
    tweak_list(&guard, &game_id)
}

#[tauri::command]
pub fn set_tweak(
    game_id: String,
    tweak_id: String,
    enabled: bool,
    state: SharedState<'_>,
) -> Vec<TweakDef> {
    {
        let mut guard = state.lock().expect("state lock");
        guard.set_tweak_on(&game_id, &tweak_id, enabled);
        guard.save_library();
        if enabled {
            let _ = tweaks::apply_game_tweaks(&mut guard, &game_id);
        } else {
            let _ = tweaks::revert_tweak(&mut guard, &game_id, &tweak_id);
        }
    }
    let guard = state.lock().expect("state lock");
    tweak_list(&guard, &game_id)
}

#[tauri::command]
pub fn launch_game(game_id: String, state: SharedState<'_>) -> LaunchResult {
    let mut guard = state.lock().expect("state lock");
    let Some(spec) = catalog::by_id(&game_id) else {
        return LaunchResult {
            ok: false,
            steps: Vec::new(),
            message: format!("game tidak dikenal: {game_id}"),
        };
    };
    launch::launch(spec, &mut guard)
}

#[tauri::command]
pub fn boost_game(game_id: String, state: SharedState<'_>) -> ActionReport {
    let mut guard = state.lock().expect("state lock");
    let Some(spec) = catalog::by_id(&game_id) else {
        return ActionReport {
            ok: false,
            applied: 0,
            skipped: 0,
            messages: vec![format!("game tidak dikenal: {game_id}")],
        };
    };
    let mut applied = 0u32;
    for t in spec.tweaks {
        if matches!(t.id, "fps" | "vsync" | "multi") {
            continue;
        }
        guard.set_tweak_on(&game_id, t.id, true);
        applied += 1;
    }
    guard.save_library();
    let outcome = tweaks::apply_game_tweaks(&mut guard, &game_id);
    ActionReport {
        ok: outcome.applied > 0,
        applied,
        skipped: 0,
        messages: outcome.messages,
    }
}

#[tauri::command]
pub fn restore_all(state: SharedState<'_>) -> ActionReport {
    let mut guard = state.lock().expect("state lock");
    let entries = guard.journal.take_all();
    let (ok, errs) = tweaks::registry::restore_entries(&entries);
    for map in guard.tweak_state.values_mut() {
        for v in map.values_mut() {
            *v = false;
        }
    }
    guard.save_library();
    guard.save_journal();
    ActionReport {
        ok: errs.is_empty(),
        applied: ok,
        skipped: errs.len() as u32,
        messages: if errs.is_empty() {
            vec![format!("{ok} entri dikembalikan")]
        } else {
            errs
        },
    }
}

#[tauri::command]
pub fn system_stats() -> SystemStats {
    sysinfo::sample()
}

#[tauri::command]
pub fn list_emulators() -> Vec<EmulatorInfo> {
    detect::detect_emulators()
}

#[tauri::command]
pub fn feature_matrix() -> Vec<FeatureRow> {
    catalog::GAMES
        .iter()
        .map(|g| FeatureRow {
            id: g.id.to_string(),
            name: g.name.to_string(),
            platform: g.platform.to_string(),
            mode: g.mode.to_string(),
            letter: g.letter.to_string(),
            color: g.color.to_string(),
            features: g.features.iter().map(|s| s.to_string()).collect(),
        })
        .collect()
}

#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        admin: is_admin(),
        os: std::env::consts::OS.to_string(),
    }
}

#[tauri::command]
pub fn open_url(url: String) -> Result<(), String> {
    if !(url.starts_with("https://") || url.starts_with("http://")) {
        return Err("hanya http/https".into());
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(windows))]
    {
        let _ = url;
        Err("hanya Windows".into())
    }
}

#[cfg(windows)]
fn is_admin() -> bool {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;
    RegKey::predef(HKEY_LOCAL_MACHINE)
        .create_subkey("SOFTWARE\\ZLauncherPrivilegeCheck")
        .map(|_| {
            let _ = RegKey::predef(HKEY_LOCAL_MACHINE).delete_subkey_all("SOFTWARE\\ZLauncherPrivilegeCheck");
            true
        })
        .unwrap_or(false)
}

#[cfg(not(windows))]
fn is_admin() -> bool {
    false
}

#[allow(dead_code)]
fn kind_label(k: GameKind) -> &'static str {
    match k {
        GameKind::Roblox => "native",
        GameKind::Ff => "emulator",
        GameKind::Generic => "boost",
    }
}
