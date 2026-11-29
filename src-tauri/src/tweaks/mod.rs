pub mod inject;
pub mod journal;
pub mod power;
pub mod registry;
pub mod roblox;
pub mod winproc;

use crate::state::AppState;

pub struct TweakOutcome {
    pub applied: u32,
    pub messages: Vec<String>,
}

pub fn apply_game_tweaks(state: &mut AppState, game_id: &str) -> TweakOutcome {
    let mut messages = Vec::new();
    let mut applied = 0u32;

    let Some(spec) = crate::games::catalog::by_id(game_id) else {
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
        messages.push("Tidak ada tweak aktif".into());
        return TweakOutcome { applied, messages };
    }

    for id in enabled {
        let r: Result<String, String> = match (spec.kind, id) {
            (crate::games::catalog::GameKind::Roblox, "fps") => {
                roblox::apply_fps_cap(state, game_id)
            }
            (crate::games::catalog::GameKind::Roblox, "cpu")
            | (crate::games::catalog::GameKind::Roblox, "gpu")
            | (crate::games::catalog::GameKind::Roblox, "dvr") => {
                registry::apply_roblox_tweaks(state, game_id).map(|n| format!("{n} nilai"))
            }
            (crate::games::catalog::GameKind::Roblox, "power") => power::set_ultimate(state),
            (crate::games::catalog::GameKind::Ff, "reg") => {
                registry::apply_ff_registry(state, game_id).map(|n| format!("{n} nilai"))
            }
            (crate::games::catalog::GameKind::Ff, _) => {
                Err("tweak ini diterapkan saat game berjalan".to_string())
            }
            (crate::games::catalog::GameKind::Generic, "power") => power::set_ultimate(state),
            (crate::games::catalog::GameKind::Generic, "dvr") => {
                let mut n = 0;
                for (root, path, name, val) in registry::DVR_VALUES.iter() {
                    if registry::apply_u32(state, game_id, "dvr", *root, *path, *name, *val).is_ok() {
                        n += 1;
                    }
                }
                Ok(format!("{n} nilai"))
            }
            (_, other) => Ok(format!("{other} akan aktif saat launch")),
        };

        match r {
            Ok(msg) => {
                applied += 1;
                messages.push(msg);
            }
            Err(e) => messages.push(format!("{id}: {e}")),
        }
    }

    state.save_library();
    state.save_journal();
    TweakOutcome { applied, messages }
}

pub fn revert_tweak(state: &mut AppState, game_id: &str, tweak_id: &str) -> Result<String, String> {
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
    let (ok, errs) = registry::restore_entries(&target);
    state.save_journal();
    if errs.is_empty() {
        Ok(format!("{ok} entri dikembalikan"))
    } else {
        Err(errs.join("; "))
    }
}
