//! Returns web content memory once Zoff goes quiet.
//!
//! WebKit keeps compiled JavaScript and decoded caches until the whole system is
//! under memory pressure. In a room, the provider player's code alone accounts
//! for tens of megabytes of that. When nothing has played for a while, Zoff asks
//! its own web content processes to release it (the same work WebKit does under
//! memory pressure). Other apps' webviews are untouched, and nothing runs while
//! audio is playing.

use std::{sync::Mutex, time::Duration};

use tauri::{async_runtime, AppHandle, Manager};

/// How long playback must have been stopped before memory is released.
const QUIET_FOR: Duration = Duration::from_secs(60);

#[derive(Default)]
pub struct IdleRelease(Mutex<Option<async_runtime::JoinHandle<()>>>);

/// Arm once per quiet period. Keep the completed handle until playback
/// resumes so volume and metadata changes cannot schedule another release.
pub fn playback_changed(app: &AppHandle) {
    let idle = app.state::<IdleRelease>();
    let Ok(mut task) = idle.0.lock() else {
        return;
    };
    if crate::anything_playing(app) || app.webview_windows().is_empty() {
        if let Some(pending) = task.take() {
            pending.abort();
        }
    } else if task.is_none() {
        let app = app.clone();
        *task = Some(async_runtime::spawn(async move {
            tokio::time::sleep(QUIET_FOR).await;
            if !crate::anything_playing(&app) {
                release(&app);
            }
        }));
    }
}

/// Asks every Zoff web content process to drop caches and compiled code.
fn release(app: &AppHandle) {
    use objc2::{msg_send, runtime::AnyObject, sel};

    for window in app.webview_windows().into_values() {
        let app = app.clone();
        let _ = window.with_webview(move |webview| unsafe {
            // A new track may have started while waiting for the UI thread.
            if crate::anything_playing(&app) {
                return;
            }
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
