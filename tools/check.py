#!/usr/bin/env python3
"""Gate versi dan kelengkapan berkas sebelum build.

Dijalankan di CI sebelum kompilasi. Gagal cepat kalau versi tidak sinkron
atau komponen native yang wajib tidak ada.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED = [
    "package.json",
    "src-tauri/Cargo.toml",
    "src-tauri/tauri.conf.json",
    "hook/CMakeLists.txt",
    "hook/src/hook.cpp",
    "elevate/ZLauncherElevate.csproj",
    "elevate/Program.cs",
    "elevate/app.manifest",
    "tool/go.mod",
    "tool/main.go",
]


def fail(message: str) -> None:
    print(f"gagal: {message}")
    sys.exit(1)


def read_json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        fail(f"{path.relative_to(ROOT)} tidak ada")
    except json.JSONDecodeError as exc:
        fail(f"{path.relative_to(ROOT)} bukan JSON valid: {exc}")


def cargo_version(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    match = re.search(r'^\s*version\s*=\s*"([^"]+)"', text, re.MULTILINE)
    if not match:
        fail(f"{path.relative_to(ROOT)} tidak punya field version")
    return match.group(1)


def gradle_version(path: Path) -> str | None:
    if not path.exists():
        return None
    text = path.read_text(encoding="utf-8")
    match = re.search(r'versionName\s*=\s*"([^"]+)"', text)
    return match.group(1) if match else None


def main() -> None:
    missing = [name for name in REQUIRED if not (ROOT / name).exists()]
    if missing:
        fail("berkas wajib hilang: " + ", ".join(missing))

    package = read_json(ROOT / "package.json")
    tauri = read_json(ROOT / "src-tauri" / "tauri.conf.json")

    versions = {
        "package.json": package.get("version", ""),
        "src-tauri/tauri.conf.json": tauri.get("version", ""),
        "src-tauri/Cargo.toml": cargo_version(ROOT / "src-tauri" / "Cargo.toml"),
    }

    android = gradle_version(ROOT / "android" / "app" / "build.gradle.kts")
    if android:
        versions["android/app/build.gradle.kts"] = android

    unique = sorted(set(versions.values()))
    if len(unique) != 1 or not unique[0]:
        print("versi tidak sinkron:")
        for name, value in versions.items():
            print(f"  {name}: {value or '(kosong)'}")
        sys.exit(1)

    version = unique[0]
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        fail(f"versi '{version}' bukan semver x.y.z")

    resources = tauri.get("bundle", {}).get("resources", [])
    for needed in ("hook/*", "bin/*"):
        if needed not in resources:
            fail(f"tauri.conf.json bundle.resources belum memuat '{needed}'")

    print(f"versi {version} sinkron di {len(versions)} berkas")
    print("berkas wajib lengkap")


if __name__ == "__main__":
    main()
