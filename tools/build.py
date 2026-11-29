#!/usr/bin/env python3
"""Bangun komponen native ZLauncher lalu stage ke folder bundle Tauri.

Dipakai CI dan bisa dipakai lokal di Windows:

    python tools/build.py

Hasil:
    src-tauri/hook/ZLauncherHook.dll
    src-tauri/bin/ZLauncherElevate.exe
    src-tauri/bin/zltool.exe
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build-native"
STAGE_HOOK = ROOT / "src-tauri" / "hook"
STAGE_BIN = ROOT / "src-tauri" / "bin"


def run(cmd: list[str], cwd: Path | None = None) -> None:
    printable = " ".join(cmd)
    print(f"> {printable}")
    result = subprocess.run(cmd, cwd=str(cwd or ROOT))
    if result.returncode != 0:
        sys.exit(f"perintah gagal ({result.returncode}): {printable}")


def version() -> str:
    data = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    return str(data["version"])


def build_hook() -> Path:
    build_dir = BUILD / "hook"
    run(
        [
            "cmake",
            "-S",
            str(ROOT / "hook"),
            "-B",
            str(build_dir),
            "-A",
            "x64",
            "-DCMAKE_BUILD_TYPE=Release",
        ]
    )
    run(["cmake", "--build", str(build_dir), "--config", "Release"])
    dll = build_dir / "Release" / "ZLauncherHook.dll"
    if not dll.exists():
        sys.exit(f"hook DLL tidak dihasilkan: {dll}")
    return dll


def build_elevate() -> Path:
    out = BUILD / "elevate"
    run(
        [
            "dotnet",
            "publish",
            str(ROOT / "elevate" / "ZLauncherElevate.csproj"),
            "-c",
            "Release",
            "-r",
            "win-x64",
            "-o",
            str(out),
            "--nologo",
        ]
    )
    exe = out / "ZLauncherElevate.exe"
    if not exe.exists():
        sys.exit(f"helper elevate tidak dihasilkan: {exe}")
    return exe


def build_tool() -> Path:
    out = BUILD / "tool"
    out.mkdir(parents=True, exist_ok=True)
    exe = out / "zltool.exe"
    run(
        [
            "go",
            "build",
            "-trimpath",
            "-ldflags",
            f"-s -w -X main.version={version()}",
            "-o",
            str(exe),
            ".",
        ],
        cwd=ROOT / "tool",
    )
    return exe


def stage(dll: Path, elevate: Path, tool: Path) -> None:
    STAGE_HOOK.mkdir(parents=True, exist_ok=True)
    STAGE_BIN.mkdir(parents=True, exist_ok=True)
    shutil.copy2(dll, STAGE_HOOK / "ZLauncherHook.dll")
    shutil.copy2(elevate, STAGE_BIN / "ZLauncherElevate.exe")
    shutil.copy2(tool, STAGE_BIN / "zltool.exe")
    for path in sorted(list(STAGE_HOOK.iterdir()) + list(STAGE_BIN.iterdir())):
        print(f"stage {path.relative_to(ROOT)} ({path.stat().st_size} B)")


def main() -> None:
    print(f"ZLauncher {version()} - build native")
    dll = build_hook()
    elevate = build_elevate()
    tool = build_tool()
    stage(dll, elevate, tool)
    print("selesai")


if __name__ == "__main__":
    main()
