pub mod commands;
pub mod games;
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
            commands::feature_matrix,
            commands::app_info,
            commands::open_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ZLauncher");
}
