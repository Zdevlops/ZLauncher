<div align="center">

# ZLauncher

**Launcher game yang menyediakan tweaks dan fitur khusus di berbagai game.**

Develop by **@Zdevlops** · MIT License · Tauri + React

Windows: aksen **merah** · Android: repo terpisah — [ZLauncher-Android](https://github.com/Zdevlops/ZLauncher-Android)

</div>

---

![ZLauncher — Roblox](docs/screenshots/01-roblox.png)

---

## Fitur

| Game | Platform | Mode | Fitur khusus |
|---|---|---|---|
| Roblox | Roblox Client | NATIVE | FPS 9999, PerfOptions, GPU Pref, GameDVR, Power Plan |
| Free Fire | Gameloop / BlueStacks / MSI | EMULATOR | Inject hook, Timer 0.5ms, Priority, Registry |
| Free Fire MAX | Gameloop / BlueStacks / MSI | EMULATOR | Inject hook, Timer 0.5ms, Priority |
| Point Blank | Steam / Client | BOOST | Power Plan, CPU Priority, GameDVR, Free RAM |
| Delta Force | Steam | BOOST | Power Plan, CPU Priority, GameDVR |
| Genshin Impact | HoYoverse | BOOST | Power Plan, CPU Priority, Free RAM |

- **Add Game** hanya menampilkan game yang benar-benar terdeteksi terinstall.
- Klik game di sidebar → sidebar memanjang dengan quick-tweaks.
- Semua tweak **dicatat dan reversibel** lewat tombol **Restore**.

## Download

| File | Keterangan |
|---|---|
| [ZLauncher_0.1.1_x64-setup.exe](https://github.com/Zdevlops/ZLauncher/releases/download/v0.1.1/ZLauncher_0.1.1_x64-setup.exe) | Installer (NSIS), direkomendasikan |
| [ZLauncher-portable.exe](https://github.com/Zdevlops/ZLauncher/releases/download/v0.1.1/ZLauncher-portable.exe) | Portable, tanpa instalasi |
| [ZLauncherHook.dll](https://github.com/Zdevlops/ZLauncher/releases/download/v0.1.1/ZLauncherHook.dll) | Payload hook (sudah ikut di installer) |

Semua rilis: [Releases](../../releases). Windows 10/11 x64.

### Android

Versi Android punya **repo sendiri**: [Zdevlops/ZLauncher-Android](https://github.com/Zdevlops/ZLauncher-Android).

| File | Keterangan |
|---|---|
| [ZLauncher-android.apk](https://github.com/Zdevlops/ZLauncher-Android/releases/latest/download/ZLauncher-android.apk) | APK universal, Android 7.0+ |

Repo ini hanya berisi versi Windows (Tauri, hook DLL, tweak registry).

### Tampilan

| Roblox | Free Fire |
|---|---|
| ![](docs/screenshots/01-roblox.png) | ![](docs/screenshots/02-freefire.png) |

| Dashboard | Add Game |
|---|---|
| ![](docs/screenshots/03-dashboard.png) | ![](docs/screenshots/04-add-game.png) |

## Build sendiri

```bash
npm ci
npm run build
cd hook && cargo build --release && cd ..
mkdir -p src-tauri/hook
cp hook/target/release/ZLauncherHook.dll src-tauri/hook/
npx tauri build
```

Butuh Node 20+, Rust stable, dan Visual Studio Build Tools (C++).

## Cara kerja (Windows)

- **Deteksi** — registry Steam + `libraryfolders.vdf`, `%LOCALAPPDATA%\Roblox\Versions`, dan daftar path emulator umum (Gameloop, BlueStacks, MSI, LDPlayer, MEmu, Nox).
- **Roblox** — mengubah `FramerateCap` di `GlobalBasicSettings_13.xml` (backup dulu), plus IFEO `PerfOptions`, GPU preference, GameDVR, power plan.
- **Free Fire** — menjalankan emulator, menunggu `HD-Player.exe`, lalu set prioritas + timer 0.5ms dan (opsional) inject `ZLauncherHook.dll`.
- **Generic** — power plan + prioritas proses + GameDVR + free RAM.

## Privasi

Tidak ada network call, tidak ada telemetry, tidak ada akun. Semua data lokal di folder config aplikasi.

## Status

`0.1.2` — desktop (Tauri, repo ini) dan Android (repo terpisah). Deteksi game terinstall,
launch, tweak/boost, journal/restore, build & release otomatis.

Roadmap: DXGI `Present` hook untuk uncap VSync penuh, overlay telemetry, profil per-game.

## Lisensi

MIT © Zdevlops
