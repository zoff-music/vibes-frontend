fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "settings",
            "popup_app_menu",
            "install_title_bar",
            "window_idle",
            "window_action",
            "window_theme",
            "update_settings",
            "accessibility",
            "popup_menu",
            "open_external",
            "now_playing",
            "floating",
            "desktop_update",
            "tray_state",
            "tray_command",
            "tray_resize",
            "cast_devices",
            "cast_stop_discovery",
            "cast_connect",
            "cast_send",
            "cast_disconnect",
        ]),
    ))
    .expect("desktop capabilities");
}
