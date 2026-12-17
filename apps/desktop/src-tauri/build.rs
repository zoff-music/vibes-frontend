use std::{env, path::PathBuf, process::Command};

fn link_app_intents() {
    let desktop = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("..");
    let directory = desktop.join("release/macos/intents");
    let library = directory.join("libZoffIntents.dylib");
    println!("cargo:rerun-if-changed=../macos");
    println!("cargo:rerun-if-changed={}", library.display());
    if cfg!(target_os = "macos") {
        let status = Command::new("bash")
            .arg(desktop.join("macos/build-intents.sh"))
            .status()
            .expect("build Zoff App Intents with Xcode");
        assert!(status.success(), "App Intents build failed");
    }
    assert!(library.is_file(), "Missing macOS App Intents library");
    // App Intents resolves types by name. Keep the library even though Rust
    // doesn't call its symbols, including when linking with dead stripping.
    println!(
        "cargo:rustc-link-arg=-Wl,-needed_library,{}",
        library.display()
    );
    if env::var("PROFILE").as_deref() == Ok("debug") {
        // Tauri sets the Frameworks rpath for the app. Cargo puts test
        // executables in a separate, toolchain-dependent build directory.
        println!("cargo:rustc-link-arg=-Wl,-rpath,{}", directory.display());
    }
}

fn main() {
    if env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        link_app_intents();
    }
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
            "launcher_connect",
            "launcher_reply",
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
