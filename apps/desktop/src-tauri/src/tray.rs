//! Menu bar (macOS) and system tray (Windows, Linux) icon with a small
//! now-playing popover: artwork, title, progress, play/pause, skip and volume.
//! The popover only mirrors and controls the window that is playing.

use std::{
    sync::Mutex,
    time::{Duration, Instant},
};
use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Rect, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
use tauri_plugin_opener::OpenerExt;

pub const LABEL: &str = "tray";
/// A hidden popover keeps its webview briefly for quick reopening, then
/// releases it; reopening later reloads it from the embedded UI.
const RELEASE_AFTER: Duration = Duration::from_secs(45);
const ID: &str = "zoff";
const WIDTH: f64 = 340.0;
const DEFAULT_HEIGHT: f64 = 172.0;
const GAP: f64 = 6.0;
const EDGE: f64 = 8.0;

/// Where the popover hangs from, in logical pixels: the icon's centre and the
/// edge facing the screen (its bottom for a top menu bar, its top for a
/// bottom taskbar), plus the screen's horizontal bounds.
#[derive(Clone, Copy)]
struct Anchor {
    x: f64,
    y: f64,
    below: bool,
    left: f64,
    right: f64,
}

#[derive(Default)]
pub struct Tray {
    anchor: Mutex<Option<Anchor>>,
    height: Mutex<Option<f64>>,
    hidden_at: Mutex<Option<Instant>>,
}

fn anchor_from_icon(app: &AppHandle, rect: Rect) -> Option<Anchor> {
    let probe = rect.position.to_physical::<f64>(1.0);
    let monitor = app
        .monitor_from_point(probe.x, probe.y)
        .ok()
        .flatten()
        .or_else(|| app.primary_monitor().ok().flatten())?;
    let scale = monitor.scale_factor();
    let position = rect.position.to_physical::<f64>(scale);
    let size = rect.size.to_physical::<f64>(scale);
    let screen = monitor.position();
    let screen_size = monitor.size();
    let below = position.y < screen.y as f64 + screen_size.height as f64 / 2.0;
    Some(Anchor {
        x: (position.x + size.width / 2.0) / scale,
        y: if below {
            position.y + size.height
        } else {
            position.y
        } / scale,
        below,
        left: screen.x as f64 / scale,
        right: (screen.x as f64 + screen_size.width as f64) / scale,
    })
}

/// Linux reports no icon clicks or bounds: hang the popover from the top-right
/// corner of the work area, where GNOME and KDE draw their indicators.
fn fallback_anchor(app: &AppHandle) -> Option<Anchor> {
    let monitor = app.primary_monitor().ok().flatten()?;
    let scale = monitor.scale_factor();
    let area = monitor.work_area();
    let left = area.position.x as f64 / scale;
    let right = (area.position.x as f64 + area.size.width as f64) / scale;
    Some(Anchor {
        x: right - WIDTH / 2.0 - EDGE,
        y: area.position.y as f64 / scale,
        below: true,
        left,
        right,
    })
}

fn place(app: &AppHandle, window: &WebviewWindow) {
    let tray = app.state::<Tray>();
    let anchor = tray
        .anchor
        .lock()
        .ok()
        .and_then(|a| *a)
        .or_else(|| fallback_anchor(app));
    let height = tray
        .height
        .lock()
        .ok()
        .and_then(|h| *h)
        .unwrap_or(DEFAULT_HEIGHT);
    let _ = window.set_size(tauri::LogicalSize::new(WIDTH, height));
    let Some(anchor) = anchor else { return };
    let x = (anchor.x - WIDTH / 2.0)
        .min(anchor.right - WIDTH - EDGE)
        .max(anchor.left + EDGE);
    let y = if anchor.below {
        anchor.y + GAP
    } else {
        anchor.y - GAP - height
    };
    let _ = window.set_position(tauri::LogicalPosition::new(x, y));
}

fn build(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let url = format!("{}/desktop/tray", crate::ORIGIN)
        .parse()
        .expect("valid local URL");
    let external = app.clone();
    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::External(url))
        .title("Zoff")
        .user_agent(&format!("{} ZoffTray", crate::USER_AGENT))
        .initialization_script(crate::BRIDGE)
        .inner_size(WIDTH, DEFAULT_HEIGHT)
        .decorations(false)
        .transparent(true)
        .background_color(tauri::window::Color(0, 0, 0, 0))
        .shadow(true)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .skip_taskbar(true)
        .accept_first_mouse(true)
        .visible(false)
        .on_new_window(move |url, _| {
            if matches!(url.scheme(), "http" | "https") {
                let _ = external.opener().open_url(url.as_str(), None::<&str>);
            }
            tauri::webview::NewWindowResponse::Deny
        })
        .on_navigation(|url| url.origin().ascii_serialization() == crate::ORIGIN)
        .build()
}

fn show(app: &AppHandle) {
    crate::open_from_event(app, show_popover);
}

fn show_popover(app: &AppHandle) {
    let window = match app.get_webview_window(LABEL) {
        Some(window) => window,
        None => match build(app) {
            Ok(window) => window,
            Err(_) => return,
        },
    };
    place(app, &window);
    let _ = window.show();
    let _ = window.set_focus();
    push(app);
}

