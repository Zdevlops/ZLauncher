pub mod inject;
pub mod journal;
pub mod power;
pub mod registry;
pub mod roblox;
pub mod winproc;

use tauri::AppHandle;

use crate::games::catalog::{self, GameKind};
use crate::state::AppState;

pub struct TweakOutcome {
    pub applied: u32,
    pub messages: Vec<String>,
}

pub fn apply_one(
    app: &AppHandle,
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
) -> Result<String, String> {
    let spec = catalog::by_id(game_id)
        .ok_or_else(|| format!("game tidak dikenal: {game_id}"))?;
    if !spec.tweaks.iter().any(|t| t.id == tweak_id) {
        return Err(format!("optimize tidak dikenal: {tweak_id}"));
    }

    match (spec.kind, tweak_id) {
        (GameKind::Roblox, "fps") => roblox::apply_fps_cap(state, game_id),
        (GameKind::Roblox, "cpu") => registry::apply_ops(
            app,
            state,
            game_id,
            "cpu",
            &[registry::ROBLOX_CPU],
        )
        .map(|n| format!("{n} nilai registry")),
        (GameKind::Roblox, "gpu") => registry::apply_string_ops(
            app,
            state,
            game_id,
            "gpu",
            &[registry::ROBLOX_GPU],
        )
        .map(|n| format!("{n} nilai registry")),
        (GameKind::Roblox, "dvr") | (GameKind::Generic, "dvr") => {
            registry::apply_ops(app, state, game_id, "dvr", registry::DVR_VALUES)
                .map(|n| format!("{n} nilai GameDVR"))
        }
        (GameKind::Ff, "reg") => {
            registry::apply_ops(app, state, game_id, "reg", registry::DVR_VALUES)
                .map(|n| format!("{n} nilai registry"))
        }
        (GameKind::Roblox, "power") | (GameKind::Generic, "power") => {
            power::set_ultimate(app, state, game_id)
        }
        (GameKind::Ff, "vsync") => {
            if crate::fpsmem::set_uncap(true) {
                Ok("SyncInterval dipaksa 0".into())
            } else {
                Err("hook FPS belum aktif — jalankan game dulu".into())
            }
        }
        (GameKind::Ff, _) => Ok("diterapkan saat game berjalan".into()),
        (GameKind::Generic, "cpu") | (GameKind::Generic, "ram") => {
            Ok("diterapkan saat launch".into())
        }
        (_, other) => Ok(format!("{other} diterapkan saat launch")),
    }
}

pub fn apply_game_tweaks(app: &AppHandle, state: &mut AppState, game_id: &str) -> TweakOutcome {
    let mut messages = Vec::new();
    let mut applied = 0u32;

    let Some(spec) = catalog::by_id(game_id) else {
        return TweakOutcome {
            applied: 0,
            messages: vec![format!("game tidak dikenal: {game_id}")],
        };
    };

    let enabled: Vec<&str> = spec
        .tweaks
        .iter()
        .filter(|t| state.tweak_on(game_id, t.id))
        .map(|t| t.id)
        .collect();

    if enabled.is_empty() {
        return TweakOutcome {
            applied: 0,
            messages: vec!["Tidak ada optimize aktif".into()],
        };
    }

    for id in enabled {
        match apply_one(app, state, game_id, id) {
            Ok(msg) => {
                applied += 1;
                messages.push(msg);
            }
            Err(e) => {
                state.set_tweak_on(game_id, id, false);
                messages.push(format!("{id}: {e}"));
            }
        }
    }

    state.save_library();
    state.save_journal();
    TweakOutcome { applied, messages }
}

pub fn revert_tweak(
    app: &AppHandle,
    state: &mut AppState,
    game_id: &str,
    tweak_id: &str,
) -> Result<String, String> {
    if tweak_id == "vsync" {
        crate::fpsmem::set_uncap(false);
        return Ok("VSync kembali normal".into());
    }

    let mut keep = Vec::new();
    let mut target = Vec::new();
    for e in state.journal.entries.drain(..) {
        if e.game_id == game_id && e.tweak_id == tweak_id {
            target.push(e);
        } else {
            keep.push(e);
        }
    }
    state.journal.entries = keep;

    let (ok, errs) = registry::restore_entries(app, &target);
    state.save_journal();
    if errs.is_empty() {
        Ok(format!("{ok} entri dikembalikan"))
    } else {
        Err(errs.join("; "))
    }
}
