#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#[cfg(target_os = "macos")]
mod calls;
mod cast;
mod controls;
#[cfg(unix)]
mod launcher;
#[cfg(target_os = "macos")]
mod memory;
mod menu;
mod popup;
mod native {
    include!("../../dist/native.rs");
}
#[cfg(target_os = "macos")]
mod relaunch;
mod server;
mod sharing;
mod tray;
mod updates;
#[cfg(any(target_os = "macos", test))]
mod watchdog;
#[cfg(windows)]
mod webview2;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use tauri::{webview::PageLoadEvent, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_autostart::ManagerExt as AutostartExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_window_state::StateFlags;

const ORIGIN: &str = "http://localhost:3018";
const BRIDGE: &str = include_str!("../../dist/bridge.js");

#[cfg(target_os = "macos")]
#[link(name = "ApplicationServices", kind = "framework")]
extern "C" {
    fn AXIsProcessTrusted() -> bool;
}

fn media_keys_trusted() -> bool {
    #[cfg(target_os = "macos")]
    unsafe {
        AXIsProcessTrusted()
    }
    #[cfg(not(target_os = "macos"))]
    {
        true
    }
}

fn initial_background_color(floating: bool) -> tauri::window::Color {
    if floating {
        return native::DARK;
    }
    #[cfg(target_os = "macos")]
    if !sharing::is_dark_appearance() {
        return native::LIGHT;
    }
    native::DARK
}

fn is_allowed_embed_host(host: &str) -> bool {
    const ALLOWED_DOMAINS: &[&str] = &[
        "youtube.com",
        "youtube-nocookie.com",
        "youtu.be",
        "googlevideo.com",
        "google.com",
        "gstatic.com",
        "doubleclick.net",
        "googlesyndication.com",
        "soundcloud.com",
        "sndcdn.com",
        "recaptcha.net",
    ];
    let lower = host.to_ascii_lowercase();
    ALLOWED_DOMAINS
        .iter()
        .any(|domain| lower == *domain || lower.ends_with(&format!(".{domain}")))
}

fn default_tray_icon() -> bool {
    !cfg!(target_os = "macos")
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct Settings {
    #[serde(default)]
    default_player: bool,
    #[serde(default)]
    open_at_login: bool,
    #[serde(default)]
    media_keys_trusted: bool,
    #[serde(default = "default_tray_icon")]
    tray_icon: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            default_player: false,
            open_at_login: false,
            media_keys_trusted: false,
            tray_icon: default_tray_icon(),
        }
    }
}

struct Preferences(Mutex<Settings>);

#[derive(Default)]
struct PendingCommands(Mutex<Vec<String>>);

/// One typed report drives the menu, tray, media keys and window lifecycle.
#[derive(Clone, Default, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct NowPlaying {
    room_id: Option<String>,
    room_name: Option<String>,
    title: Option<String>,
    publisher: Option<String>,
    thumbnail_url: Option<String>,
    duration_ms: f64,
    position_ms: f64,
    position_at: f64,
    volume: f64,
    is_playing: bool,
    can_play: bool,
    can_skip: bool,
}

#[derive(Default)]
struct NowPlayingStates(Mutex<std::collections::HashMap<String, Arc<NowPlaying>>>);

/// The playing window's state, when it is in a room.
fn player_state(app: &tauri::AppHandle) -> Option<Arc<NowPlaying>> {
    let window = player(app)?;
    let states = app.state::<NowPlayingStates>();
    let states = states.0.lock().ok()?;
    states
        .get(window.label())
        .filter(|state| state.room_id.is_some())
        .cloned()
}

/// Whether any window is playing a room right now.
#[cfg(target_os = "macos")]
fn anything_playing(app: &tauri::AppHandle) -> bool {
    let states = app.state::<NowPlayingStates>();
    let Ok(states) = states.0.lock() else {
        return true;
    };
    states
        .values()
        .any(|state| state.room_id.is_some() && state.is_playing)
}

