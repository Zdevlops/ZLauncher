<div align="center">

# ZLauncher

**Launcher game yang menyediakan tweaks dan fitur khusus di berbagai game.**

Develop by **@Zdevlops** · MIT License · Tauri + React

Windows: aksen **merah** · Android: aksen **biru**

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

| File | Keterangan |
|---|---|
| [ZLauncher-android.apk](https://github.com/Zdevlops/ZLauncher/releases/latest/download/ZLauncher-android.apk) | APK universal, Android 7.0+ (arm64/arm32/x86_64) |

Versi Android memakai tema **biru** dan membaca game yang benar-benar terinstall
lewat `PackageManager` — bukan daftar hardcoded. Game baru muncul di Add Game
begitu aplikasinya terpasang di perangkat.

Yang bisa dilakukan di Android (tanpa root):

- **Add Game** — daftar aplikasi kategori *Game* + katalog game populer yang terpasang.
- **Launch** — buka game lewat `getLaunchIntentForPackage`.
- **Boost RAM** — tutup proses latar belakang (`KILL_BACKGROUND_PROCESSES`), lapor MB yang dibebaskan.
- **Mode Fokus** — Do Not Disturb saat main (butuh izin akses DND sekali).
- **Force Stop / App Info / Uninstall** per game.
- **Stats asli** — RAM dari `/proc/meminfo`, CPU dari `/proc/stat`, suhu baterai dari `BatteryManager`.

Tweak registry/DLL/FPS 9999 tetap eksklusif Windows dan ditandai jelas di app.

### Tampilan

| Roblox | Free Fire |
|---|---|
| ![](docs/screenshots/01-roblox.png) | ![](docs/screenshots/02-freefire.png) |

| Dashboard | Add Game |
|---|---|
| ![](docs/screenshots/03-dashboard.png) | ![](docs/screenshots/04-add-game.png) |

Android memakai layout yang sama dengan aksen biru:

![](docs/screenshots/05-android-preview.png)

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

### Build APK

```bash
npm ci
npm run build:android                      # hasil di dist-android/ (base relatif)
rm -rf android/app/src/main/assets/www
cp -r dist-android android/app/src/main/assets/www
cd android && gradle assembleRelease       # butuh JDK 17 + Android SDK 34
```

APK keluar di `android/app/build/outputs/apk/release/`. Build otomatis jalan di
GitHub Actions (job `android`) dan ikut terbit di setiap tag `v*`.

> Catatan: repo ini menyertakan keystore rilis publik (`android/keystore/zlauncher.p12`,
> password `zlauncher`) supaya CI bisa menghasilkan APK dengan signature tetap.
> Ini bukan rahasia — jangan pakai untuk aplikasi komersial.

## Cara kerja (Windows)

- **Deteksi** — registry Steam + `libraryfolders.vdf`, `%LOCALAPPDATA%\Roblox\Versions`, dan daftar path emulator umum (Gameloop, BlueStacks, MSI, LDPlayer, MEmu, Nox).
- **Roblox** — mengubah `FramerateCap` di `GlobalBasicSettings_13.xml` (backup dulu), plus IFEO `PerfOptions`, GPU preference, GameDVR, power plan.
- **Free Fire** — menjalankan emulator, menunggu `HD-Player.exe`, lalu set prioritas + timer 0.5ms dan (opsional) inject `ZLauncherHook.dll`.
- **Generic** — power plan + prioritas proses + GameDVR + free RAM.

## Cara kerja (Android)

- **Deteksi** — `queryIntentActivities(MAIN/LAUNCHER)` + `ApplicationInfo.CATEGORY_GAME`,
  digabung dengan katalog paket game populer (`com.roblox.client`, `com.dts.freefireth`, dst).
- **UI** — React yang sama, dibungkus `WebView` native. Aset disajikan lewat
  `https://appassets.androidplatform.net` (bukan `file://`) supaya origin aman dan `localStorage` bekerja.
- **Bridge** — `window.ZLAndroid.call(method, json)` menghubungkan UI ke `PackageManager`,
  `ActivityManager`, dan `NotificationManager`.
- **Aksen** — `html[data-accent="blue"]` menimpa variabel `--acc-rgb` jadi `46 107 255`.

## Privasi

Tidak ada network call, tidak ada telemetry, tidak ada akun. Semua data lokal di folder config aplikasi.

## Status

`0.1.1` — desktop (Tauri) + Android (WebView shell). Deteksi game terinstall, launch, tweak/boost, journal/restore, build & release otomatis.

Roadmap: DXGI `Present` hook untuk uncap VSync penuh, overlay telemetry, profil per-game.

## Lisensi

MIT © Zdevlops
