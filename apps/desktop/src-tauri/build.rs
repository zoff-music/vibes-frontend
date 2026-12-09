fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "settings",
            "native_command",
            "update_settings",
            "accessibility",
            "share",
            "now_playing",
            "floating",
        ]),
    ))
    .expect("desktop capabilities");
}
