use std::path::PathBuf;

use serde_json::Value;
use tauri::{AppHandle, Manager, State};
use std::sync::Mutex;

use crate::elevation;
use crate::games::catalog::{self, GameKind};
use crate::games::detect::{self, DetectedGame, EmulatorInfo};
use crate::games::launch::{self, LaunchResult};
use crate::helpers;
use crate::overlay;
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
pub struct AppInfo {
    pub version: String,
    pub admin: bool,
    pub os: String,
}

#[derive(serde::Serialize)]
pub struct DoctorCheck {
    pub name: String,
    pub ok: bool,
    pub detail: String,
}

#[derive(serde::Serialize)]
pub struct DoctorReport {
    pub ok: bool,
    pub checks: Vec<DoctorCheck>,
}

pub fn init(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let config_dir = app
        .path()
        .app_config_dir()
        .unwrap_or_else(|_| PathBuf::from("."));
    std::fs::create_dir_all(&config_dir)?;

    let bins = helpers::resolve(app);

    let state = app.state::<Mutex<AppState>>();
    let mut guard = state.lock().expect("state lock");
    guard.config_dir = config_dir;
    guard.hook_dll = bins.hook.clone();
    guard.load_library();
    Ok(())
}

fn tweak_list(state: &AppState, game_id: &str) -> Vec<TweakDef> {
    let Some(spec) = catalog::by_id(game_id) else {
        return Vec::new();
    };
    let hook_ok = tweaks::inject::hook_available(state);
    let admin = elevation::is_admin();

    spec.tweaks
        .iter()
        .map(|t| {
            let (available, note) = match t.id {
                "vsync" if !hook_ok => (false, Some("hook DLL tidak ada di bundle".to_string())),
                _ if t.requires_admin && !admin => (
                    true,
                    Some("butuh izin administrator — UAC akan muncul".to_string()),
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
pub fn detect_games(app: AppHandle, state: SharedState<'_>) -> Vec<DetectedGame> {
    let guard = state.lock().expect("state lock");
    let mut games = detect::detect_all(&guard.library);

    if let Ok(extra) = helpers::run_tool(&app, &["detect"]) {
        if let Some(list) = extra.get("games").and_then(Value::as_array) {
            for item in list {
                let Some(path) = item.get("path").and_then(Value::as_str) else {
                    continue;
                };
                if let Some(g) = games.iter_mut().find(|g| {
                    g.installed
                        && g.path.is_none()
                        && path.to_lowercase().contains(&g.name.to_lowercase().replace(' ', ""))
                }) {
                    g.path = Some(path.to_string());
                }
            }
        }
    }
    games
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
pub fn remove_game(app: AppHandle, id: String, state: SharedState<'_>) -> Vec<DetectedGame> {
    let mut guard = state.lock().expect("state lock");
    guard.library.retain(|x| x != &id);
    guard.tweak_state.remove(&id);
    let entries = guard.journal.remove_game(&id);
    let _ = tweaks::registry::restore_entries(&app, &entries);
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
    app: AppHandle,
    game_id: String,
    tweak_id: String,
    enabled: bool,
    state: SharedState<'_>,
) -> Result<Vec<TweakDef>, String> {
    {
        let mut guard = state.lock().expect("state lock");
        if enabled {
            tweaks::apply_one(&app, &mut guard, &game_id, &tweak_id)?;
            guard.set_tweak_on(&game_id, &tweak_id, true);
        } else {
            tweaks::revert_tweak(&app, &mut guard, &game_id, &tweak_id)?;
            guard.set_tweak_on(&game_id, &tweak_id, false);
        }
        guard.save_library();
        guard.save_journal();
    }
    let guard = state.lock().expect("state lock");
    Ok(tweak_list(&guard, &game_id))
}

#[tauri::command]
pub fn launch_game(app: AppHandle, game_id: String, state: SharedState<'_>) -> LaunchResult {
    let mut guard = state.lock().expect("state lock");
    let Some(spec) = catalog::by_id(&game_id) else {
        return LaunchResult {
            ok: false,
            steps: Vec::new(),
            message: format!("game tidak dikenal: {game_id}"),
        };
    };
    launch::launch(&app, spec, &mut guard)
}

#[tauri::command]
pub fn boost_game(
    app: AppHandle,
    game_id: String,
    state: SharedState<'_>,
) -> Result<ActionReport, String> {
    let mut guard = state.lock().expect("state lock");
    let Some(spec) = catalog::by_id(&game_id) else {
        return Ok(ActionReport {
            ok: false,
            applied: 0,
            skipped: 0,
            messages: vec![format!("game tidak dikenal: {game_id}")],
        });
    };
    let total = spec.tweaks.len() as u32;
    for t in spec.tweaks {
        guard.set_tweak_on(&game_id, t.id, true);
    }
    guard.save_library();
    let outcome = tweaks::apply_game_tweaks(&app, &mut guard, &game_id);
    if outcome.applied == 0 {
        if let Some(err) = outcome
            .messages
            .iter()
            .find(|m| m.contains("izin") || m.contains("ELEVATION") || m.contains("hook FPS"))
        {
            return Err(err.clone());
        }
    }
    Ok(ActionReport {
        ok: outcome.applied > 0,
        applied: outcome.applied,
        skipped: total.saturating_sub(outcome.applied),
        messages: outcome.messages,
    })
}

#[tauri::command]
pub fn restore_all(app: AppHandle, state: SharedState<'_>) -> Result<ActionReport, String> {
    let entries = {
        let mut guard = state.lock().expect("state lock");
        guard.journal.take_all()
    };

    if entries.is_empty() {
        return Ok(ActionReport {
            ok: true,
            applied: 0,
            skipped: 0,
            messages: vec!["Tidak ada perubahan yang perlu dikembalikan".into()],
        });
    }

    let (ok, errs) = tweaks::registry::restore_entries(&app, &entries);
    if !errs.is_empty() && ok == 0 {
        return Err(errs.join("; "));
    }

    let mut guard = state.lock().expect("state lock");
    for map in guard.tweak_state.values_mut() {
        for v in map.values_mut() {
            *v = false;
        }
    }
    guard.save_library();
    guard.save_journal();

    Ok(ActionReport {
        ok: errs.is_empty(),
        applied: ok,
        skipped: errs.len() as u32,
        messages: if errs.is_empty() {
            vec![format!("{ok} entri dikembalikan")]
        } else {
            errs
        },
    })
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
pub fn app_info() -> AppInfo {
    AppInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        admin: elevation::is_admin(),
        os: std::env::consts::OS.to_string(),
    }
}

#[tauri::command]
pub fn request_elevation() -> Result<bool, String> {
    elevation::request_elevation()
}

#[tauri::command]
pub fn set_fps_overlay(app: AppHandle, enabled: bool) -> Result<bool, String> {
    overlay::set_enabled(&app, enabled)
}

#[tauri::command]
pub fn diagnostics(app: AppHandle, state: SharedState<'_>) -> DoctorReport {
    let bins = helpers::resolve(&app);
    let mut checks = Vec::new();

    checks.push(DoctorCheck {
        name: "Izin administrator".into(),
        ok: elevation::is_admin(),
        detail: if elevation::is_admin() {
            "aktif".into()
        } else {
            "user biasa".into()
        },
    });
    checks.push(DoctorCheck {
        name: "Hook DLL".into(),
        ok: bins.hook.is_some(),
        detail: bins
            .hook
            .as_ref()
            .map(|p| p.display().to_string())
            .unwrap_or_else(|| "tidak ada".into()),
    });
    checks.push(DoctorCheck {
        name: "Helper izin".into(),
        ok: bins.elevate.is_some(),
        detail: bins
            .elevate
            .as_ref()
            .map(|p| p.display().to_string())
            .unwrap_or_else(|| "tidak ada".into()),
    });
    checks.push(DoctorCheck {
        name: "zltool".into(),
        ok: bins.tool.is_some(),
        detail: bins
            .tool
            .as_ref()
            .map(|p| p.display().to_string())
            .unwrap_or_else(|| "tidak ada".into()),
    });

    if let Ok(v) = helpers::run_tool(&app, &["doctor"]) {
        if let Some(list) = v.get("checks").and_then(Value::as_array) {
            for c in list {
                checks.push(DoctorCheck {
                    name: c
                        .get("name")
                        .and_then(Value::as_str)
                        .unwrap_or("zltool")
                        .to_string(),
                    ok: c.get("ok").and_then(Value::as_bool).unwrap_or(false),
                    detail: c
                        .get("detail")
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .to_string(),
                });
            }
        }
    }

    let guard = state.lock().expect("state lock");
    checks.push(DoctorCheck {
        name: "Library".into(),
        ok: true,
        detail: format!("{} game ditambahkan", guard.library.len()),
    });

    let ok = checks.iter().all(|c| c.ok);
    DoctorReport { ok, checks }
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

#[allow(dead_code)]
fn kind_label(k: GameKind) -> &'static str {
    match k {
        GameKind::Roblox => "native",
        GameKind::Ff => "emulator",
        GameKind::Generic => "boost",
    }
}
