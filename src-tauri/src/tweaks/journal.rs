use std::fs;
use std::path::Path;

use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct JournalEntry {
    pub game_id: String,
    pub tweak_id: String,
    pub kind: String,
    pub hive: Option<String>,
    pub path: String,
    pub name: Option<String>,
    #[serde(default)]
    pub vtype: Option<String>,
    pub original: Option<String>,
}

#[derive(Default, Serialize, Deserialize, Clone, Debug)]
pub struct Journal {
    pub entries: Vec<JournalEntry>,
}

impl Journal {
    pub fn load(path: &Path) -> Self {
        fs::read_to_string(path)
            .ok()
            .and_then(|raw| serde_json::from_str::<Journal>(&raw).ok())
            .unwrap_or_default()
    }

    pub fn save(&self, path: &Path) {
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Ok(raw) = serde_json::to_string_pretty(self) {
            let _ = fs::write(path, raw);
        }
    }

    pub fn push(&mut self, e: JournalEntry) {
        if self
            .entries
            .iter()
            .any(|x| x.game_id == e.game_id && x.tweak_id == e.tweak_id && x.path == e.path)
        {
            return;
        }
        self.entries.push(e);
    }

    pub fn take_all(&mut self) -> Vec<JournalEntry> {
        std::mem::take(&mut self.entries)
    }

    pub fn remove_game(&mut self, game_id: &str) -> Vec<JournalEntry> {
        let (keep, drop): (Vec<_>, Vec<_>) = self
            .entries
            .drain(..)
            .partition(|e| e.game_id != game_id);
        self.entries = keep;
        drop
    }
}
