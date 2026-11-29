<div align="center">

# ZLauncher

**Launcher game yang menyediakan tweaks dan fitur khusus di berbagai game.**

Develop by **@Zdevlops** · MIT License · Tauri + React

</div>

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

Ambil installer terbaru di halaman [Releases](../../releases).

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

## Cara kerja

- **Deteksi** — registry Steam + `libraryfolders.vdf`, `%LOCALAPPDATA%\Roblox\Versions`, dan daftar path emulator umum (Gameloop, BlueStacks, MSI, LDPlayer, MEmu, Nox).
- **Roblox** — mengubah `FramerateCap` di `GlobalBasicSettings_13.xml` (backup dulu), plus IFEO `PerfOptions`, GPU preference, GameDVR, power plan.
- **Free Fire** — menjalankan emulator, menunggu `HD-Player.exe`, lalu set prioritas + timer 0.5ms dan (opsional) inject `ZLauncherHook.dll`.
- **Generic** — power plan + prioritas proses + GameDVR + free RAM.

## Privasi

Tidak ada network call, tidak ada telemetry, tidak ada akun. Semua data lokal di folder config aplikasi.

## Status

`0.1.0` — fondasi: deteksi, launch, tweak, journal/restore, build & release otomatis.

Roadmap: DXGI `Present` hook untuk uncap VSync penuh, overlay telemetry, profil per-game.

## Lisensi

MIT © Zdevlops
