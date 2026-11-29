use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

use crate::tweaks::journal::Journal;

#[derive(Default)]
pub struct AppState {
    pub config_dir: PathBuf,
    pub library: Vec<String>,
    pub tweak_state: HashMap<String, HashMap<String, bool>>,
    pub journal: Journal,
    pub hook_dll: Option<PathBuf>,
}

impl AppState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn library_file(&self) -> PathBuf {
        self.config_dir.join("library.json")
    }

    pub fn load_library(&mut self) {
        let p = self.library_file();
        if let Ok(raw) = fs::read_to_string(&p) {
            if let Ok(v) = serde_json::from_str::<Vec<String>>(&raw) {
                self.library = v;
            }
        }
        let tp = self.config_dir.join("tweaks.json");
        if let Ok(raw) = fs::read_to_string(&tp) {
            if let Ok(v) = serde_json::from_str::<HashMap<String, HashMap<String, bool>>>(&raw) {
                self.tweak_state = v;
            }
        }
        self.journal = Journal::load(&self.config_dir.join("journal.json"));
    }

    pub fn save_library(&self) {
        let _ = fs::create_dir_all(&self.config_dir);
        if let Ok(raw) = serde_json::to_string_pretty(&self.library) {
            let _ = fs::write(self.library_file(), raw);
        }
        if let Ok(raw) = serde_json::to_string_pretty(&self.tweak_state) {
            let _ = fs::write(self.config_dir.join("tweaks.json"), raw);
        }
    }

    pub fn save_journal(&self) {
        self.journal.save(&self.config_dir.join("journal.json"));
    }

    pub fn is_added(&self, id: &str) -> bool {
        self.library.iter().any(|x| x == id)
    }

    pub fn tweak_on(&self, game: &str, tweak: &str) -> bool {
        self.tweak_state
            .get(game)
            .and_then(|m| m.get(tweak))
            .copied()
            .unwrap_or(false)
    }

    pub fn set_tweak_on(&mut self, game: &str, tweak: &str, on: bool) {
        self.tweak_state
            .entry(game.to_string())
            .or_default()
            .insert(tweak.to_string(), on);
    }
}
