use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GameKind {
    Roblox,
    Ff,
    Generic,
}

pub struct TweakSpec {
    pub id: &'static str,
    pub name: &'static str,
    pub desc: &'static str,
    pub value: &'static str,
    pub requires_admin: bool,
}

pub struct GameSpec {
    pub id: &'static str,
    pub name: &'static str,
    pub platform: &'static str,
    pub kind: GameKind,
    pub letter: &'static str,
    pub color: &'static str,
    pub mode: &'static str,
    pub features: &'static [&'static str],
    pub steam_dirs: &'static [&'static str],
    pub paths: &'static [&'static str],
    pub tweaks: &'static [TweakSpec],
}

static ROBLOX_TWEAKS: &[TweakSpec] = &[
    TweakSpec {
        id: "fps",
        name: "FPS Unlock",
        desc: "FramerateCap di GlobalBasicSettings_13.xml",
        value: "9999",
        requires_admin: false,
    },
    TweakSpec {
        id: "cpu",
        name: "CPU Priority",
        desc: "IFEO PerfOptions · CpuPriorityClass",
        value: "Class 3",
        requires_admin: true,
    },
    TweakSpec {
        id: "gpu",
        name: "GPU Preference",
        desc: "Paksa GPU diskrit lewat UserGpuPreferences",
        value: "High perf",
        requires_admin: false,
    },
    TweakSpec {
        id: "dvr",
        name: "GameDVR Off",
        desc: "Matikan Game Bar & perekaman background",
        value: "Off",
        requires_admin: false,
    },
    TweakSpec {
        id: "power",
        name: "Power Plan",
        desc: "High Performance saat game jalan",
        value: "High perf",
        requires_admin: true,
    },
];

static FF_TWEAKS: &[TweakSpec] = &[
    TweakSpec {
        id: "vsync",
        name: "Uncapped VSync",
        desc: "Inject hook · SyncInterval = 0 pada Present",
        value: "SyncInterval 0",
        requires_admin: false,
    },
    TweakSpec {
        id: "timer",
        name: "Timer 0.5ms",
        desc: "NtSetTimerResolution saat proses jalan",
        value: "0.5 ms",
        requires_admin: false,
    },
    TweakSpec {
        id: "prio",
        name: "Process Priority",
        desc: "ABOVE_NORMAL_PRIORITY_CLASS",
        value: "Above normal",
        requires_admin: false,
    },
    TweakSpec {
        id: "reg",
        name: "Registry Tweaks",
        desc: "GameDVR / FSE / Game Mode",
        value: "7 keys",
        requires_admin: false,
    },
];

static FFMAX_TWEAKS: &[TweakSpec] = &[
    TweakSpec {
        id: "vsync",
        name: "Uncapped VSync",
        desc: "Inject hook · SyncInterval = 0 pada Present",
        value: "SyncInterval 0",
        requires_admin: false,
    },
    TweakSpec {
        id: "timer",
        name: "Timer 0.5ms",
        desc: "NtSetTimerResolution saat proses jalan",
        value: "0.5 ms",
        requires_admin: false,
    },
    TweakSpec {
        id: "prio",
        name: "Process Priority",
        desc: "ABOVE_NORMAL_PRIORITY_CLASS",
        value: "Above normal",
        requires_admin: false,
    },
];

static GENERIC_TWEAKS: &[TweakSpec] = &[
    TweakSpec {
        id: "power",
        name: "Power Plan Ultimate",
        desc: "Plan performa tertinggi",
        value: "Ultimate",
        requires_admin: true,
    },
    TweakSpec {
        id: "cpu",
        name: "CPU Priority",
        desc: "Prioritas proses tinggi saat launch",
        value: "High",
        requires_admin: false,
    },
    TweakSpec {
        id: "dvr",
        name: "GameDVR Off",
        desc: "Matikan perekaman background",
        value: "Off",
        requires_admin: false,
    },
    TweakSpec {
        id: "ram",
        name: "Free RAM",
        desc: "Bersihkan working set saat launch",
        value: "On launch",
        requires_admin: false,
    },
];

