#![allow(non_snake_case)]

use std::ffi::c_void;

type Handle = isize;
type Bool = i32;
type Dword = u32;

const DLL_PROCESS_ATTACH: u32 = 1;
const ABOVE_NORMAL_PRIORITY_CLASS: Dword = 0x0000_8000;
const TIMER_500US: u32 = 5000;

#[link(name = "kernel32")]
extern "system" {
    fn DisableThreadLibraryCalls(module: Handle) -> Bool;
    fn CreateThread(
        attr: *mut c_void,
        stack: usize,
        start: *mut c_void,
        param: *mut c_void,
        flags: Dword,
        tid: *mut Dword,
    ) -> Handle;
    fn CloseHandle(h: Handle) -> Bool;
    fn GetCurrentProcess() -> Handle;
    fn SetPriorityClass(process: Handle, class: Dword) -> Bool;
    fn GetModuleFileNameW(module: Handle, buf: *mut u16, size: Dword) -> Dword;
}

#[link(name = "user32")]
extern "system" {
    fn CallNextHookEx(hook: Handle, code: i32, wparam: usize, lparam: isize) -> isize;
}

#[link(name = "ntdll")]
extern "system" {
    fn NtSetTimerResolution(desired: u32, set: u8, actual: *mut u32) -> i32;
}

fn module_dir() -> Option<std::path::PathBuf> {
    let mut buf = [0u16; 1024];
    let n = unsafe { GetModuleFileNameW(0, buf.as_mut_ptr(), buf.len() as Dword) } as usize;
    if n == 0 {
        return None;
    }
    let s = String::from_utf16_lossy(&buf[..n]);
    std::path::Path::new(&s).parent().map(|p| p.to_path_buf())
}

fn log(line: &str) {
    if let Some(dir) = module_dir() {
        use std::io::Write;
        if let Ok(mut f) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(dir.join("ZLauncherHook.log"))
        {
            let _ = writeln!(f, "[zlauncher] {line}");
        }
    }
}

unsafe extern "system" fn bootstrap(_: *mut c_void) -> Dword {
    let mut actual = 0u32;
    let status = NtSetTimerResolution(TIMER_500US, 1, &mut actual);
    let prio = SetPriorityClass(GetCurrentProcess(), ABOVE_NORMAL_PRIORITY_CLASS);

    log(&format!(
        "attached pid={} timer_status=0x{:08X} actual={}us priority_ok={}",
        std::process::id(),
        status,
        actual / 10,
        prio
    ));
    0
}

#[no_mangle]
pub extern "system" fn DllMain(module: Handle, reason: u32, _reserved: *mut c_void) -> Bool {
    if reason == DLL_PROCESS_ATTACH {
        unsafe {
            DisableThreadLibraryCalls(module);
            let mut tid = 0u32;
            let thread = CreateThread(
                std::ptr::null_mut(),
                0,
                bootstrap as *mut c_void,
                std::ptr::null_mut(),
                0,
                &mut tid,
            );
            if thread != 0 {
                CloseHandle(thread);
            }
        }
    }
    1
}

#[no_mangle]
pub extern "system" fn ZLHookProc(code: i32, wparam: usize, lparam: isize) -> isize {
    unsafe { CallNextHookEx(0, code, wparam, lparam) }
}
