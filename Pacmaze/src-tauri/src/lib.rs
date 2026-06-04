use std::ffi::CString;
use std::os::raw::c_char;

// Bind native C++ symbols
extern "C" {
    fn calculate_pacman_speed_cpp(level: i32, speed_active: bool) -> f64;
    fn calculate_ghost_speed_cpp(level: i32, is_scared: bool, is_house: bool) -> f64;
    fn calculate_score_bonus_cpp(level: i32, score_type: *const c_char) -> i32;
    fn get_jungle_title_cpp(buffer: *mut c_char, max_len: i32);
}

// Implement Tauri commands linking directly to our C++ Core
#[tauri::command]
fn calculate_pacman_speed_native(level: i32, speed_active: bool) -> f64 {
    unsafe { calculate_pacman_speed_cpp(level, speed_active) }
}

#[tauri::command]
fn calculate_ghost_speed_native(level: i32, is_scared: bool, is_house: bool) -> f64 {
    unsafe { calculate_ghost_speed_cpp(level, is_scared, is_house) }
}

#[tauri::command]
fn calculate_score_bonus_native(level: i32, score_type: String) -> i32 {
    let c_str = CString::new(score_type).unwrap_or_else(|_| CString::new("").unwrap());
    unsafe { calculate_score_bonus_cpp(level, c_str.as_ptr()) }
}

#[tauri::command]
fn get_jungle_title_native() -> String {
    let mut buffer = vec![0u8; 128];
    unsafe {
        get_jungle_title_cpp(buffer.as_mut_ptr() as *mut c_char, buffer.len() as i32);
    }
    // Convert to Rust String
    if let Ok(c_str) = std::ffi::CStr::from_bytes_until_nul(&buffer) {
        c_str.to_string_lossy().into_owned()
    } else {
        "PacMaze Jungle Escape: Powered by C++ Native Core Engine".to_string()
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
        calculate_pacman_speed_native,
        calculate_ghost_speed_native,
        calculate_score_bonus_native,
        get_jungle_title_native
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