/// Brings the playing window (floating or main) forward, or opens Zoff.
fn focus_player(app: &tauri::AppHandle) {
    match player(app) {
        Some(window) => {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
        None => show_main(app, None),
    }
}

fn tray_window(window: &WebviewWindow) -> Result<(), String> {
    // IPC can supply only the origin. Check the actual top-level page as well.
    if window.label() == tray::LABEL && window.url().is_ok_and(|url| tray::is_page(&url)) {
        Ok(())
    } else {
        Err("Tray controls are only available to the tray".into())
    }
}

#[tauri::command]
fn tray_state(
    window: WebviewWindow,
    on_state: tauri::ipc::Channel<tray::Event>,
) -> Result<(), String> {
    tray_window(&window)?;
    tray::connect(&window, on_state)
}

#[tauri::command]
fn tray_command(
    app: tauri::AppHandle,
    window: WebviewWindow,
    command: String,
) -> Result<(), String> {
    tray_window(&window)?;
    if command == "open" {
        tray::hide(&app);
        focus_player(&app);
        return Ok(());
    }
    if let Some(level) = command.strip_prefix("volume:") {
        let level: u8 = level.parse().map_err(|_| "Invalid volume")?;
        if level > 100 {
            return Err("Invalid volume".into());
        }
        if let Some(target) = player(&app) {
            dispatch(&target, &format!("volume:{level}"));
        }
        return Ok(());
    }
    if !["play-pause", "next", "mute"].contains(&command.as_str()) {
        return Err("Unknown tray command".into());
    }
    run_playback_command(&app, &command)
}

#[tauri::command]
fn tray_resize(app: tauri::AppHandle, window: WebviewWindow, height: f64) -> Result<(), String> {
    tray_window(&window)?;
    tray::resize(&app, height);
    Ok(())
}

fn trusted(window: &WebviewWindow) -> Result<(), String> {
    let url = window.url().map_err(|e| e.to_string())?;
    if url.origin().ascii_serialization() == ORIGIN {
        Ok(())
    } else {
        Err("Untrusted desktop origin".into())
    }
}

fn dispatch(window: &WebviewWindow, command: &str) {
    if let Ok(value) = serde_json::to_string(command) {
        let _ = window.eval(format!(
            "window.dispatchEvent(new CustomEvent('zoff-command',{{detail:{value}}}))"
        ));
    }
}

fn player(app: &tauri::AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window("floating")
        .or_else(|| app.get_webview_window("main"))
}

/// Headsets and call apps send "play" as a call ends; it must not start a
/// room the listener paused (or reopen Zoff to resume one).
fn call_resume(app: &tauri::AppHandle, command: &str) -> bool {
    #[cfg(target_os = "macos")]
    {
        command == "play-pause" && calls::just_ended() && !anything_playing(app)
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, command);
        false
    }
}

fn sync_media_shortcuts(app: &tauri::AppHandle, enabled: bool) -> Result<bool, String> {
    let _ = app.global_shortcut().unregister_all();
    if !enabled {
        return Ok(media_keys_trusted());
    }
    let trusted_now = media_keys_trusted();
    if !trusted_now {
        return Ok(false);
    }
    // Apple keyboards send fast-forward/rewind from the F9/F7 track keys,
    // while headphones and other keyboards send next/previous. Without the
    // first pair, skipping fell through to WebKit's Now Playing session,
    // which belongs to the YouTube embed and has no next-track handler.
    for code in [
        Code::MediaPlayPause,
        Code::MediaTrackNext,
        Code::MediaTrackPrevious,
        Code::MediaFastForward,
        Code::MediaRewind,
    ] {
        let _ = app.global_shortcut().register(Shortcut::new(None, code));
    }
    Ok(true)
}

fn run_playback_command(app: &tauri::AppHandle, command: &str) -> Result<(), String> {
    if let Some(target) = player(app) {
        let state = app.state::<NowPlayingStates>();
        let active = state
            .0
            .lock()
            .map_err(|e| e.to_string())?
            .get(target.label())
            .is_some_and(|state| state.room_id.is_some());
        dispatch(
            &target,
            if command == "play-pause" && !active {
                "resume"
            } else {
                command
            },
        );
        return Ok(());
    }

    // No window open (e.g. launched in background or closed to Dock): reopen
    // main window and queue resume/command until the page finishes loading.
    let queued = if command == "play-pause" {
        "resume"
    } else {
        command
    };
    if let Ok(mut pending) = app.state::<PendingCommands>().0.lock() {
        pending.push(queued.to_owned());
    }
    show_main(app, None);
    Ok(())
}

/// Show the custom frame once the main UI is ready. The hidden native menu
/// supplies accelerators and the Zoff button's dynamic items.
#[cfg(windows)]
#[tauri::command]
fn install_title_bar(window: WebviewWindow) -> Result<(), String> {
    trusted(&window)?;
    if window.label() != "main" {
        return Err("Title bar requires the main window".into());
    }
    menu::install(&window).map_err(|e| e.to_string())?;
    window.set_decorations(false).map_err(|e| e.to_string())?;
    window.show().map_err(|e| e.to_string())
}

