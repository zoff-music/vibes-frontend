//! Menu bar (macOS) and system tray (Windows, Linux) icon with a small
//! now-playing popover: artwork, title, progress, play/pause, skip and volume.
//! The popover only mirrors and controls the window that is playing.

use std::{
    sync::{Arc, Mutex},
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Rect, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::watch;

pub const LABEL: &str = "tray";
/// A hidden popover keeps its webview briefly for quick reopening, then
/// releases it; reopening later reloads it from the embedded UI.
const RELEASE_AFTER: Duration = Duration::from_secs(3);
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
    title: Mutex<Option<String>>,
    display: Mutex<Option<watch::Sender<Display>>>,
}

#[derive(Clone)]
enum Display {
    Hidden,
    Visible(Option<Arc<crate::NowPlaying>>),
}

#[derive(serde::Serialize)]
#[serde(tag = "kind", content = "data", rename_all = "lowercase")]
pub enum Event {
    Track(Option<Arc<crate::NowPlaying>>),
    Progress(Progress),
}

#[derive(serde::Serialize)]
pub struct Progress {
    elapsed: String,
    duration: String,
    seconds: u64,
    total: u64,
    fraction: f64,
}

fn timestamp(ms: f64) -> String {
    let seconds = (ms / 1000.0) as u64;
    format!("{}:{:02}", seconds / 60, seconds % 60)
}

fn progress(state: &crate::NowPlaying, now: f64) -> Option<Progress> {
    let duration = state.duration_ms;
    if duration <= 0.0 {
        return None;
    }
    let since = if state.is_playing {
        (now - state.position_at).max(0.0)
    } else {
        0.0
    };
    let ms = (state.position_ms + since).clamp(0.0, duration);
    Some(Progress {
        elapsed: timestamp(ms),
        duration: timestamp(duration),
        seconds: (ms / 1000.0).round() as u64,
        total: (duration / 1000.0).round() as u64,
        fraction: ms / duration,
    })
}

/// Only the open popover needs a clock. Coalesce intermediate volume and
/// track reports and stop the clock on pause, hide, or disconnect.
async fn render(mut changes: watch::Receiver<Display>, client: tauri::ipc::Channel<Event>) {
    'reports: loop {
        let display = changes.borrow_and_update().clone();
        if let Display::Visible(current) = display {
            let current = current.filter(|state| track_title(Some(state)).is_some());
            if client.send(Event::Track(current.clone())).is_err() {
                return;
            }
            if let Some(state) = current {
                loop {
                    let now = SystemTime::now()
                        .duration_since(UNIX_EPOCH)
                        .unwrap_or_default();
                    let Some(value) = progress(&state, now.as_secs_f64() * 1000.0) else {
                        break;
                    };
                    let running = state.is_playing && value.fraction < 1.0;
                    if client.send(Event::Progress(value)).is_err() {
                        return;
                    }
                    if !running {
                        break;
                    }
                    tokio::select! {
                        result = changes.changed() => {
                            if result.is_err() { return; }
                            continue 'reports;
                        }
                        _ = tokio::time::sleep(Duration::from_secs(1)) => {}
                    }
                }
            }
        }
        if changes.changed().await.is_err() {
            return;
        }
    }
}

pub fn connect(window: &WebviewWindow, client: tauri::ipc::Channel<Event>) -> Result<(), String> {
    let tray = window.state::<Tray>();
    let initial = if window.is_visible().unwrap_or(false) {
        Display::Visible(crate::player_state(window.app_handle()))
    } else {
        Display::Hidden
    };
    let (send, receive) = watch::channel(initial);
    *tray.display.lock().map_err(|e| e.to_string())? = Some(send);
    tauri::async_runtime::spawn(render(receive, client));
    Ok(())
}

pub fn disconnect(app: &AppHandle) {
    if let Ok(mut client) = app.state::<Tray>().display.lock() {
        *client = None;
    }
}

fn display(app: &AppHandle, next: Display) {
    if let Ok(client) = app.state::<Tray>().display.lock() {
        if let Some(tx) = client.as_ref() {
            let _ = tx.send(next);
        }
    }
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

pub fn is_page(url: &tauri::Url) -> bool {
    url.origin().ascii_serialization() == crate::ORIGIN && url.path() == "/tray.html"
}

fn build(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let url = format!("{}/tray.html", crate::ORIGIN)
        .parse()
        .expect("valid local URL");
    let external = app.clone();
    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::External(url))
        .title("Zoff")
        .user_agent(&format!("{} ZoffTray", crate::USER_AGENT))
        .initialization_script(include_str!("../../dist/tray.js"))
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
        .on_navigation(is_page)
        .build()
}

