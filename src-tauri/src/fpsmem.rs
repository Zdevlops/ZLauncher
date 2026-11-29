#[cfg(windows)]
mod imp {
    type Handle = isize;
    type Dword = u32;

    pub const FILE_MAP_READ: Dword = 0x0004;
    pub const FILE_MAP_ALL_ACCESS: Dword = 0x000F_001F;

    #[repr(C)]
    #[derive(Default, Clone, Copy)]
    pub struct FpsShared {
        pub frames: i32,
        pub fps_x100: i32,
        pub pid: i32,
        pub ready: i32,
        pub uncap: i32,
    }

    #[link(name = "kernel32")]
    extern "system" {
        pub fn OpenFileMappingW(access: Dword, inherit: i32, name: *const u16) -> Handle;
        pub fn MapViewOfFile(
            mapping: Handle,
            access: Dword,
            high: Dword,
            low: Dword,
            bytes: usize,
        ) -> *mut std::ffi::c_void;
        pub fn UnmapViewOfFile(base: *const std::ffi::c_void) -> i32;
        pub fn CloseHandle(handle: Handle) -> i32;
    }

    pub fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
}

/// Membaca FPS dari shared memory yang ditulis ZLauncherHook.dll.
#[cfg(windows)]
pub fn read() -> Option<(u32, f32)> {
    use imp::*;
    unsafe {
        let name = wide("Local\\ZLauncherFps");
        let mapping = OpenFileMappingW(FILE_MAP_READ, 0, name.as_ptr());
        if mapping == 0 {
            return None;
        }
        let view = MapViewOfFile(mapping, FILE_MAP_READ, 0, 0, std::mem::size_of::<FpsShared>());
        if view.is_null() {
            CloseHandle(mapping);
            return None;
        }
        let shared = std::ptr::read_volatile(view as *const FpsShared);
        UnmapViewOfFile(view);
        CloseHandle(mapping);
        if shared.ready == 0 {
            return None;
        }
        let pid = shared.pid as u32;
        let fps = (shared.fps_x100 as f32) / 100.0;
        Some((pid, fps.max(0.0)))
    }
}

/// Menyalakan/mematikan paksa SyncInterval=0 di hook.
#[cfg(windows)]
pub fn set_uncap(on: bool) -> bool {
    use imp::*;
    unsafe {
        let name = wide("Local\\ZLauncherFps");
        let mapping = OpenFileMappingW(FILE_MAP_ALL_ACCESS, 0, name.as_ptr());
        if mapping == 0 {
            return false;
        }
        let view = MapViewOfFile(
            mapping,
            FILE_MAP_ALL_ACCESS,
            0,
            0,
            std::mem::size_of::<FpsShared>(),
        );
        if view.is_null() {
            CloseHandle(mapping);
            return false;
        }
        let shared = view as *mut FpsShared;
        let flag: i32 = if on { 1 } else { 0 };
        std::ptr::write_volatile(std::ptr::addr_of_mut!((*shared).uncap), flag);
        UnmapViewOfFile(view);
        CloseHandle(mapping);
        true
    }
}

#[cfg(not(windows))]
pub fn set_uncap(_on: bool) -> bool {
    false
}

#[cfg(not(windows))]
pub fn read() -> Option<(u32, f32)> {
    None
}