pub fn hide(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.hide();
        mark_hidden(app);
    }
}

fn mark_hidden(app: &AppHandle) {
    if let Ok(mut at) = app.state::<Tray>().hidden_at.lock() {
        *at = Some(Instant::now());
    }
    schedule_release(app);
}

fn toggle(app: &AppHandle, anchor: Option<Anchor>) {
    let tray = app.state::<Tray>();
    if let (Some(anchor), Ok(mut current)) = (anchor, tray.anchor.lock()) {
        *current = Some(anchor);
    }
    if let Some(window) = app.get_webview_window(LABEL) {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
            mark_hidden(app);
            return;
        }
    }
    // Clicking the icon of an open popover blurs it first, which hides it;
    // that same click must not open it again.
    let just_hidden = tray
        .hidden_at
        .lock()
        .ok()
        .and_then(|at| *at)
        .is_some_and(|at| at.elapsed() < Duration::from_millis(300));
    if !just_hidden {
        show(app);
    }
}

/// The popover closes when it loses focus, like a native menu bar extra.
pub fn blurred(window: &tauri::Window) {
    let _ = window.hide();
    mark_hidden(window.app_handle());
}

fn schedule_release(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(RELEASE_AFTER).await;
        let Some(window) = app.get_webview_window(LABEL) else {
            return;
        };
        let hidden_long_enough = app
            .state::<Tray>()
            .hidden_at
            .lock()
            .ok()
            .and_then(|at| *at)
            .is_some_and(|at| at.elapsed() >= RELEASE_AFTER);
        if hidden_long_enough && !window.is_visible().unwrap_or(true) {
            let _ = window.destroy();
        }
    });
}

/// Sends the playing window's state to the popover and the icon's tooltip.
pub fn push(app: &AppHandle) {
    let state = crate::player_state(app);
    let title = state
        .as_ref()
        .and_then(|s| s.get("title"))
        .and_then(|t| t.as_str())
        .filter(|t| !t.is_empty());
    if let Some(icon) = app.tray_by_id(ID) {
        let _ = icon.set_tooltip(Some(match title {
            Some(title) => format!("{title} · Zoff"),
            None => "Zoff".to_owned(),
        }));
    }
    let Some(window) = app.get_webview_window(LABEL) else {
        return;
    };
    let detail = serde_json::to_string(&state).unwrap_or_else(|_| "null".into());
    let _ = window.eval(format!(
        "window.dispatchEvent(new CustomEvent('zoff-tray',{{detail:{detail}}}))"
    ));
}

/// The popover sizes itself to its content.
pub fn resize(app: &AppHandle, height: f64) {
    if !height.is_finite() {
        return;
    }
    let height = height.clamp(64.0, 320.0);
    if let Ok(mut current) = app.state::<Tray>().height.lock() {
        *current = Some(height);
    }
    if let Some(window) = app.get_webview_window(LABEL) {
        place(app, &window);
    }
}

pub fn set_enabled(app: &AppHandle, enabled: bool) -> tauri::Result<()> {
    if enabled {
        if app.tray_by_id(ID).is_none() {
            install(app)?;
        }
        push(app);
        return Ok(());
    }
    hide(app);
    if let Some(icon) = app.remove_tray_by_id(ID) {
        let _ = icon.set_visible(false);
    }
    Ok(())
}

pub fn install(app: &AppHandle) -> tauri::Result<()> {
    let menu = Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, "tray-now-playing", "Now Playing", true, None::<&str>)?,
            &MenuItem::with_id(app, "tray-open", "Open Zoff", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "tray-quit", "Quit Zoff", true, None::<&str>)?,
        ],
    )?;
    // macOS tints a template image for the menu bar's appearance; Windows
    // taskbars and Linux panels are dark by default, so they get a white mark.
    #[cfg(target_os = "macos")]
    let builder = TrayIconBuilder::with_id(ID)
        .icon_templated(Image::from_bytes(include_bytes!("../icons/tray/tray.png"))?);
    #[cfg(not(target_os = "macos"))]
    let builder = TrayIconBuilder::with_id(ID).icon(Image::from_bytes(include_bytes!(
        "../icons/tray/tray-light.png"
    ))?);
    builder
        .tooltip("Zoff")
        .menu(&menu)
        // On Windows a left click restores a backgrounded main window first.
        // Linux tray hosts only support the menu.
        .show_menu_on_left_click(cfg!(target_os = "linux"))
        .on_menu_event(|app, event| match event.id().as_ref() {
            "tray-now-playing" => show(app),
            "tray-open" => {
                hide(app);
                #[cfg(windows)]
                crate::show_main(app, None);
                #[cfg(not(windows))]
                crate::focus_player(app);
            }
            "tray-quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|icon, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                rect,
                ..
            } = event
            {
                let app = icon.app_handle();
                #[cfg(windows)]
                if app.get_webview_window("main").is_none_or(|window| {
                    !window.is_visible().unwrap_or(false) || window.is_minimized().unwrap_or(true)
                }) {
                    hide(app);
                    crate::show_main(app, None);
                    return;
                }
                toggle(app, anchor_from_icon(app, rect));
            }
        })
        .build(app)?;
    Ok(())
}