fn show(app: &AppHandle) {
    // Don't start another webview just to offer "Open Zoff".
    if track_title(crate::player_state(app).as_deref()).is_none() {
        crate::focus_player(app);
        return;
    }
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
    if let Ok(mut at) = app.state::<Tray>().hidden_at.lock() {
        *at = None;
    }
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
        // Hiding the popover can itself cause another blur event.
        if at.is_some() {
            return;
        }
        *at = Some(Instant::now());
    }
    display(app, Display::Hidden);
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

fn track_title(state: Option<&crate::NowPlaying>) -> Option<&str> {
    state
        .and_then(|s| s.title.as_deref())
        .filter(|t| !t.is_empty())
}

/// Sends the playing window's state to the popover and the icon's tooltip.
pub fn push(app: &AppHandle) {
    let Some(icon) = app.tray_by_id(ID) else {
        return;
    };
    let state = crate::player_state(app);
    let title = track_title(state.as_deref());
    // Scrubbing and volume changes shouldn't touch the native tooltip.
    let changed = app.state::<Tray>().title.lock().is_ok_and(|mut previous| {
        if previous.as_deref() == title {
            return false;
        }
        *previous = title.map(str::to_owned);
        true
    });
    if changed {
        let _ = icon.set_tooltip(Some(match title {
            Some(title) => format!("{title} · Zoff"),
            None => "Zoff".to_owned(),
        }));
    }
    let Some(window) = app.get_webview_window(LABEL) else {
        return;
    };
    // Reopening always pushes a fresh snapshot.
    if !window.is_visible().unwrap_or(false) {
        return;
    }
    display(app, Display::Visible(state));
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
        if let Ok(mut title) = app.state::<Tray>().title.lock() {
            *title = None;
        }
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::NowPlaying;
    use tauri::ipc::{Channel, InvokeResponseBody};

    #[test]
    fn only_the_tray_document_can_subscribe() {
        let page = |path| tauri::Url::parse(&format!("{}{path}", crate::ORIGIN)).unwrap();
        assert!(is_page(&page("/tray.html")));
        assert!(!is_page(&page("/library")));
        assert!(!is_page(&page("/tray.html/other")));
        assert!(!is_page(
            &tauri::Url::parse("https://example.org/tray.html").unwrap()
        ));
    }

    #[test]
    fn progress_follows_the_anchor_only_while_playing() {
        let mut track = NowPlaying {
            duration_ms: 3_605_000.0,
            position_ms: 59_000.0,
            position_at: 1_000.0,
            ..Default::default()
        };
        let paused = progress(&track, 3_000.0).unwrap();
        assert_eq!(paused.elapsed, "0:59");
        assert_eq!(paused.duration, "60:05");
        track.is_playing = true;
        assert_eq!(progress(&track, 500.0).unwrap().seconds, 59);
        assert_eq!(progress(&track, 3_000.0).unwrap().elapsed, "1:01");
        let end = progress(&track, 4_000_000.0).unwrap();
        assert_eq!(end.seconds, end.total);
        assert_eq!(end.fraction, 1.0);
        track.duration_ms = 0.0;
        assert!(progress(&track, 3_000.0).is_none());
    }

    #[test]
    fn popover_only_receives_the_latest_visible_track_and_disconnects() {
        use std::{
            future::Future,
            pin::pin,
            task::{Context, Waker},
        };

        let (tx, changes) = watch::channel(Display::Hidden);
        let (events, mut received) = tokio::sync::mpsc::unbounded_channel();
        let channel = Channel::new(move |body| {
            let InvokeResponseBody::Json(json) = body else {
                panic!("Expected a tray event");
            };
            events
                .send(serde_json::from_str::<serde_json::Value>(&json).unwrap())
                .unwrap();
            Ok(())
        });
        let mut task = pin!(render(changes, channel));
        let mut context = Context::from_waker(Waker::noop());
        assert!(task.as_mut().poll(&mut context).is_pending());
        assert!(received.try_recv().is_err());
        tx.send(Display::Visible(None)).unwrap();
        tx.send(Display::Visible(Some(Arc::new(NowPlaying {
            title: Some("Latest".into()),
            duration_ms: 10_000.0,
            position_ms: 2_000.0,
            ..Default::default()
        }))))
        .unwrap();
        assert!(task.as_mut().poll(&mut context).is_pending());
        let track = received.try_recv().unwrap();
        assert_eq!(track["kind"], "track");
        assert_eq!(track["data"]["title"], "Latest");
        let tick = received.try_recv().unwrap();
        assert_eq!(tick["kind"], "progress");
        assert_eq!(tick["data"]["elapsed"], "0:02");
        tx.send(Display::Hidden).unwrap();
        drop(tx);
        assert!(task.as_mut().poll(&mut context).is_ready());
        assert!(received.try_recv().is_err());
    }
}
