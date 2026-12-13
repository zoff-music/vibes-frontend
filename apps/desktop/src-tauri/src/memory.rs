//! Returns web content memory once Zoff goes quiet.
//!
//! WebKit keeps compiled JavaScript and decoded caches until the whole system is
//! under memory pressure. In a room, the provider player's code alone accounts
//! for tens of megabytes of that. When nothing has played for a while, Zoff asks
//! its own web content processes to release it (the same work WebKit does under
//! memory pressure). Other apps' webviews are untouched, and nothing runs while
//! audio is playing.

use std::time::{Duration, Instant};

use tauri::{AppHandle, Runtime};

/// How long playback must have been stopped before memory is released.
const QUIET_FOR: Duration = Duration::from_secs(60);
const POLL: Duration = Duration::from_secs(15);

/// Releases memory each time Zoff has been quiet for [`QUIET_FOR`].
/// `playing` reports whether any window is currently playing.
pub fn watch<R: Runtime>(app: AppHandle<R>, playing: fn(&AppHandle<R>) -> bool) {
    std::thread::spawn(move || {
        let mut quiet_since = Some(Instant::now());
        let mut released = false;
        loop {
            std::thread::sleep(POLL);
            if playing(&app) {
                quiet_since = None;
                released = false;
                continue;
            }
            let since = *quiet_since.get_or_insert_with(Instant::now);
            if !released && since.elapsed() >= QUIET_FOR {
                released = true;
                release(&app);
            }
        }
    });
}

/// Asks every Zoff web content process to drop caches and compiled code.
#[cfg(target_os = "macos")]
pub fn release<R: Runtime>(app: &AppHandle<R>) {
    use objc2::{msg_send, runtime::AnyObject, sel};
    use tauri::Manager;

    for window in app.webview_windows().into_values() {
        let _ = window.with_webview(|webview| unsafe {
            let view = webview.inner() as *mut AnyObject;
            if view.is_null() {
                return;
            }
            // WebKit SPI: preparing for suspension releases memory the way a
            // memory warning does; resuming straight away keeps the page live.
            let supported: bool =
                msg_send![view, respondsToSelector: sel!(_processWillSuspendImminentlyForTesting)];
            let resumable: bool =
                msg_send![view, respondsToSelector: sel!(_processDidResumeForTesting)];
            if supported && resumable {
                let _: () = msg_send![view, _processWillSuspendImminentlyForTesting];
                let _: () = msg_send![view, _processDidResumeForTesting];
            }
        });
    }
    crate::server::relieve_memory();
}

#[cfg(not(target_os = "macos"))]
pub fn release<R: Runtime>(_app: &AppHandle<R>) {}
