// ZLauncherHook - in-process FPS probe.
//
// Dipasang ke proses game/emulator oleh launcher. Tugasnya:
//   1. Membuat shared memory "Local\\ZLauncherFps" yang dibaca launcher.
//   2. Menghitung frame dari hook IDXGISwapChain::Present.
//   3. Menulis fps_x100 tiap 500 ms.
//   4. Menghormati flag "uncap" (SyncInterval dipaksa 0).
//
// Semua kegagalan harus aman: kalau hook tidak bisa dipasang, DLL tetap
// hidup, shared memory tetap ada (fps 0) dan log ditulis ke samping DLL.

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <d3d11.h>
#include <dxgi.h>

#include <cstdarg>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cwchar>

#pragma comment(lib, "d3d11.lib")
#pragma comment(lib, "dxgi.lib")

namespace {

struct FpsShared {
    volatile LONG frames;
    volatile LONG fps_x100;
    volatile LONG pid;
    volatile LONG ready;
    volatile LONG uncap;
};

constexpr wchar_t kMappingName[] = L"Local\\ZLauncherFps";

HANDLE g_map = nullptr;
FpsShared* g_shared = nullptr;

using PresentFn = HRESULT(STDMETHODCALLTYPE*)(IDXGISwapChain*, UINT, UINT);
PresentFn g_present_orig = nullptr;

HMODULE g_self = nullptr;

void Log(const char* fmt, ...) {
    if (!g_self) return;
    wchar_t path[MAX_PATH]{};
    if (GetModuleFileNameW(g_self, path, MAX_PATH) == 0) return;
    wchar_t* slash = wcsrchr(path, L'\\');
    if (!slash) return;
    *(slash + 1) = 0;
    wcscat_s(path, MAX_PATH, L"ZLauncherHook.log");

    HANDLE f = CreateFileW(path, FILE_APPEND_DATA, FILE_SHARE_READ, nullptr,
                           OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (f == INVALID_HANDLE_VALUE) return;
    char line[512]{};
    va_list ap;
    va_start(ap, fmt);
    _vsnprintf_s(line, sizeof(line), _TRUNCATE, fmt, ap);
    va_end(ap);
    DWORD wrote = 0;
    WriteFile(f, line, (DWORD)strlen(line), &wrote, nullptr);
    WriteFile(f, "\r\n", 2, &wrote, nullptr);
    CloseHandle(f);
}

// ---------------------------------------------------------------- disasm ---

int ModRmLen(const BYTE* p, bool* rip_rel) {
    BYTE modrm = p[0];
    int mod = modrm >> 6;
    int rm = modrm & 7;
    int len = 1;
    if (mod != 3 && rm == 4) {
        BYTE sib = p[1];
        len++;
        int base = sib & 7;
        if (mod == 0 && base == 5) {
            len += 4;
            *rip_rel = true;
        }
    } else if (mod == 0 && rm == 5) {
        len += 4;
        *rip_rel = true;
    }
    if (mod == 1) {
        len += 1;
    } else if (mod == 2) {
        len += 4;
    }
    return len;
}

// Panjang satu instruksi x64, hanya untuk prolog umum. 0 = tidak dikenal.
int InstrLen(const BYTE* p, bool* unsafe) {
    *unsafe = false;
    int i = 0;
    for (;;) {
        BYTE b = p[i];
        if (b == 0x66 || b == 0x67 || b == 0xF0 || b == 0xF2 || b == 0xF3 ||
            b == 0x2E || b == 0x36 || b == 0x3E || b == 0x26 || b == 0x64 ||
            b == 0x65) {
            i++;
            continue;
        }
        break;
    }
    bool rex_w = false;
    if ((p[i] & 0xF0) == 0x40) {
        rex_w = (p[i] & 0x08) != 0;
        i++;
    }
    BYTE op = p[i];

    if (op >= 0x50 && op <= 0x5F) return i + 1;
    if (op == 0x90 || op == 0xCC || op == 0xC3 || op == 0x98 || op == 0x99)
        return i + 1;
    if (op == 0x6A) return i + 2;
    if (op == 0x68) return i + 5;
    if (op == 0xE9 || op == 0xE8) {
        *unsafe = true;
        return i + 5;
    }
    if (op == 0xEB) {
        *unsafe = true;
        return i + 2;
    }
    if (op >= 0x70 && op <= 0x7F) {
        *unsafe = true;
        return i + 2;
    }
    if (op >= 0xB8 && op <= 0xBF) return i + (rex_w ? 10 : 5);

    if (op == 0x0F) {
        BYTE op2 = p[i + 1];
        if (op2 == 0x1F) {
            bool u = false;
            int m = ModRmLen(p + i + 2, &u);
            if (u) *unsafe = true;
            return i + 2 + m;
        }
        if (op2 == 0x84 || op2 == 0x85) {
            *unsafe = true;
            return i + 6;
        }
        switch (op2) {
            case 0x05: case 0x0B: case 0x10: case 0x11: case 0x28: case 0x29:
            case 0x2E: case 0x2F: case 0x30: case 0x31: case 0x57: case 0x6E:
            case 0x7E: case 0xEF: case 0xB6: case 0xB7: case 0xBE: case 0xBF:
            case 0xAF: case 0xC0: case 0xC1: case 0xD6: {
                bool u = false;
                int m = ModRmLen(p + i + 2, &u);
                if (u) *unsafe = true;
                return i + 2 + m;
            }
            default:
                *unsafe = true;
                return 0;
        }
    }

    switch (op) {
        case 0x88: case 0x89: case 0x8A: case 0x8B: case 0x8D:
        case 0x84: case 0x85: case 0x86: case 0x87:
        case 0x01: case 0x03: case 0x09: case 0x0B: case 0x0D:
        case 0x11: case 0x13: case 0x19: case 0x1B: case 0x1D:
        case 0x21: case 0x23: case 0x29: case 0x2B: case 0x2D:
        case 0x31: case 0x33: case 0x39: case 0x3B: case 0x3D:
        case 0x63: case 0x69: case 0x6B: case 0x80: case 0x81: case 0x83:
        case 0xC1: case 0xC7: case 0xD1: case 0xD3: case 0xFE: case 0xFF: {
            bool u = false;
            int m = ModRmLen(p + i + 1, &u);
            if (u) *unsafe = true;
            int total = i + 1 + m;
            if (op == 0x80 || op == 0x83 || op == 0x6B || op == 0xC1) {
                total += 1;
            } else if (op == 0x81 || op == 0xC7 || op == 0x69) {
                total += 4;
            }
            return total;
        }
        default:
            break;
    }
    *unsafe = true;
    return 0;
}

bool InstallHook(void* target, void* detour, void** original) {
    BYTE* t = static_cast<BYTE*>(target);
    SIZE_T len = 0;
    while (len < 5) {
        bool unsafe = false;
        int il = InstrLen(t + len, &unsafe);
        if (il <= 0 || unsafe || len + il > 16) {
            Log("hook: prolog tidak bisa direlokasi (offset %llu)",
                (unsigned long long)len);
            return false;
        }
        len += (SIZE_T)il;
    }

    BYTE* tramp = static_cast<BYTE*>(VirtualAlloc(
        nullptr, len + 16, MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE));
    if (!tramp) {
        Log("hook: VirtualAlloc trampoline gagal");
        return false;
    }
    memcpy(tramp, t, len);

    INT64 back = (INT64)(t + len) - (INT64)(tramp + len + 5);
    if (back > INT32_MAX || back < INT32_MIN) {
        VirtualFree(tramp, 0, MEM_RELEASE);
        Log("hook: trampoline terlalu jauh");
        return false;
    }
    tramp[len] = 0xE9;
    INT32 rel_back = (INT32)back;
    memcpy(tramp + len + 1, &rel_back, 4);

    DWORD old = 0;
    if (!VirtualProtect(t, len, PAGE_EXECUTE_READWRITE, &old)) {
        VirtualFree(tramp, 0, MEM_RELEASE);
        Log("hook: VirtualProtect gagal (%lu)", GetLastError());
        return false;
    }
    t[0] = 0xE9;
    INT32 rel_fwd = (INT32)((INT64)detour - (INT64)(t + 5));
    memcpy(t + 1, &rel_fwd, 4);
    for (SIZE_T i = 5; i < len; i++) t[i] = 0x90;
    VirtualProtect(t, len, old, &old);
    FlushInstructionCache(GetCurrentProcess(), t, len);

    *original = tramp;
    Log("hook: Present terpasang (len %llu)", (unsigned long long)len);
    return true;
}

// ---------------------------------------------------------------- present --

HRESULT STDMETHODCALLTYPE PresentHook(IDXGISwapChain* chain, UINT sync,
                                      UINT flags) {
    if (g_shared) {
        InterlockedIncrement(&g_shared->frames);
        if (g_shared->uncap) sync = 0;
    }
    return g_present_orig(chain, sync, flags);
}

// --------------------------------------------------------------- shared mem -

void SetupShared() {
    g_map = CreateFileMappingW(INVALID_HANDLE_VALUE, nullptr, PAGE_READWRITE, 0,
                               sizeof(FpsShared), kMappingName);
    if (!g_map) {
        Log("shared: CreateFileMapping gagal (%lu)", GetLastError());
        return;
    }
    g_shared = static_cast<FpsShared*>(
        MapViewOfFile(g_map, FILE_MAP_ALL_ACCESS, 0, 0, sizeof(FpsShared)));
    if (!g_shared) {
        Log("shared: MapViewOfFile gagal (%lu)", GetLastError());
        return;
    }
    g_shared->frames = 0;
    g_shared->fps_x100 = 0;
    g_shared->ready = 0;
    g_shared->uncap = 0;
    g_shared->pid = (LONG)GetCurrentProcessId();
    Log("shared: siap pid=%lu", GetCurrentProcessId());
}

DWORD WINAPI FpsThread(LPVOID) {
    ULONGLONG prev_tick = GetTickCount64();
    LONG prev_frames = 0;
    for (;;) {
        Sleep(500);
        ULONGLONG now = GetTickCount64();
        if (!g_shared) {
            prev_tick = now;
            continue;
        }
        LONG frames = g_shared->frames;
        double dt = (double)(now - prev_tick) / 1000.0;
        double fps = dt > 0.0 ? (double)(frames - prev_frames) / dt : 0.0;
        if (fps < 0.0) fps = 0.0;
        if (fps > 9999.0) fps = 9999.0;
        g_shared->fps_x100 = (LONG)(fps * 100.0);
        g_shared->ready = 1;
        prev_tick = now;
        prev_frames = frames;
    }
    return 0;
}

// ---------------------------------------------------------------- install --

bool ProbePresent() {
    WNDCLASSEXW wc{};
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = DefWindowProcW;
    wc.hInstance = GetModuleHandleW(nullptr);
    wc.lpszClassName = L"ZLauncherHookProbe";
    RegisterClassExW(&wc);

    HWND hwnd = CreateWindowExW(0, wc.lpszClassName, L"", WS_OVERLAPPEDWINDOW, 0,
                                0, 64, 64, nullptr, nullptr, wc.hInstance,
                                nullptr);
    if (!hwnd) {
        Log("probe: CreateWindow gagal (%lu)", GetLastError());
        return false;
    }

    DXGI_SWAP_CHAIN_DESC sd{};
    sd.BufferCount = 1;
    sd.BufferDesc.Width = 64;
    sd.BufferDesc.Height = 64;
    sd.BufferDesc.Format = DXGI_FORMAT_R8G8B8A8_UNORM;
    sd.BufferDesc.RefreshRate.Numerator = 60;
    sd.BufferDesc.RefreshRate.Denominator = 1;
    sd.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT;
    sd.OutputWindow = hwnd;
    sd.SampleDesc.Count = 1;
    sd.Windowed = TRUE;
    sd.SwapEffect = DXGI_SWAP_EFFECT_DISCARD;

    ID3D11Device* dev = nullptr;
    ID3D11DeviceContext* ctx = nullptr;
    IDXGISwapChain* chain = nullptr;
    D3D_FEATURE_LEVEL level{};

    HRESULT hr = D3D11CreateDeviceAndSwapChain(
        nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, 0, nullptr, 0,
        D3D11_SDK_VERSION, &sd, &chain, &dev, &level, &ctx);
    if (FAILED(hr)) {
        hr = D3D11CreateDeviceAndSwapChain(
            nullptr, D3D_DRIVER_TYPE_WARP, nullptr, 0, nullptr, 0,
            D3D11_SDK_VERSION, &sd, &chain, &dev, &level, &ctx);
    }
    if (FAILED(hr) || !chain) {
        Log("probe: D3D11CreateDeviceAndSwapChain gagal (0x%08lX)",
            (unsigned long)hr);
        if (dev) dev->Release();
        if (ctx) ctx->Release();
        DestroyWindow(hwnd);
        return false;
    }

    void** vtable = *reinterpret_cast<void***>(chain);
    void* present = vtable[8];

    bool ok = InstallHook(present, (void*)&PresentHook,
                          (void**)&g_present_orig);

    chain->Release();
    if (ctx) ctx->Release();
    if (dev) dev->Release();
    DestroyWindow(hwnd);
    return ok;
}

DWORD WINAPI InitThread(LPVOID) {
    Log("init: mulai pid=%lu", GetCurrentProcessId());
    SetupShared();
    CreateThread(nullptr, 0, FpsThread, nullptr, 0, nullptr);
    ProbePresent();
    return 0;
}

}  // namespace

extern "C" __declspec(dllexport) LRESULT CALLBACK ZLHookProc(int code,
                                                             WPARAM wparam,
                                                             LPARAM lparam) {
    return CallNextHookEx(nullptr, code, wparam, lparam);
}

BOOL WINAPI DllMain(HMODULE module, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        g_self = module;
        DisableThreadLibraryCalls(module);
        HANDLE th = CreateThread(nullptr, 0, InitThread, nullptr, 0, nullptr);
        if (th) CloseHandle(th);
    }
    return TRUE;
}
