#[cfg(windows)]
mod imp {
    pub type Handle = isize;
    pub type Bool = i32;
    pub type Dword = u32;

    pub const TH32CS_SNAPPROCESS: Dword = 0x0000_0002;
    pub const INVALID_HANDLE_VALUE: Handle = -1;
    pub const PROCESS_SET_INFORMATION: Dword = 0x0000_0200;
    pub const PROCESS_QUERY_LIMITED_INFORMATION: Dword = 0x0000_1000;

    pub type EnumProc = unsafe extern "system" fn(isize, isize) -> Bool;

    #[repr(C)]
    #[derive(Clone, Copy)]
    pub struct ProcessEntry32W {
        pub dw_size: u32,
        pub cnt_usage: u32,
        pub th32_process_id: u32,
        pub th32_default_heap_id: usize,
        pub th32_module_id: u32,
        pub cnt_threads: u32,
        pub th32_parent_process_id: u32,
        pub pc_pri_class_base: i32,
        pub dw_flags: u32,
        pub sz_exe_file: [u16; 260],
    }

    impl Default for ProcessEntry32W {
        fn default() -> Self {
            Self {
                dw_size: std::mem::size_of::<Self>() as u32,
                cnt_usage: 0,
                th32_process_id: 0,
                th32_default_heap_id: 0,
                th32_module_id: 0,
                cnt_threads: 0,
                th32_parent_process_id: 0,
                pc_pri_class_base: 0,
                dw_flags: 0,
                sz_exe_file: [0; 260],
            }
        }
    }

    #[link(name = "user32")]
    #[link(name = "kernel32")]
    extern "system" {
        pub fn CreateToolhelp32Snapshot(dwFlags: Dword, th32ProcessID: Dword) -> Handle;
        pub fn Process32FirstW(hSnapshot: Handle, lppe: *mut ProcessEntry32W) -> Bool;
        pub fn Process32NextW(hSnapshot: Handle, lppe: *mut ProcessEntry32W) -> Bool;
        pub fn CloseHandle(hObject: Handle) -> Bool;
        pub fn OpenProcess(dwDesiredAccess: Dword, bInheritHandle: Bool, dwProcessId: Dword) -> Handle;
        pub fn SetPriorityClass(hProcess: Handle, dwPriorityClass: Dword) -> Bool;
        pub fn GetCurrentProcess() -> Handle;
        pub fn EnumWindows(lpEnumFunc: EnumProc, lParam: isize) -> Bool;
        pub fn GetWindowThreadProcessId(hWnd: isize, lpdwProcessId: *mut Dword) -> Dword;
        pub fn IsWindowVisible(hWnd: isize) -> Bool;
    }

    #[link(name = "ntdll")]
    extern "system" {
        pub fn NtSetTimerResolution(
            DesiredTime: u32,
            SetResolution: u8,
            ActualTime: *mut u32,
        ) -> i32;
    }

    pub fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
}

#[cfg(windows)]
pub fn find_pid(exe_name: &str) -> Option<u32> {
    use imp::*;
    let target = exe_name.to_ascii_lowercase();
    unsafe {
        let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snap == INVALID_HANDLE_VALUE || snap == 0 {
            return None;
        }
        let mut entry = ProcessEntry32W::default();
        let mut found = None;
        if Process32FirstW(snap, &mut entry) != 0 {
            loop {
                let len = entry
                    .sz_exe_file
                    .iter()
                    .position(|&c| c == 0)
                    .unwrap_or(entry.sz_exe_file.len());
                let name = String::from_utf16_lossy(&entry.sz_exe_file[..len]).to_ascii_lowercase();
                if name == target {
                    found = Some(entry.th32_process_id);
                    break;
                }
                if Process32NextW(snap, &mut entry) == 0 {
                    break;
                }
            }
        }
        CloseHandle(snap);
        found
    }
}

#[cfg(not(windows))]
pub fn find_pid(_exe_name: &str) -> Option<u32> {
    None
}

pub fn wait_for_pid(exe_name: &str, timeout_ms: u64) -> Option<u32> {
    let start = std::time::Instant::now();
    while start.elapsed().as_millis() < timeout_ms as u128 {
        if let Some(pid) = find_pid(exe_name) {
            return Some(pid);
        }
        std::thread::sleep(std::time::Duration::from_millis(250));
    }
    None
}

#[cfg(windows)]
pub fn set_priority(pid: u32, class: u32) -> Result<(), String> {
    use imp::*;
    unsafe {
        let h = OpenProcess(PROCESS_SET_INFORMATION, 0, pid);
        if h == 0 || h == INVALID_HANDLE_VALUE {
            return Err(format!("OpenProcess gagal (pid {pid})"));
        }
        let ok = SetPriorityClass(h, class);
        CloseHandle(h);
        if ok == 0 {
            Err("SetPriorityClass gagal".into())
        } else {
            Ok(())
        }
    }
}

#[cfg(not(windows))]
pub fn set_priority(_pid: u32, _class: u32) -> Result<(), String> {
    Err("hanya Windows".into())
}

#[cfg(windows)]
pub fn set_timer_resolution(hundred_ns: u32) -> Result<u32, String> {
    use imp::*;
    let mut actual = 0u32;
    let status = unsafe { NtSetTimerResolution(hundred_ns, 1, &mut actual) };
    if status >= 0 {
        Ok(actual)
    } else {
        Err(format!("NtSetTimerResolution gagal (0x{status:08X})"))
    }
}

#[cfg(not(windows))]
pub fn set_timer_resolution(_hundred_ns: u32) -> Result<u32, String> {
    Err("hanya Windows".into())
}

#[cfg(windows)]
pub fn main_thread_of(pid: u32) -> Option<u32> {
    use imp::*;
    #[repr(C)]
    struct Ctx {
        pid: u32,
        tid: u32,
    }
    extern "system" fn cb(hwnd: isize, lparam: isize) -> Bool {
        unsafe {
            let ctx = &mut *(lparam as *mut Ctx);
            if IsWindowVisible(hwnd) == 0 {
                return 1;
            }
            let mut found = 0u32;
            let tid = GetWindowThreadProcessId(hwnd, &mut found);
            if found == ctx.pid && tid != 0 {
                ctx.tid = tid;
                return 0;
            }
            1
        }
    }
    let mut ctx = Ctx { pid, tid: 0 };
    unsafe {
        EnumWindows(cb, &mut ctx as *mut Ctx as isize);
    }
    if ctx.tid != 0 {
        Some(ctx.tid)
    } else {
        None
    }
}

#[cfg(not(windows))]
pub fn main_thread_of(_pid: u32) -> Option<u32> {
    None
}

#[cfg(windows)]
pub fn wide(s: &str) -> Vec<u16> {
    imp::wide(s)
}

#[cfg(not(windows))]
pub fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}
