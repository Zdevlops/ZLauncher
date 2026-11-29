use std::path::Path;

use crate::state::AppState;

#[cfg(windows)]
mod ffi {
    use std::ffi::c_void;

    pub type Handle = isize;
    pub type Bool = i32;
    pub type Dword = u32;

    pub const PROCESS_ALL_ACCESS: Dword = 0x001F_FFFF;
    pub const MEM_COMMIT: Dword = 0x0000_1000;
    pub const MEM_RESERVE: Dword = 0x0000_2000;
    pub const MEM_RELEASE: Dword = 0x0000_8000;
    pub const PAGE_READWRITE: Dword = 0x04;
    pub const INFINITE: Dword = 0xFFFF_FFFF;
    pub const DONT_RESOLVE_DLL_REFERENCES: Dword = 0x0000_0001;
    pub const WH_GETMESSAGE: i32 = 3;
    pub const WM_NULL: u32 = 0;

    #[link(name = "user32")]
    #[link(name = "kernel32")]
    extern "system" {
        pub fn OpenProcess(access: Dword, inherit: Bool, pid: Dword) -> Handle;
        pub fn CloseHandle(h: Handle) -> Bool;
        pub fn VirtualAllocEx(h: Handle, addr: *mut c_void, size: usize, ty: Dword, prot: Dword)
            -> *mut c_void;
        pub fn VirtualFreeEx(h: Handle, addr: *mut c_void, size: usize, ty: Dword) -> Bool;
        pub fn WriteProcessMemory(
            h: Handle,
            base: *mut c_void,
            buf: *const c_void,
            size: usize,
            written: *mut usize,
        ) -> Bool;
        pub fn CreateRemoteThread(
            h: Handle,
            attr: *mut c_void,
            stack: usize,
            start: *mut c_void,
            param: *mut c_void,
            flags: Dword,
            tid: *mut Dword,
        ) -> Handle;
        pub fn WaitForSingleObject(h: Handle, ms: Dword) -> Dword;
        pub fn GetExitCodeThread(h: Handle, code: *mut Dword) -> Bool;
        pub fn GetModuleHandleW(name: *const u16) -> Handle;
        pub fn GetProcAddress(h: Handle, name: *const u8) -> *mut c_void;
        pub fn LoadLibraryExW(path: *const u16, file: Handle, flags: Dword) -> Handle;
        pub fn SetWindowsHookExW(id: i32, proc: *mut c_void, module: Handle, tid: Dword) -> Handle;
        pub fn PostThreadMessageW(tid: Dword, msg: u32, wparam: usize, lparam: isize) -> Bool;
    }

    pub fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn cstr(s: &str) -> Vec<u8> {
        s.as_bytes().iter().copied().chain(std::iter::once(0)).collect()
    }
}

pub fn hook_available(state: &AppState) -> bool {
    state
        .hook_dll
        .as_ref()
        .map(|p| p.exists())
        .unwrap_or(false)
}

pub fn inject(state: &AppState, pid: u32) -> Result<String, String> {
    let dll = state
        .hook_dll
        .clone()
        .ok_or_else(|| "hook DLL tidak ditemukan di bundle".to_string())?;
    if !dll.exists() {
        return Err(format!("hook DLL hilang: {}", dll.display()));
    }
    match inject_remote_thread(pid, &dll) {
        Ok(()) => Ok("Hook vsync terpasang (remote thread)".into()),
        Err(first) => match inject_message_hook(pid, &dll) {
            Ok(()) => Ok("Hook vsync terpasang (message hook)".into()),
            Err(second) => Err(format!("{first}; fallback: {second}")),
        },
    }
}

#[cfg(windows)]
fn inject_remote_thread(pid: u32, dll: &Path) -> Result<(), String> {
    use ffi::*;
    let wide_path = wide(&dll.display().to_string());
    let bytes = wide_path.len() * std::mem::size_of::<u16>();
    unsafe {
        let h = OpenProcess(PROCESS_ALL_ACCESS, 0, pid);
        if h == 0 {
            return Err(format!("OpenProcess ditolak (pid {pid})"));
        }
        let remote = VirtualAllocEx(
            h,
            std::ptr::null_mut(),
            bytes,
            MEM_COMMIT | MEM_RESERVE,
            PAGE_READWRITE,
        );
        if remote.is_null() {
            CloseHandle(h);
            return Err("VirtualAllocEx gagal".into());
        }
        let mut written = 0usize;
        let ok = WriteProcessMemory(
            h,
            remote,
            wide_path.as_ptr() as *const _,
            bytes,
            &mut written,
        );
        if ok == 0 {
            VirtualFreeEx(h, remote, 0, MEM_RELEASE);
            CloseHandle(h);
            return Err("WriteProcessMemory gagal".into());
        }
        let k32 = GetModuleHandleW(wide("kernel32.dll").as_ptr());
        let load = GetProcAddress(k32, cstr("LoadLibraryW").as_ptr());
        if load.is_null() {
            VirtualFreeEx(h, remote, 0, MEM_RELEASE);
            CloseHandle(h);
            return Err("LoadLibraryW tidak ditemukan".into());
        }
        let th = CreateRemoteThread(h, std::ptr::null_mut(), 0, load, remote, 0, std::ptr::null_mut());
        if th == 0 {
            VirtualFreeEx(h, remote, 0, MEM_RELEASE);
            CloseHandle(h);
            return Err("CreateRemoteThread gagal".into());
        }
        WaitForSingleObject(th, 8000);
        let mut code = 0u32;
        GetExitCodeThread(th, &mut code);
        CloseHandle(th);
        VirtualFreeEx(h, remote, 0, MEM_RELEASE);
        CloseHandle(h);
        if code == 0 {
            Err("LoadLibraryW di proses target mengembalikan 0".into())
        } else {
            Ok(())
        }
    }
}

#[cfg(not(windows))]
fn inject_remote_thread(_pid: u32, _dll: &Path) -> Result<(), String> {
    Err("hanya Windows".into())
}

#[cfg(windows)]
fn inject_message_hook(pid: u32, dll: &Path) -> Result<(), String> {
    use ffi::*;
    let tid = crate::tweaks::winproc::main_thread_of(pid)
        .ok_or_else(|| "thread target tidak ditemukan".to_string())?;
    unsafe {
        let hmod = LoadLibraryExW(
            wide(&dll.display().to_string()).as_ptr(),
            0,
            DONT_RESOLVE_DLL_REFERENCES,
        );
        if hmod == 0 {
            return Err("LoadLibraryEx gagal".into());
        }
        let proc = GetProcAddress(hmod, cstr("ZLHookProc").as_ptr());
        if proc.is_null() {
            return Err("export ZLHookProc tidak ada".into());
        }
        let hook = SetWindowsHookExW(WH_GETMESSAGE, proc, hmod, tid);
        if hook == 0 {
            return Err("SetWindowsHookEx ditolak".into());
        }
        PostThreadMessageW(tid, WM_NULL, 0, 0);
        Ok(())
    }
}

#[cfg(not(windows))]
fn inject_message_hook(_pid: u32, _dll: &Path) -> Result<(), String> {
    Err("hanya Windows".into())
}
