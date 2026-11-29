use std::path::{Path, PathBuf};

use super::catalog::{GameKind, GameSpec, GAMES};

#[derive(serde::Serialize, Clone)]
pub struct DetectedGame {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub kind: GameKind,
    pub letter: String,
    pub color: String,
    pub path: Option<String>,
    pub installed: bool,
    pub added: bool,
    pub emulator: Option<String>,
}

#[derive(serde::Serialize, Clone)]
pub struct EmulatorInfo {
    pub name: String,
    pub path: Option<String>,
    pub found: bool,
}

pub struct EmulatorSpec {
    pub name: &'static str,
    pub paths: &'static [&'static str],
}

pub static EMULATORS: &[EmulatorSpec] = &[
    EmulatorSpec {
        name: "Gameloop",
        paths: &[
            "C:\\Program Files\\Gameloop\\1.0\\HD-Player.exe",
            "C:\\Program Files\\Gameloop\\1.0\\Gameloop.exe",
            "D:\\Program Files\\Gameloop\\1.0\\HD-Player.exe",
        ],
    },
    EmulatorSpec {
        name: "BlueStacks 5",
        paths: &[
            "C:\\Program Files\\BlueStacks_nxt\\HD-Player.exe",
            "C:\\Program Files\\BlueStacks\\HD-Player.exe",
            "D:\\Program Files\\BlueStacks_nxt\\HD-Player.exe",
        ],
    },
    EmulatorSpec {
        name: "MSI App Player",
        paths: &[
            "C:\\Program Files\\Micro-Star International\\MSI App Player\\HD-Player.exe",
            "C:\\Program Files\\BlueStacks_nxt\\HD-Player.exe",
        ],
    },
    EmulatorSpec {
        name: "LDPlayer",
        paths: &[
            "C:\\LDPlayer\\LDPlayer9\\dnplayer.exe",
            "C:\\LDPlayer\\LDPlayer64\\dnplayer.exe",
            "D:\\LDPlayer\\LDPlayer9\\dnplayer.exe",
        ],
    },
    EmulatorSpec {
        name: "MEmu",
        paths: &[
            "C:\\Program Files\\Microvirt\\MEmu\\MEmu.exe",
            "D:\\Program Files\\Microvirt\\MEmu\\MEmu.exe",
        ],
    },
    EmulatorSpec {
        name: "NoxPlayer",
        paths: &[
            "C:\\Program Files\\Nox\\bin\\Nox.exe",
            "D:\\Program Files\\Nox\\bin\\Nox.exe",
        ],
    },
];

pub fn expand(raw: &str) -> PathBuf {
    let mut out = String::with_capacity(raw.len());
    let bytes = raw.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if let Some(rel) = raw[i + 1..].find('%') {
                let var = &raw[i + 1..i + 1 + rel];
                if let Ok(val) = std::env::var(var) {
                    out.push_str(&val);
                    i = i + rel + 2;
                    continue;
                }
            }
        }
        out.push(raw[i..].chars().next().unwrap_or('%'));
        i += raw[i..].chars().next().map(|c| c.len_utf8()).unwrap_or(1);
    }
    PathBuf::from(out)
}

fn first_existing(paths: &[&str]) -> Option<PathBuf> {
    paths
        .iter()
        .map(|p| expand(p))
        .find(|p| p.exists())
}

pub fn detect_emulators() -> Vec<EmulatorInfo> {
    EMULATORS
        .iter()
        .map(|e| {
            let hit = first_existing(e.paths);
            EmulatorInfo {
                name: e.name.to_string(),
                path: hit.as_ref().map(|p| p.display().to_string()),
                found: hit.is_some(),
            }
        })
        .collect()
}

pub fn first_emulator() -> Option<(String, PathBuf)> {
    for e in EMULATORS {
        if let Some(p) = first_existing(e.paths) {
            return Some((e.name.to_string(), p));
        }
    }
    None
}

fn detect_roblox() -> Option<PathBuf> {
    let base = std::env::var("LOCALAPPDATA").ok()?;
    let versions = Path::new(&base).join("Roblox").join("Versions");
    let rd = std::fs::read_dir(&versions).ok()?;
    let mut best: Option<PathBuf> = None;
    for entry in rd.flatten() {
        let exe = entry.path().join("RobloxPlayerBeta.exe");
        if exe.exists() {
            best = Some(exe);
        }
    }
    best
}