#[cfg(windows)]
#[tauri::command]
fn window_idle(window: WebviewWindow, idle: bool) -> Result<(), String> {
    trusted(&window)?;
    if window.label() != "main" {
        return Err("Expected the main window".into());
    }
    webview2::idle_changed(&window, idle);
    Ok(())
}

#[cfg(windows)]
#[tauri::command]
fn popup_app_menu(window: WebviewWindow, x: f64, y: f64) -> Result<(), String> {
    trusted(&window)?;
    if window.label() != "main" || !x.is_finite() || !y.is_finite() {
        return Err("Expected a position in the main window".into());
    }
    let menu = window.menu().ok_or("Application menu unavailable")?;
    window
        .popup_menu_at(&menu, tauri::LogicalPosition::new(x, y))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn settings(
    app: tauri::AppHandle,
    window: WebviewWindow,
    state: tauri::State<Preferences>,
) -> Result<Settings, String> {
    trusted(&window)?;
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    let trusted_now = media_keys_trusted();
    if current.default_player && trusted_now != current.media_keys_trusted {
        let _ = sync_media_shortcuts(&app, true);
    }
    current.media_keys_trusted = trusted_now;
    Ok(current.clone())
}

#[tauri::command]
fn update_settings(
    app: tauri::AppHandle,
    window: WebviewWindow,
    state: tauri::State<Preferences>,
    patch: serde_json::Value,
) -> Result<Settings, String> {
    trusted(&window)?;
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    let mut next = current.clone();
    if let Some(value) = patch.get("openAtLogin").and_then(|v| v.as_bool()) {
        if value {
            app.autolaunch().enable()
        } else {
            app.autolaunch().disable()
        }
        .map_err(|e| e.to_string())?;
        next.open_at_login = value;
    }
    if let Some(value) = patch.get("defaultPlayer").and_then(|v| v.as_bool()) {
        next.media_keys_trusted = sync_media_shortcuts(&app, value)?;
        next.default_player = value;
    }
    if let Some(value) = patch.get("trayIcon").and_then(|v| v.as_bool()) {
        let value = value && !cfg!(target_os = "macos");
        tray::set_enabled(&app, value).map_err(|e| e.to_string())?;
        next.tray_icon = value;
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    std::fs::write(
        dir.join("desktop.json"),
        serde_json::to_vec(&next).map_err(|e| e.to_string())?,
    )
    .map_err(|e| e.to_string())?;
    *current = next.clone();
    Ok(next)
}

#[tauri::command]
fn accessibility(app: tauri::AppHandle, window: WebviewWindow) -> Result<(), String> {
    trusted(&window)?;
    app.opener()
        .open_url(
            "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
            None::<&str>,
        )
        .map_err(|e| e.to_string())
}

/// Web and mail links the user follows in Zoff; the page cannot open them
/// itself once a native menu or an await has consumed the click.
fn external_link(raw: &str) -> Result<tauri::Url, String> {
    let url: tauri::Url = raw.parse().map_err(|_| "Invalid URL")?;
    if !matches!(url.scheme(), "http" | "https" | "mailto") {
        return Err("Only web and mail links can be opened".into());
    }
    if url.origin().ascii_serialization() == ORIGIN {
        return Err("Zoff links open in Zoff".into());
    }
    Ok(url)
}

#[tauri::command]
fn open_external(app: tauri::AppHandle, window: WebviewWindow, url: String) -> Result<(), String> {
    trusted(&window)?;
    let url = external_link(&url)?;
    app.opener()
        .open_url(url.as_str(), None::<&str>)
        .map_err(|e| e.to_string())
}

fn share(window: &WebviewWindow, url: String, anchor: Option<(f64, f64)>) -> Result<(), String> {
    trusted(window)?;
    let parsed: tauri::Url = url.parse().map_err(|_| "Invalid URL")?;
    if parsed.scheme() != "https" {
        return Err("Only HTTPS links can be opened".into());
    }
    #[cfg(target_os = "macos")]
    {
        sharing::show(window, url, anchor)
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = anchor;
        window
            .opener()
            .open_url(url, None::<&str>)
            .map_err(|e| e.to_string())
    }
}

#[tauri::command]
fn now_playing(
    app: tauri::AppHandle,
    window: WebviewWindow,
    state: NowPlaying,
) -> Result<(), String> {
    trusted(&window)?;
    if window.label() == tray::LABEL {
        return Err("The tray does not play".into());
    }
    {
        let reports = app.state::<NowPlayingStates>();
        let mut states = reports.0.lock().map_err(|e| e.to_string())?;
        if states.get(window.label()).map(Arc::as_ref) == Some(&state) {
            return Ok(());
        }
        states.insert(window.label().to_owned(), Arc::new(state));
    }
    #[cfg(target_os = "macos")]
    memory::playback_changed(&app);
    #[cfg(windows)]
    webview2::playback_changed(&window);
    menu::sync(&app);
    tray::push(&app);
    Ok(())
}

/// Desktop user agent; the shared app keys its desktop layout on `ZoffDesktop`.
/// Includes standard OS/engine tokens so analytics accurately attribute OS,
/// browser engine, and desktop device class alongside the ZoffDesktop version.
#[cfg(target_os = "macos")]
const USER_AGENT: &str = concat!(
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15 ZoffDesktop/",
    env!("CARGO_PKG_VERSION")
);
#[cfg(target_os = "windows")]
const USER_AGENT: &str = concat!(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 ZoffDesktop/",
    env!("CARGO_PKG_VERSION")
);
#[cfg(target_os = "linux")]
const USER_AGENT: &str = concat!(
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15 ZoffDesktop/",
    env!("CARGO_PKG_VERSION")
);
/// Floating player: 16:9 video over a 44pt control strip, at least YouTube's
/// 200 x 200 minimum viewport.
const FLOATING_SIZE: (f64, f64) = (480.0, 314.0);
const FLOATING_MIN: (f64, f64) = (356.0, 244.0);

#[tauri::command]
fn cast_devices(
    window: WebviewWindow,
    cast: tauri::State<'_, cast::Cast>,
    on_devices: tauri::ipc::Channel<Vec<cast::CastDevice>>,
) -> Result<(), String> {
    trusted(&window)?;
    cast.browse(window.label(), on_devices)
}

#[tauri::command]
fn cast_stop_discovery(
    window: WebviewWindow,
    cast: tauri::State<'_, cast::Cast>,
) -> Result<(), String> {
    trusted(&window)?;
    cast.stop_browsing(window.label());
    Ok(())
}

#[tauri::command]
async fn cast_connect(
    window: WebviewWindow,
    cast: tauri::State<'_, cast::Cast>,
    device_id: String,
    on_event: tauri::ipc::Channel<cast::CastEvent>,
) -> Result<cast::CastSession, String> {
    trusted(&window)?;
    cast.connect(&device_id, on_event).await
}

#[tauri::command]
async fn cast_send(
    window: WebviewWindow,
    cast: tauri::State<'_, cast::Cast>,
    message: String,
) -> Result<(), String> {
    trusted(&window)?;
    cast.send(message).await
}

#[tauri::command]
fn cast_disconnect(
    window: WebviewWindow,
    cast: tauri::State<'_, cast::Cast>,
) -> Result<(), String> {
    trusted(&window)?;
    cast.disconnect();
    Ok(())
}

/// On macOS, AppKit and WebKit require window creation on the main thread,
/// including requests from async commands like the floating player.
fn create_window(app: &tauri::AppHandle, label: &str, route: &str) -> tauri::Result<WebviewWindow> {
    #[cfg(target_os = "macos")]
    if objc2::MainThreadMarker::new().is_none() {
        let (tx, rx) = std::sync::mpsc::channel();
        let handle = app.clone();
        let (label, route) = (label.to_owned(), route.to_owned());
        app.run_on_main_thread(move || {
            let _ = tx.send(build_window(&handle, &label, &route));
        })?;
        return rx
            .recv()
            .map_err(|_| tauri::Error::FailedToReceiveMessage)?;
    }
    build_window(app, label, route)
}

fn build_window(app: &tauri::AppHandle, label: &str, route: &str) -> tauri::Result<WebviewWindow> {
    let floating = label == "floating";
    let url = format!("{ORIGIN}{route}").parse().expect("valid local URL");
    let external = app.clone();
    let nav_external = app.clone();
    let mut builder = WebviewWindowBuilder::new(app, label, WebviewUrl::External(url))
        .title(if floating { "Zoff Player" } else { "Zoff" })
        .user_agent(&if floating {
            format!("{USER_AGENT} ZoffFloating")
        } else {
            USER_AGENT.to_owned()
        })
        .initialization_script(BRIDGE)
        // Matches --theme-bg so there is no light/dark flash before first paint.
        .background_color(initial_background_color(floating))
        .on_new_window(move |url, _| {
            if matches!(url.scheme(), "http" | "https") {
                let _ = external.opener().open_url(url.as_str(), None::<&str>);
            }
            tauri::webview::NewWindowResponse::Deny
        })
        // WKWebView calls this for provider subframes too. Allow Zoff's local
        // origin and official YouTube/SoundCloud/ad embed hosts; open other
        // external links in the user's default browser.
        .on_navigation(move |url| {
            if url.origin().ascii_serialization() == ORIGIN || url.as_str() == "about:blank" {
                return true;
            }
            if url.scheme() == "https" && url.host_str().is_some_and(is_allowed_embed_host) {
                return true;
            }
            if matches!(url.scheme(), "http" | "https") {
                let _ = nav_external.opener().open_url(url.as_str(), None::<&str>);
            }
            false
        });

    #[cfg(target_os = "macos")]
    {
        use objc2::{msg_send, sel, MainThreadMarker};
        use objc2_foundation::NSString;
        use objc2_web_kit::WKWebViewConfiguration;

        let main_thread = MainThreadMarker::new().expect("windows are created on the main thread");
        // The marker verifies WebKit's main-thread requirement.
        let config = unsafe { WKWebViewConfiguration::new(main_thread) };
        // WebKit SPI controls the Activity Monitor label independently of
        // the local origin. Guard availability across macOS versions.
        unsafe {
            let supported: bool =
                msg_send![&*config, respondsToSelector: sel!(_setProcessDisplayName:)];
            if supported {
                let name = NSString::from_str("Zoff Web Content");
                let _: () = msg_send![&*config, _setProcessDisplayName: &*name];
            }
        }
        builder = builder.with_webview_configuration(config);
    }

    let pending_app = app.clone();
    builder = builder.on_page_load(move |win, payload| {
        if matches!(payload.event(), PageLoadEvent::Started) {
            // A full page navigation can discard the picker without unmounting it.
            pending_app.state::<cast::Cast>().stop_browsing(win.label());
            #[cfg(windows)]
            if !floating {
                webview2::idle_changed(&win, false);
            }
        } else if !floating {
            #[cfg(target_os = "macos")]
            memory::playback_changed(&pending_app);
            if let Ok(mut pending) = pending_app.state::<PendingCommands>().0.lock() {
                for cmd in pending.drain(..) {
                    dispatch(&win, &cmd);
                }
            }
        }
    });

    if floating {
        // Picture-in-picture: borderless, above every app and on every Space,
        // bottom-right of the screen the first time (window-state restores it
        // afterwards). Clicks act on the first click, without focusing it.
        let (width, height) = FLOATING_SIZE;
        builder = builder
            .inner_size(width, height)
            .min_inner_size(FLOATING_MIN.0, FLOATING_MIN.1)
            .decorations(false)
            .shadow(true)
            .always_on_top(true)
            .visible_on_all_workspaces(true)
            .accept_first_mouse(true)
            .maximizable(false)
            .minimizable(false)
            .focused(false)
            // Always visible while it plays; never throttle it.
            .background_throttling(tauri::utils::config::BackgroundThrottlingPolicy::Disabled);
        if let Ok(Some(monitor)) = app.primary_monitor() {
            let scale = monitor.scale_factor();
            let area = monitor.work_area();
            let x = (area.position.x as f64 + area.size.width as f64) / scale - width - 24.0;
            let y = (area.position.y as f64 + area.size.height as f64) / scale - height - 24.0;
            builder = builder.position(x, y);
        }
    } else {
        builder = builder
            .inner_size(1360.0, 880.0)
            .min_inner_size(900.0, 600.0)
            // A minimized room keeps playing; WebKit may throttle it but must
            // not suspend it.
            .background_throttling(tauri::utils::config::BackgroundThrottlingPolicy::Throttle);
    }
    #[cfg(target_os = "macos")]
    if !floating {
        builder = builder
            .title_bar_style(tauri::TitleBarStyle::Overlay)
            .hidden_title(true)
            .traffic_light_position(tauri::LogicalPosition::new(16.0, 19.0));
    }
    #[cfg(windows)]
    if !floating {
        // Restore the saved client size with the final frame. Removing the
        // caption after restoring added its height again on every launch.
        let main = builder
            .visible(false)
            .decorations(false)
            .shadow(true)
            .build()?;
        webview2::fit_saved_height(&main);
        webview2::follow_minimize(&main);
        let fallback = main.clone();
        tauri::async_runtime::spawn(async move {
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;
            let _ = fallback.clone().run_on_main_thread(move || {
                if matches!(fallback.is_visible(), Ok(false)) {
                    let _ = fallback.set_decorations(true);
                    let _ = fallback.show();
                }
            });
        });
        return Ok(main);
    }
    let window = builder.build()?;
    #[cfg(target_os = "linux")]
    if !floating {
        // All windows share the WebKit context. Zoff navigates within one
        // app and doesn't need a general-purpose browser's page cache.
        window.with_webview(|view| {
            use webkit2gtk::{CacheModel, WebContextExt, WebViewExt};
            if let Some(context) = view.inner().context() {
                context.set_cache_model(CacheModel::DocumentBrowser);
            }
        })?;
    }
    #[cfg(not(windows))]
    if !floating {
        menu::install(&window)?;
    }
    Ok(window)
}

/// `--route=/path` opens the main window at a local route (also used by a
/// second launch, which hands its arguments to the running app).
fn route_arg(args: &[String]) -> Option<String> {
    args.iter()
        .find_map(|arg| arg.strip_prefix("--route="))
        .filter(|route| route.starts_with('/') && !route.starts_with("//"))
        .map(str::to_owned)
}

/// On Windows the single-instance and tray callbacks run inside native
/// message handlers. WebView2 creation can deadlock until the handler returns.
fn open_from_event(app: &tauri::AppHandle, open: impl FnOnce(&tauri::AppHandle) + Send + 'static) {
    #[cfg(windows)]
    {
        let app = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            // Only workers wait here. Recheck for an existing window inside
            // the lock so two quick launches cannot build the same webview.
            static OPEN: Mutex<()> = Mutex::new(());
            let _guard = OPEN.lock().unwrap_or_else(|err| err.into_inner());
            open(&app);
        });
    }
    #[cfg(not(windows))]
    open(app);
}

