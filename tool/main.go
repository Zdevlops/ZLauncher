// zltool - deteksi game dan pemeriksaan lingkungan untuk ZLauncher.
//
// Tanpa dependency eksternal: semua pembacaan sistem memakai os/exec ke
// utilitas bawaan Windows (reg, cmd, whoami, powershell). Output selalu JSON
// di stdout supaya bisa diparse launcher.

package main

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

var version = "dev"

type GameHit struct {
	Name string `json:"name"`
	Path string `json:"path"`
}

type DetectOut struct {
	Games []GameHit `json:"games"`
}

type Check struct {
	Name   string `json:"name"`
	Ok     bool   `json:"ok"`
	Detail string `json:"detail"`
}

type DoctorOut struct {
	Ok     bool    `json:"ok"`
	Checks []Check `json:"checks"`
}

type target struct {
	name string
	exes []string
}

var skipDir = map[string]bool{
	"windows": true, "$recycle.bin": true, "node_modules": true,
	"windowsapps": true, "microsoft": true, "common files": true,
	"dotnet": true, "windows defender": true, "internet explorer": true,
	"msbuild": true, "reference assemblies": true, "nuget": true,
	"windows kits": true, "windows nt": true, "temp": true,
}

var targets = []target{
	{"Roblox", []string{"RobloxPlayerBeta.exe"}},
	{"Free Fire", []string{"HD-Player.exe", "BlueStacks.exe", "BlueStacks_nxt.exe"}},
	{"LDPlayer", []string{"dnplayer.exe", "LdVBoxHeadless.exe"}},
	{"MEmu", []string{"MEmu.exe", "MEmuConsole.exe"}},
	{"NoxPlayer", []string{"Nox.exe"}},
	{"GameLoop", []string{"GameLoop.exe", "aow_exe.exe"}},
	{"Genshin Impact", []string{"GenshinImpact.exe", "YuanShen.exe"}},
	{"Delta Force", []string{"DeltaForceClient-Win64-Shipping.exe"}},
	{"Point Blank", []string{"PointBlank.exe", "PBlackout.exe"}},
}

func roots() []string {
	var out []string
	for _, key := range []string{
		"ProgramFiles",
		"ProgramFiles(x86)",
		"LOCALAPPDATA",
		"ProgramData",
		"APPDATA",
	} {
		if v := os.Getenv(key); v != "" {
			out = append(out, v)
		}
	}
	for _, drive := range []string{"C:", "D:", "E:"} {
		out = append(out, drive+`\Games`, drive+`\Program Files`, drive+`\Program Files (x86)`)
	}
	return out
}

var budget = 20000

func scan(root string, want map[string]bool, found map[string]GameHit, depth int) {
	if depth > 4 || budget <= 0 {
		return
	}
	entries, err := os.ReadDir(root)
	if err != nil {
		return
	}
	for _, entry := range entries {
		full := filepath.Join(root, entry.Name())
		if entry.IsDir() {
			lower := strings.ToLower(entry.Name())
			if skipDir[lower] {
				continue
			}
			budget--
			scan(full, want, found, depth+1)
			continue
		}
		name := entry.Name()
		if !want[strings.ToLower(name)] {
			continue
		}
		if _, ok := found[strings.ToLower(name)]; ok {
			continue
		}
		found[strings.ToLower(name)] = GameHit{Name: name, Path: full}
	}
}

func detect() DetectOut {
	want := map[string]bool{}
	for _, t := range targets {
		for _, exe := range t.exes {
			want[strings.ToLower(exe)] = true
		}
	}

	found := map[string]GameHit{}
	for _, root := range roots() {
		scan(root, want, found, 0)
	}

	label := map[string]string{}
	for _, t := range targets {
		for _, exe := range t.exes {
			label[strings.ToLower(exe)] = t.name
		}
	}

	games := make([]GameHit, 0, len(found))
	for key, hit := range found {
		hit.Name = label[key] + " (" + hit.Name + ")"
		games = append(games, hit)
	}
	return DetectOut{Games: games}
}

func run(name string, args ...string) (string, bool) {
	cmd := exec.Command(name, args...)
	cmd.SysProcAttr = hiddenAttr()
	out, err := cmd.Output()
	if err != nil {
		return "", false
	}
	return strings.TrimSpace(string(out)), true
}

func doctor() DoctorOut {
	checks := make([]Check, 0, 6)

	ver, ok := run("cmd", "/c", "ver")
	checks = append(checks, Check{
		Name:   "Windows",
		Ok:     ok && runtime.GOOS == "windows",
		Detail: pick(ver, "tidak terdeteksi"),
	})

	groups, ok := run("whoami", "/groups")
	admin := ok && strings.Contains(groups, "S-1-16-12288")
	checks = append(checks, Check{
		Name:   "Administrator",
		Ok:     admin,
		Detail: pick(map[bool]string{true: "aktif", false: "user biasa"}[admin], "tidak diketahui"),
	})

	ps, ok := run("powershell", "-NoProfile", "-NonInteractive", "-Command",
		"$PSVersionTable.PSVersion.Major")
	checks = append(checks, Check{
		Name:   "PowerShell",
		Ok:     ok,
		Detail: pick(ps, "tidak tersedia"),
	})

	hits := detect()
	checks = append(checks, Check{
		Name:   "Game terdeteksi",
		Ok:     len(hits.Games) > 0,
		Detail: fmt.Sprintf("%d game", len(hits.Games)),
	})

	cfg, err := os.UserConfigDir()
	checks = append(checks, Check{
		Name:   "Folder config",
		Ok:     err == nil,
		Detail: pick(cfg, "tidak tersedia"),
	})

	all := true
	for _, c := range checks {
		if !c.Ok {
			all = false
		}
	}
	return DoctorOut{Ok: all, Checks: checks}
}

func pick(value, fallback string) string {
	if strings.TrimSpace(value) == "" {
		return fallback
	}
	return value
}

func emit(v any) {
	enc := json.NewEncoder(os.Stdout)
	enc.SetEscapeHTML(false)
	_ = enc.Encode(v)
}

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "pakai: zltool <detect|doctor|version>")
		os.Exit(2)
	}

	switch os.Args[1] {
	case "detect":
		emit(detect())
	case "doctor":
		emit(doctor())
	case "version":
		emit(map[string]string{"version": version})
	default:
		fmt.Fprintf(os.Stderr, "perintah tidak dikenal: %s\n", os.Args[1])
		os.Exit(2)
	}
}
