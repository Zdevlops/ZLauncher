#[derive(serde::Serialize, Default, Clone)]
pub struct SystemStats {
    pub cpu_percent: f32,
    pub ram_used_gb: f32,
    pub ram_total_gb: f32,
    pub gpu_temp: Option<f32>,
    pub cpu_temp: Option<f32>,
}

#[cfg(windows)]
mod ffi {
    #[repr(C)]
    #[derive(Default)]
    pub struct MemoryStatusEx {
        pub dw_length: u32,
        pub dw_memory_load: u32,
        pub ull_total_phys: u64,
        pub ull_avail_phys: u64,
        pub ull_total_page_file: u64,
        pub ull_avail_page_file: u64,
        pub ull_total_virtual: u64,
        pub ull_avail_virtual: u64,
        pub ull_avail_extended_virtual: u64,
    }

    #[link(name = "kernel32")]
    extern "system" {
        pub fn GlobalMemoryStatusEx(buf: *mut MemoryStatusEx) -> i32;
        pub fn GetSystemTimes(idle: *mut u64, kernel: *mut u64, user: *mut u64) -> i32;
    }
}

#[cfg(windows)]
pub fn sample() -> SystemStats {
    use ffi::*;
    let mut mem = MemoryStatusEx::default();
    mem.dw_length = std::mem::size_of::<MemoryStatusEx>() as u32;

    let (mut idle1, mut kern1, mut user1) = (0u64, 0u64, 0u64);
    let (mut idle2, mut kern2, mut user2) = (0u64, 0u64, 0u64);

    unsafe {
        GetSystemTimes(&mut idle1, &mut kern1, &mut user1);
    }
    std::thread::sleep(std::time::Duration::from_millis(180));
    unsafe {
        GetSystemTimes(&mut idle2, &mut kern2, &mut user2);
        GlobalMemoryStatusEx(&mut mem);
    }

    let idle = idle2.saturating_sub(idle1) as f64;
    let total = (kern2.saturating_sub(kern1) + user2.saturating_sub(user1)) as f64;
    let cpu = if total > 0.0 {
        (((total - idle) / total) * 100.0).clamp(0.0, 100.0) as f32
    } else {
        0.0
    };

    let total_gb = mem.ull_total_phys as f32 / 1024.0 / 1024.0 / 1024.0;
    let used_gb = (mem.ull_total_phys.saturating_sub(mem.ull_avail_phys)) as f32
        / 1024.0
        / 1024.0
        / 1024.0;

    SystemStats {
        cpu_percent: cpu,
        ram_used_gb: used_gb,
        ram_total_gb: total_gb,
        gpu_temp: None,
        cpu_temp: None,
    }
}

#[cfg(not(windows))]
pub fn sample() -> SystemStats {
    SystemStats::default()
}
