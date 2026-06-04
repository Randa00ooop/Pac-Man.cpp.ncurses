fn main() {
  cc::Build::new()
    .cpp(true)
    .file("src/game_engine_core.cpp")
    .include("src")
    .compile("game_engine_core");

  tauri_build::build()
}
