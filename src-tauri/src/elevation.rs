#[cfg(windows)]
mod imp {
    pub type Handle = isize;
    pub type Bool = i32;
    pub type Dword = u32;

    pub const TOKEN_QUERY: Dword = 0x0008;
    pub const TOKEN_ELEVATION_CLASS: Dword = 20;

    #[repr(C)]
    #[derive(Default)]
    pub struct TokenElevation {
        pub is_elevated: Dword,
    }

    #[link(name = "advapi32")]
    extern "system" {
        pub fn OpenProcessToken(process: Handle, access: Dword, token: *mut Handle) -> Bool;
        pub fn GetTokenInformation(
            token: Handle,
            class: Dword,
            info: *mut std::ffi::c_void,
            len: Dword,
            needed: *mut Dword,
        ) -> Bool;
    }

    #[link(name = "kernel32")]
    extern "system" {
        pub fn GetCurrentProcess() -> Handle;
        pub fn CloseHandle(handle: Handle) -> Bool;
    }
}

#[cfg(windows)]
pub fn is_admin() -> bool {
    use imp::*;
    unsafe {
        let mut token: Handle = 0;
        if OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut token) == 0 {
            return false;
        }
        let mut info = TokenElevation::default();
        let mut needed: Dword = 0;
        let ok = GetTokenInformation(
            token,
            TOKEN_ELEVATION_CLASS,
            &mut info as *mut _ as *mut std::ffi::c_void,
            std::mem::size_of::<TokenElevation>() as Dword,
            &mut needed,
        );
        CloseHandle(token);
        ok != 0 && info.is_elevated != 0
    }
}

#[cfg(not(windows))]
pub fn is_admin() -> bool {
    false
}

#[cfg(windows)]
pub fn request_elevation() -> Result<bool, String> {
    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: isize,
            op: *const u16,
            file: *const u16,
            params: *const u16,
            dir: *const u16,
            show: i32,
        ) -> isize;
    }

    if is_admin() {
        return Ok(false);
    }

    let exe = std::env::current_exe().map_err(|e| format!("lokasi exe: {e}"))?;
    let op = wide("runas");
    let file = wide(&exe.display().to_string());
    let params = wide("--elevated");
    let code = unsafe {
        ShellExecuteW(
            0,
            op.as_ptr(),
            file.as_ptr(),
            params.as_ptr(),
            std::ptr::null(),
            0,
        )
    };
    if code > 32 {
        Ok(true)
    } else if code == 5 || code == 0 {
        Err("izin administrator dibatalkan".into())
    } else {
        Err(format!("gagal meminta izin (kode {code})"))
    }
}

#[cfg(not(windows))]
pub fn request_elevation() -> Result<bool, String> {
    Err("hanya Windows".into())
}