fn show_main(app: &tauri::AppHandle, route: Option<String>) {
    open_from_event(app, move |app| match app.get_webview_window("main") {
        Some(main) => {
            if let Some(route) = route {
                if let Ok(url) = format!("{ORIGIN}{route}").parse() {
                    let _ = main.navigate(url);
                }
            }
            let _ = main.unminimize();
            let _ = main.show();
            let _ = main.set_focus();
        }
        None => {
            if let Err(err) = create_window(app, "main", route.as_deref().unwrap_or("/library")) {
                eprintln!("Failed to open Zoff: {err}");
            }
        }
    });
}

/// Restarts into an installed update as the same Dock app, not a second copy.
fn restart(app: &tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let binary = tauri::process::current_binary(&app.env()).map_err(|e| e.to_string())?;
        if let Some(bundle) = relaunch::bundle(&binary) {
            relaunch::after_exit(bundle).map_err(|e| e.to_string())?;
            app.exit(0);
            return Ok(());
        }
    }
    app.restart()
}

#[tauri::command]
async fn floating(
    app: tauri::AppHandle,
    window: WebviewWindow,
    action: String,
    room_id: Option<String>,
) -> Result<(), String> {
    trusted(&window)?;
    match action.as_str() {
        "open" => {
            let id = room_id.ok_or("Room required")?;
            let mut url: tauri::Url = format!("{ORIGIN}/").parse().map_err(|_| "Invalid origin")?;
            url.path_segments_mut()
                .map_err(|_| "Invalid path")?
                .push(&id);
            if let Some(existing) = app.get_webview_window("floating") {
                existing.navigate(url).map_err(|e| e.to_string())?;
                let _ = existing.unminimize();
                let _ = existing.show();
            } else {
                let win = create_window(&app, "floating", url.path()).map_err(|e| e.to_string())?;
                let _ = win.show();
            }
        }
        "close" => {
            if let Some(win) = app.get_webview_window("floating") {
                win.close().map_err(|e| e.to_string())?;
            }
        }
        "return" => {
            let url = window.url().map_err(|e| e.to_string())?;
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.unminimize();
                main.show().map_err(|e| e.to_string())?;
                main.set_focus().map_err(|e| e.to_string())?;
                dispatch(
                    &main,
                    &format!("room:{}", url.path().trim_start_matches('/')),
                );
            } else {
                create_window(&app, "main", url.path()).map_err(|e| e.to_string())?;
            }
            if window.label() == "floating" {
                let _ = window.close();
            } else if let Some(floating_win) = app.get_webview_window("floating") {
                let _ = floating_win.close();
            }
        }
        _ => return Err("Unknown floating action".into()),
    }
    Ok(())
}

