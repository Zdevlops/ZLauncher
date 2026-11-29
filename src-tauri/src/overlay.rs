use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

use crate::fpsmem;

const LABEL: &str = "fps-overlay";
static READING: AtomicBool = AtomicBool::new(false);

fn place(win: &WebviewWindow) {
    let size = win
        .outer_size()
        .unwrap_or(tauri::PhysicalSize::new(132, 40));
    if let Ok(Some(monitor)) = win.primary_monitor() {
        let msize = monitor.size();
        let mpos = monitor.position();
        let x = mpos.x + msize.width as i32 - size.width as i32 - 24;
        let y = mpos.y + 72;
        let _ = win.set_position(PhysicalPosition::new(x, y));
    }
}

pub fn set_enabled(app: &AppHandle, enabled: bool) -> Result<bool, String> {
    if !enabled {
        if let Some(win) = app.get_webview_window(LABEL) {
            let _ = win.close();
        }
        return Ok(false);
    }

    if let Some(win) = app.get_webview_window(LABEL) {
        let _ = win.show();
        place(&win);
        return Ok(true);
    }

    let win = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("overlay.html".into()))
        .title("ZLauncher FPS")
        .inner_size(132.0, 40.0)
        .decorations(false)
        .transparent(true)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .build()
        .map_err(|e| format!("gagal membuat overlay: {e}"))?;

    let _ = win.set_ignore_cursor_events(true);
    place(&win);
    Ok(true)
}

pub fn start_reader(app: AppHandle) {
    if READING.swap(true, Ordering::SeqCst) {
        return;
    }
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(500));
        let fps = fpsmem::read().map(|(_, f)| f).unwrap_or(0.0);
        let _ = app.emit("fps://tick", fps.round() as i64);
    });
}
