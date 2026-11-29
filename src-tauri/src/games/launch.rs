use std::process::Command;
use std::time::{Duration, Instant};

use tauri::AppHandle;

use super::catalog::{GameKind, GameSpec};
use super::detect;
use crate::state::AppState;
use crate::tweaks;

#[derive(serde::Serialize)]
pub struct LaunchResult {
    pub ok: bool,
    pub steps: Vec<String>,
    pub message: String,
}

fn spawn_detached(exe: &std::path::Path) -> Result<(), String> {
    let dir = exe.parent().map(|p| p.to_path_buf());
    let mut cmd = Command::new(exe);
    if let Some(d) = dir {
        cmd.current_dir(d);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        cmd.creation_flags(CREATE_NEW_PROCESS_GROUP);
    }
    cmd.spawn()
        .map(|_| ())
        .map_err(|e| format!("Gagal menjalankan {}: {e}", exe.display()))
}

fn attach_hook(state: &AppState, pid: u32, steps: &mut Vec<String>) {
    if !tweaks::inject::hook_available(state) {
        steps.push("Hook FPS tidak ada di bundle".into());
        return;
    }
    match tweaks::inject::inject(state, pid) {
        Ok(msg) => steps.push(msg),
        Err(e) => steps.push(format!("Hook FPS dilewati: {e}")),
    }
}

pub fn launch(app: &AppHandle, spec: &'static GameSpec, state: &mut AppState) -> LaunchResult {
    let mut steps: Vec<String> = Vec::new();

    let path = match detect::resolve_path(spec) {
        Some(p) => p,
        None => {
            return LaunchResult {
                ok: false,
                steps,
                message: format!("{} belum terinstall atau path tidak ditemukan.", spec.name),
            };
        }
    };

    match spec.kind {
        GameKind::Roblox => {
            steps.push("Deteksi client Roblox".into());
            if state.tweak_on(spec.id, "fps") {
                steps.push("Backup GlobalBasicSettings".into());
                match tweaks::roblox::apply_fps_cap(state, spec.id) {
                    Ok(v) => steps.push(format!("FramerateCap → {v}")),
                    Err(e) => steps.push(format!("FPS cap dilewati: {e}")),
                }
            }
            steps.push("Jalankan RobloxPlayerBeta".into());
            if let Err(e) = spawn_detached(&path) {
                return LaunchResult { ok: false, steps, message: e };
            }
            steps.push("Set prioritas CPU".into());
            let pid = tweaks::winproc::wait_for_pid("RobloxPlayerBeta.exe", 6000);
            if let Some(pid) = pid {
                let _ = tweaks::winproc::set_priority(pid, 0x0000_8000);
                steps.push(format!("Prioritas di-set (pid {pid})"));
                attach_hook(state, pid, &mut steps);
            }
            steps.push("Siap".into());
            LaunchResult {
                ok: true,
                steps,
                message: format!("{} berjalan", spec.name),
            }
        }
        GameKind::Ff => {
            steps.push("Deteksi emulator".into());
            if let Err(e) = spawn_detached(&path) {
                return LaunchResult { ok: false, steps, message: e };
            }
            steps.push("Jalankan emulator".into());

            let pid = tweaks::winproc::wait_for_pid("HD-Player.exe", 25_000);
            let Some(pid) = pid else {
                steps.push("HD-Player.exe belum muncul".into());
                return LaunchResult {
                    ok: false,
                    steps,
                    message: "Emulator lambat start. Optimize proses tersedia setelah game dibuka."
                        .into(),
                };
            };
            steps.push(format!("HD-Player.exe terdeteksi (pid {pid})"));

            if state.tweak_on(spec.id, "prio") {
                match tweaks::winproc::set_priority(pid, 0x0000_8000) {
                    Ok(_) => steps.push("Prioritas → Above normal".into()),
                    Err(e) => steps.push(format!("Prioritas dilewati: {e}")),
                }
            }
            if state.tweak_on(spec.id, "timer") {
                match tweaks::winproc::set_timer_resolution(5000) {
                    Ok(_) => steps.push("Timer 0.5ms aktif".into()),
                    Err(e) => steps.push(format!("Timer dilewati: {e}")),
                }
            }
            if state.tweak_on(spec.id, "reg") {
                match tweaks::registry::apply_ops(app, state, spec.id, "reg", tweaks::registry::DVR_VALUES)
                {
                    Ok(n) => steps.push(format!("{n} registry optimize diterapkan")),
                    Err(e) => steps.push(format!("Registry dilewati: {e}")),
                }
            }
            attach_hook(state, pid, &mut steps);
            steps.push("Siap".into());
            LaunchResult {
                ok: true,
                steps,
                message: format!("{} berjalan", spec.name),
            }
        }
        GameKind::Generic => {
            steps.push("Deteksi proses".into());
            if state.tweak_on(spec.id, "power") {
                match tweaks::power::set_ultimate(app, state, spec.id) {
                    Ok(s) => steps.push(s),
                    Err(e) => steps.push(format!("Power plan dilewati: {e}")),
                }
            }
            steps.push("Jalankan game".into());
            if let Err(e) = spawn_detached(&path) {
                return LaunchResult { ok: false, steps, message: e };
            }
            if state.tweak_on(spec.id, "cpu") {
                if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
                    let pid = tweaks::winproc::wait_for_pid(name, 8000);
                    if let Some(pid) = pid {
                        let _ = tweaks::winproc::set_priority(pid, 0x0000_0080);
                        steps.push("Prioritas → High".into());
                        attach_hook(state, pid, &mut steps);
                    }
                }
            }
            steps.push("Boost aktif".into());
            LaunchResult {
                ok: true,
                steps,
                message: format!("{} berjalan", spec.name),
            }
        }
    }
}

pub fn wait_briefly(ms: u64) {
    let start = Instant::now();
    while start.elapsed() < Duration::from_millis(ms) {
        std::thread::sleep(Duration::from_millis(50));
    }
}
