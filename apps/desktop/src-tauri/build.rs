fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "settings",
            "native_command",
            "install_title_bar",
            "update_settings",
            "accessibility",
            "share",
            "open_external",
            "now_playing",
            "floating",
            "relaunch",
            "tray_state",
            "tray_command",
            "tray_resize",
            "cast_devices",
            "cast_connect",
            "cast_send",
            "cast_disconnect",
        ]),
    ))
    .expect("desktop capabilities");
}