fn main() {
    // A launcher is a short-lived client. Never activate a second app window.
    #[cfg(unix)]
    if std::env::args().nth(1).as_deref() == Some("--launcher") {
        launcher::cli(std::env::args().skip(2).collect());
    }

    // The loopback server and Cast mostly wait for I/O. Share two workers
    // with Tauri instead of starting one per logical CPU at login.
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(2)
        .enable_all()
        .build()
        .expect("Unable to start the desktop runtime");
    tauri::async_runtime::set(runtime.handle().clone());

    let mut context = tauri::generate_context!();
    let ui = server::take_ui(&mut context);
    let saved = StateFlags::all().difference(StateFlags::VISIBLE);
    // The Windows frame follows the UI lifecycle, never a previous launch.
    #[cfg(windows)]
    let saved = saved.difference(StateFlags::DECORATIONS);
    tauri::Builder::default()
        // A second launch focuses this one instead of failing on the server port.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            show_main(app, route_arg(&args));
        }))
        .manage(PendingCommands::default())
        .manage(NowPlayingStates::default())
        .manage(tray::Tray::default())
        .manage(popup::Popup::default())
        .manage(updates::Updates::default())
        .manage(cast::Cast::default())
        .on_menu_event(menu::handle)
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_denylist(&[tray::LABEL])
                .with_state_flags(saved)
                .build(),
        )
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .args(["--background"])
                .build(),
        )
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let command = match shortcut.key {
                            Code::MediaTrackNext | Code::MediaFastForward => "next",
                            Code::MediaTrackPrevious | Code::MediaRewind => "previous",
                            _ => "play-pause",
                        };
                        if call_resume(app, command) {
                            return;
                        }
                        let _ = run_playback_command(app, command);
                    }
                })
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            settings,
            #[cfg(windows)]
            popup_app_menu,
            #[cfg(windows)]
            install_title_bar,
            #[cfg(windows)]
            window_idle,
            controls::window_action,
            controls::window_theme,
            update_settings,
            accessibility,
            popup::popup_menu,
            open_external,
            now_playing,
            #[cfg(unix)]
            launcher::launcher_connect,
            #[cfg(unix)]
            launcher::launcher_reply,
            floating,
            updates::desktop_update,
            tray_state,
            tray_command,
            tray_resize,
            cast_devices,
            cast_stop_discovery,
            cast_connect,
            cast_send,
            cast_disconnect
        ])
        .setup(|app| {
            // The UI is embedded in this binary and served from loopback; a
            // taken port (another copy of Zoff or an unrelated server) fails
            // startup rather than loading someone else's pages.
            let listener = server::bind()
                .map_err(|e| format!("Cannot start Zoff: port {} is in use ({e})", server::PORT))?;
            server::start(ui, listener)?;
            #[cfg(unix)]
            if let Err(error) = launcher::start(app.handle()) {
                eprintln!("Zoff launcher unavailable: {error}");
            }
            #[cfg(target_os = "macos")]
            {
                app.manage(watchdog::Watchdog::default());
                app.manage(memory::IdleRelease::default());
                watchdog::watch(app.handle().clone());
                let handle = app.handle().clone();
                calls::watch(move || {
                    for label in ["main", "floating"] {
                        if let Some(window) = handle.get_webview_window(label) {
                            dispatch(&window, "call-ended");
                        }
                    }
                });
            }
            let file = app.path().app_data_dir()?.join("desktop.json");
            let mut settings: Settings = std::fs::read(file)
                .ok()
                .and_then(|v| serde_json::from_slice(&v).ok())
                .unwrap_or_default();
            // macOS already exposes Now Playing. Do not restore the old,
            // duplicate Zoff menu-bar player from saved preferences.
            settings.tray_icon &= !cfg!(target_os = "macos");
            settings.open_at_login = app.autolaunch().is_enabled().unwrap_or(false);
            settings.media_keys_trusted =
                sync_media_shortcuts(app.handle(), settings.default_player)
                    .unwrap_or_else(|_| media_keys_trusted());
            let show_tray = settings.tray_icon;
            app.manage(Preferences(Mutex::new(settings)));
            if show_tray {
                tray::set_enabled(app.handle(), true)?;
            }
            let args: Vec<String> = std::env::args().collect();
            let background = args.iter().any(|arg| arg == "--background");
            // Open-at-login defers the webview until the user opens Zoff
            // or presses Play.
            if !background {
                let route = route_arg(&args).unwrap_or_else(|| "/library".to_owned());
                create_window(app.handle(), "main", &route)?;
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            #[cfg(target_os = "macos")]
            if window.label() == "main" && matches!(event, tauri::WindowEvent::Focused(true)) {
                window.app_handle().state::<watchdog::Watchdog>().focus();
            }
            #[cfg(windows)]
            if window.label() == "main" {
                if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                    // X and Alt+F4 quit even with a tray or floating window.
                    // Minimize never requests a close.
                    api.prevent_close();
                    window.app_handle().exit(0);
                    return;
                }
            }
            if window.label() == tray::LABEL {
                if matches!(event, tauri::WindowEvent::Focused(false)) {
                    tray::blurred(window);
                } else if matches!(event, tauri::WindowEvent::Destroyed) {
                    tray::disconnect(window.app_handle());
                }
                return;
            }
            if matches!(event, tauri::WindowEvent::Destroyed) {
                #[cfg(unix)]
                window.state::<launcher::Launcher>().detach(window.label());
                if window.label() == "main" {
                    window.app_handle().state::<updates::Updates>().detach();
                }
                window
                    .app_handle()
                    .state::<cast::Cast>()
                    .stop_browsing(window.label());
                // A closed window's webview state is gone; return its memory.
                #[cfg(target_os = "macos")]
                tauri::async_runtime::spawn(async {
                    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                    server::relieve_memory();
                });
                if let Ok(mut states) = window.app_handle().state::<NowPlayingStates>().0.lock() {
                    states.remove(window.label());
                }
                #[cfg(target_os = "macos")]
                memory::playback_changed(window.app_handle());
                menu::sync(window.app_handle());
                tray::push(window.app_handle());
                #[cfg(target_os = "macos")]
                if window.label() == "main" {
                    window.app_handle().state::<watchdog::Watchdog>().reset();
                }
                if window.label() == "floating" {
                    if let Some(main) = window.app_handle().get_webview_window("main") {
                        dispatch(&main, "floating-closed");
                    }
                }
            }
        })
        .build(context)
        .expect("Unable to start Zoff")
        .run(|app, event| match event {
            // Only implicit last-window exits can stay in the background.
            // Explicit quits (including the Windows main close) have a code.
            tauri::RunEvent::ExitRequested {
                code: None, api, ..
            } => {
                #[cfg(target_os = "macos")]
                api.prevent_exit();
                #[cfg(not(target_os = "macos"))]
                {
                    let keep_running = app
                        .try_state::<Preferences>()
                        .and_then(|prefs| {
                            prefs.0.lock().ok().map(|s| s.tray_icon || s.default_player)
                        })
                        .unwrap_or(false);
                    if keep_running {
                        api.prevent_exit();
                    }
                }
            }
            #[cfg(target_os = "macos")]
            tauri::RunEvent::Reopen { .. } => show_main(app, None),
            _ => {}
        });
}

#[cfg(test)]
mod tests {
    use super::{external_link, Settings};

    #[test]
    fn opens_only_outside_web_and_mail_links() {
        assert!(external_link("https://zoff.me/faq").is_ok());
        assert!(external_link("https://www.youtube.com/watch?v=abc").is_ok());
        assert!(external_link("mailto:hello@example.com").is_ok());
        assert!(external_link("http://localhost:3018/library").is_err());
        assert!(external_link("file:///etc/hosts").is_err());
        assert!(external_link("javascript:alert(1)").is_err());
        assert!(external_link("not a url").is_err());
    }

    #[test]
    fn tray_icon_defaults_to_platform_controls() {
        assert_eq!(Settings::default().tray_icon, !cfg!(target_os = "macos"));
        let legacy: Settings =
            serde_json::from_str(r#"{"defaultPlayer":true,"openAtLogin":false}"#).unwrap();
        assert_eq!(legacy.tray_icon, !cfg!(target_os = "macos"));
        assert!(legacy.default_player);
        let disabled: Settings = serde_json::from_str(r#"{"trayIcon":false}"#).unwrap();
        assert!(!disabled.tray_icon);
    }
}
