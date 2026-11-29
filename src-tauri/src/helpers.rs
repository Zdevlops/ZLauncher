use std::path::{Path, PathBuf};

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

#[derive(Default, Clone)]
pub struct Binaries {
    pub elevate: Option<PathBuf>,
    pub tool: Option<PathBuf>,
    pub hook: Option<PathBuf>,
}

fn candidates(app: &AppHandle, name: &str, sub: &str) -> Vec<PathBuf> {
    let mut out = Vec::new();
    if let Ok(dir) = app.path().resource_dir() {
        out.push(dir.join(sub).join(name));
        out.push(dir.join(name));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            out.push(dir.join(sub).join(name));
            out.push(dir.join(name));
        }
    }
    out
}

fn first_existing(paths: Vec<PathBuf>) -> Option<PathBuf> {
    paths.into_iter().find(|p| p.exists())
}

pub fn resolve(app: &AppHandle) -> Binaries {
    Binaries {
        elevate: first_existing(candidates(app, "ZLauncherElevate.exe", "bin")),
        tool: first_existing(candidates(app, "zltool.exe", "bin")),
        hook: first_existing(candidates(app, "ZLauncherHook.dll", "hook")),
    }
}

#[cfg(windows)]
pub fn hidden_command(program: &Path) -> std::process::Command {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let mut cmd = std::process::Command::new(program);
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

#[cfg(not(windows))]
pub fn hidden_command(program: &Path) -> std::process::Command {
    std::process::Command::new(program)
}

pub fn temp_file(tag: &str) -> PathBuf {
    let base = std::env::temp_dir();
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    base.join(format!("zlauncher-{tag}-{}-{stamp}.json", std::process::id()))
}

pub fn read_json(path: &Path) -> Option<Value> {
    let raw = std::fs::read_to_string(path).ok()?;
    let _ = std::fs::remove_file(path);
    serde_json::from_str(&raw).ok()
}

pub fn run_tool(app: &AppHandle, args: &[&str]) -> Result<Value, String> {
    let bins = resolve(app);
    let tool = bins
        .tool
        .ok_or_else(|| "zltool.exe tidak ditemukan di bundle".to_string())?;
    let out = hidden_command(&tool)
        .args(args)
        .output()
        .map_err(|e| format!("zltool: {e}"))?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    serde_json::from_slice(&out.stdout).map_err(|e| format!("zltool json: {e}"))
}

pub fn elevate(app: &AppHandle, request: &Value) -> Result<Value, String> {
    let bins = resolve(app);
    let exe = bins.elevate.ok_or_else(|| {
        "ELEVATION_REQUIRED|helper izin tidak ada di bundle, jalankan launcher sebagai administrator"
            .to_string()
    })?;

    let req_path = temp_file("req");
    let res_path = temp_file("res");
    std::fs::write(
        &req_path,
        serde_json::to_vec(request).map_err(|e| e.to_string())?,
    )
    .map_err(|e| format!("tulis permintaan: {e}"))?;

    let spawned = launch_privileged(&exe, &req_path, &res_path)?;
    if !spawned {
        let _ = std::fs::remove_file(&req_path);
        return Err("izin administrator dibatalkan".into());
    }

    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(90);
    loop {
        if res_path.exists() {
            let value = read_json(&res_path).ok_or_else(|| "hasil helper tidak terbaca".to_string())?;
            let _ = std::fs::remove_file(&req_path);
            if value.get("ok").and_then(Value::as_bool) != Some(true) {
                let msg = value
                    .get("error")
                    .and_then(Value::as_str)
                    .unwrap_or("helper menolak permintaan");
                return Err(msg.to_string());
            }
            return Ok(value);
        }
        if std::time::Instant::now() > deadline {
            let _ = std::fs::remove_file(&req_path);
            return Err("helper tidak merespons (timeout 90s)".into());
        }
        std::thread::sleep(std::time::Duration::from_millis(120));
    }
}

#[cfg(windows)]
fn launch_privileged(exe: &Path, req: &Path, res: &Path) -> Result<bool, String> {
    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: isize,
            op: *const u16,
            file: *const u16,
            params: *const u16,
            dir: *const u16,
            show: i32,
        ) -> isize;
    }

    let op = wide("runas");
    let file = wide(&exe.display().to_string());
    let params = wide(&format!("\"{}\" \"{}\"", req.display(), res.display()));
    let code = unsafe {
        ShellExecuteW(
            0,
            op.as_ptr(),
            file.as_ptr(),
            params.as_ptr(),
            std::ptr::null(),
            0,
        )
    };
    if code > 32 {
        Ok(true)
    } else if code == 5 || code == 0 || code == 1223 {
        Ok(false)
    } else {
        Err(format!("ShellExecute gagal (kode {code})"))
    }
}

#[cfg(not(windows))]
fn launch_privileged(_exe: &Path, _req: &Path, _res: &Path) -> Result<bool, String> {
    Err("hanya Windows".into())
}

pub fn probe(app: &AppHandle) -> Value {
    match run_tool(app, &["doctor"]) {
        Ok(v) => v,
        Err(e) => json!({ "ok": false, "error": e }),
    }
}
