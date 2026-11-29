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

| Game | Platform | Mode | Optimize |
|---|---|---|---|
| Roblox | Roblox Client | NATIVE | FPS 9999, PerfOptions, GPU Pref, GameDVR, Power Plan |
| Free Fire | Gameloop / BlueStacks / MSI | EMULATOR | Uncapped VSync (DXGI hook), Timer 0.5ms, Priority, Registry |
| Free Fire MAX | Gameloop / BlueStacks / MSI | EMULATOR | Uncapped VSync (DXGI hook), Timer 0.5ms, Priority |
| Point Blank | Steam / Client | BOOST | Power Plan, CPU Priority, GameDVR, Free RAM |
| Delta Force | Steam | BOOST | Power Plan, CPU Priority, GameDVR |
| Genshin Impact | HoYoverse | BOOST | Power Plan, CPU Priority, Free RAM |

- **Add Game** hanya menampilkan game yang benar-benar terdeteksi terinstall.
- Klik game di sidebar → sidebar memanjang dengan quick-optimize.
- Semua optimize **dicatat dan reversibel** lewat tombol **Restore**.
- **FPS overlay** opsional di kanan atas, diisi dari hook DXGI di dalam proses game.

## Download

| File | Keterangan |
|---|---|
| [ZLauncher_0.2.1_x64-setup.exe](https://github.com/Zdevlops/ZLauncher/releases/download/v0.2.1/ZLauncher_0.2.1_x64-setup.exe) | Installer (NSIS), direkomendasikan |
| [ZLauncher-0.2.1-portable-win64.zip](https://github.com/Zdevlops/ZLauncher/releases/download/v0.2.1/ZLauncher-0.2.1-portable-win64.zip) | Portable lengkap (exe + hook + helper) |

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
python tools/check.py
npm run build
python tools/build.py      # hook C++, helper C#, zltool Go
npx tauri build
```

Butuh Node 20+, Rust stable, Python 3, Go 1.21+, .NET 8 SDK, CMake, dan Visual Studio Build Tools (C++ + Windows SDK).

## Arsitektur

| Lapisan | Bahasa | Tugas |
|---|---|---|
| UI | React + Tailwind + TypeScript | Sidebar, dashboard, halaman game, overlay FPS |
| Core | Rust (Tauri v2) | Deteksi, launch, journal/restore, jendela overlay, IPC |
| Hook | C++ (MSVC) | `IDXGISwapChain::Present` di dalam proses game, shared memory FPS |
| Privileged | C# (.NET 8, NativeAOT) | Tulis registry HKLM/HKCU dan power plan lewat UAC |
| Deteksi | Go | `zltool.exe detect` / `doctor`, tanpa dependency |
| Gate build | Python | Cek versi & kelengkapan, orkestrasi build native |

## Cara kerja (Windows)

- **Deteksi** — registry Steam + `libraryfolders.vdf`, `%LOCALAPPDATA%\Roblox\Versions`, dan daftar path emulator umum (Gameloop, BlueStacks, MSI, LDPlayer, MEmu, Nox).
- **Roblox** — mengubah `FramerateCap` di `GlobalBasicSettings_13.xml` (backup dulu), plus IFEO `PerfOptions`, GPU preference, GameDVR, power plan.
- **Free Fire** — menjalankan emulator, menunggu `HD-Player.exe`, lalu set prioritas + timer 0.5ms dan inject `ZLauncherHook.dll` (hook DXGI untuk FPS dan uncap VSync).
- **Generic** — power plan + prioritas proses + GameDVR + free RAM.
- **Elevasi** — operasi privileged dikirim ke `ZLauncherElevate.exe` (manifest `requireAdministrator`) lewat temp file JSON; UAC muncul hanya saat aksi itu dipilih, dan setiap nilai asli dicatat untuk restore.

## Privasi

Tidak ada network call, tidak ada telemetry, tidak ada akun. Semua data lokal di folder config aplikasi.

## Status

`0.2.1` — desktop (Tauri, repo ini) dan Android (repo terpisah). Deteksi game terinstall,
launch, optimize/boost, journal/restore, overlay FPS, helper elevasi terpisah,
build & release otomatis.

Roadmap: profil per-game, overlay telemetry lengkap (CPU/GPU/RAM), dukungan Vulkan.

## Lisensi

MIT © Zdevlops