pub fn steam_root() -> Option<PathBuf> {
    #[cfg(windows)]
    {
        use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
        use winreg::RegKey;
        for (hive, key) in [
            (HKEY_CURRENT_USER, "Software\\Valve\\Steam"),
            (HKEY_LOCAL_MACHINE, "SOFTWARE\\WOW6432Node\\Valve\\Steam"),
            (HKEY_LOCAL_MACHINE, "SOFTWARE\\Valve\\Steam"),
        ] {
            if let Ok(k) = RegKey::predef(hive).open_subkey(key) {
                if let Ok(p) = k.get_value::<String, _>("SteamPath") {
                    let pb = PathBuf::from(p);
                    if pb.exists() {
                        return Some(pb);
                    }
                }
                if let Ok(p) = k.get_value::<String, _>("InstallPath") {
                    let pb = PathBuf::from(p);
                    if pb.exists() {
                        return Some(pb);
                    }
                }
            }
        }
    }
    first_existing(&[
        "C:\\Program Files (x86)\\Steam",
        "C:\\Program Files\\Steam",
        "D:\\Steam",
        "D:\\SteamLibrary",
    ])
}

pub fn steam_libraries() -> Vec<PathBuf> {
    let mut out = Vec::new();
    if let Some(root) = steam_root() {
        out.push(root.clone());
        let vdf = root.join("steamapps").join("libraryfolders.vdf");
        if let Ok(raw) = std::fs::read_to_string(vdf) {
            for line in raw.lines() {
                let t = line.trim();
                if !t.starts_with("\"path\"") {
                    continue;
                }
                let parts: Vec<&str> = t.split('"').collect();
                if parts.len() >= 4 {
                    let p = PathBuf::from(parts[3].replace("\\\\", "\\"));
                    if p.exists() {
                        out.push(p);
                    }
                }
            }
        }
    }
    out
}

fn find_in_steam(dirs: &[&str]) -> Option<PathBuf> {
    if dirs.is_empty() {
        return None;
    }
    for lib in steam_libraries() {
        let common = lib.join("steamapps").join("common");
        for d in dirs {
            let p = common.join(d);
            if p.exists() {
                return Some(p);
            }
        }
    }
    None
}

fn find_exe_in_dir(dir: &Path, depth: u8) -> Option<PathBuf> {
    if depth == 0 {
        return None;
    }
    let rd = std::fs::read_dir(dir).ok()?;
    let mut subdirs = Vec::new();
    for entry in rd.flatten() {
        let p = entry.path();
        if p.is_file() {
            if let Some(ext) = p.extension() {
                if ext.eq_ignore_ascii_case("exe") {
                    return Some(p);
                }
            }
        } else if p.is_dir() {
            subdirs.push(p);
        }
    }
    for s in subdirs {
        if let Some(f) = find_exe_in_dir(&s, depth - 1) {
            return Some(f);
        }
    }
    None
}

pub fn resolve_path(spec: &GameSpec) -> Option<PathBuf> {
    match spec.kind {
        GameKind::Roblox => detect_roblox(),
        GameKind::Ff => first_emulator().map(|(_, p)| p),
        GameKind::Generic => {
            if let Some(p) = first_existing(spec.paths) {
                return Some(p);
            }
            find_in_steam(spec.steam_dirs)
                .and_then(|dir| find_exe_in_dir(&dir, 4))
                .or_else(|| find_in_steam(spec.steam_dirs))
        }
    }
}

pub fn detect_all(added: &[String]) -> Vec<DetectedGame> {
    let emu = first_emulator();
    GAMES
        .iter()
        .map(|spec| {
            let path = resolve_path(spec);
            let installed = match spec.kind {
                GameKind::Ff => emu.is_some(),
                _ => path.is_some(),
            };
            DetectedGame {
                id: spec.id.to_string(),
                name: spec.name.to_string(),
                platform: spec.platform.to_string(),
                kind: spec.kind,
                letter: spec.letter.to_string(),
                color: spec.color.to_string(),
                path: path.map(|p| p.display().to_string()),
                installed,
                added: added.iter().any(|a| a == spec.id),
                emulator: if spec.kind == GameKind::Ff {
                    emu.as_ref().map(|(n, _)| n.clone())
                } else {
                    None
                },
            }
        })
        .collect()
}
