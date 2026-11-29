pub mod commands;
pub mod elevation;
pub mod fpsmem;
pub mod games;
pub mod helpers;
pub mod overlay;
pub mod state;
pub mod sysinfo;
pub mod tweaks;

use std::sync::Mutex;

use state::AppState;

pub fn run() {
    let app_state = AppState::new();

    tauri::Builder::default()
        .manage(Mutex::new(app_state))
        .setup(|app| {
            commands::init(app.handle())?;
            overlay::start_reader(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::detect_games,
            commands::add_game,
            commands::remove_game,
            commands::get_tweaks,
            commands::set_tweak,
            commands::launch_game,
            commands::boost_game,
            commands::restore_all,
            commands::system_stats,
            commands::list_emulators,
            commands::app_info,
            commands::request_elevation,
            commands::set_fps_overlay,
            commands::diagnostics,
            commands::open_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ZLauncher");
}
