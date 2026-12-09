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
            "tray_state",
            "tray_command",
            "tray_resize",
        ]),
    ))
    .expect("desktop capabilities");
}