pub static GAMES: &[GameSpec] = &[
    GameSpec {
        id: "roblox",
        name: "Roblox",
        platform: "Roblox Client",
        kind: GameKind::Roblox,
        letter: "RB",
        color: "#E5322D",
        mode: "NATIVE",
        features: &["FPS 9999", "PerfOptions", "GPU Pref", "GameDVR", "Power Plan"],
        steam_dirs: &[],
        paths: &[],
        tweaks: ROBLOX_TWEAKS,
    },
    GameSpec {
        id: "freefire",
        name: "Free Fire",
        platform: "Gameloop / BlueStacks / MSI",
        kind: GameKind::Ff,
        letter: "FF",
        color: "#FF6A00",
        mode: "EMULATOR",
        features: &["Uncapped VSync", "Timer 0.5ms", "Priority", "Registry"],
        steam_dirs: &[],
        paths: &[],
        tweaks: FF_TWEAKS,
    },
    GameSpec {
        id: "ffmax",
        name: "Free Fire MAX",
        platform: "Gameloop / BlueStacks / MSI",
        kind: GameKind::Ff,
        letter: "MX",
        color: "#FFB000",
        mode: "EMULATOR",
        features: &["Uncapped VSync", "Timer 0.5ms", "Priority"],
        steam_dirs: &[],
        paths: &[],
        tweaks: FFMAX_TWEAKS,
    },
    GameSpec {
        id: "pointblank",
        name: "Point Blank",
        platform: "Steam / Client",
        kind: GameKind::Generic,
        letter: "PB",
        color: "#3E7BFA",
        mode: "BOOST",
        features: &["Power Plan", "CPU Priority", "GameDVR", "Free RAM"],
        steam_dirs: &["PointBlank", "Point Blank"],
        paths: &[
            "%PROGRAMFILES(X86)%\\PointBlank\\PointBlank.exe",
            "C:\\Games\\PointBlank\\PointBlank.exe",
            "D:\\Games\\PointBlank\\PointBlank.exe",
        ],
        tweaks: GENERIC_TWEAKS,
    },
    GameSpec {
        id: "deltaforce",
        name: "Delta Force",
        platform: "Steam",
        kind: GameKind::Generic,
        letter: "DF",
        color: "#9B8B6E",
        mode: "BOOST",
        features: &["Power Plan", "CPU Priority", "GameDVR"],
        steam_dirs: &["Delta Force", "DeltaForce"],
        paths: &[],
        tweaks: GENERIC_TWEAKS,
    },
    GameSpec {
        id: "genshin",
        name: "Genshin Impact",
        platform: "HoYoverse",
        kind: GameKind::Generic,
        letter: "GI",
        color: "#6FA8DC",
        mode: "BOOST",
        features: &["Power Plan", "CPU Priority", "Free RAM"],
        steam_dirs: &[],
        paths: &[
            "%PROGRAMFILES%\\Genshin Impact\\GenshinImpact.exe",
            "C:\\Program Files\\Genshin Impact\\GenshinImpact.exe",
        ],
        tweaks: GENERIC_TWEAKS,
    },
    GameSpec {
        id: "cs2",
        name: "Counter-Strike 2",
        platform: "Steam",
        kind: GameKind::Generic,
        letter: "CS",
        color: "#F0A020",
        mode: "BOOST",
        features: &["Power Plan", "CPU Priority", "GameDVR"],
        steam_dirs: &["Counter-Strike Global Offensive"],
        paths: &[],
        tweaks: GENERIC_TWEAKS,
    },
    GameSpec {
        id: "valorant",
        name: "VALORANT",
        platform: "Riot Client",
        kind: GameKind::Generic,
        letter: "VL",
        color: "#FF4655",
        mode: "BOOST",
        features: &["Power Plan", "CPU Priority"],
        steam_dirs: &[],
        paths: &["C:\\Riot Games\\VALORANT\\live\\ShooterGame\\Binaries\\Win64\\VALORANT.exe"],
        tweaks: GENERIC_TWEAKS,
    },
];

pub fn by_id(id: &str) -> Option<&'static GameSpec> {
    GAMES.iter().find(|g| g.id == id)
}
