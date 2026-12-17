//! While you look at the main window, Zoff pings its page every few seconds.
//! A page stuck in a loop never answers, and nothing in it can respond,
//! Settings and updates included. A native alert then offers to reopen the
//! window in Library or to check for an update, neither of which needs the
//! page.
#![cfg_attr(not(target_os = "macos"), allow(dead_code))]

use std::sync::Mutex;
use std::time::{Duration, Instant};

/// How long a window you are looking at may go without answering.
const UNRESPONSIVE: Duration = Duration::from_secs(12);

#[derive(Default)]
pub struct Watchdog {
    beats: Mutex<Beats>,
    focused: tokio::sync::Notify,
}

#[derive(Default)]
struct Beats {
    /// The page's last answer.
    beat: Option<Instant>,
    /// Since when the window has been in front of you, without an alert.
    attended: Option<Instant>,
}

impl Watchdog {
    pub fn beat(&self) {
        if let Ok(mut beats) = self.beats.lock() {
            beats.beat = Some(Instant::now());
        }
    }

    /// A new main window starts over.
    pub fn reset(&self) {
        if let Ok(mut beats) = self.beats.lock() {
            *beats = Beats::default();
        }
    }

    pub fn focus(&self) {
        self.focused.notify_one();
    }

    /// Whether the window in front of you has stopped answering. A window you
    /// just came back to gets a full grace period.
    fn frozen(&self, attending: bool, now: Instant) -> bool {
        let Ok(mut beats) = self.beats.lock() else {
            return false;
        };
        if !attending {
            beats.attended = None;
            return false;
        }
        let since = *beats.attended.get_or_insert(now);
        stalled(beats.beat, since, now)
    }
}

fn stalled(beat: Option<Instant>, since: Instant, now: Instant) -> bool {
    let last = beat.map_or(since, |beat| beat.max(since));
    now.duration_since(last) >= UNRESPONSIVE
}

#[cfg(target_os = "macos")]
pub fn watch(app: tauri::AppHandle) {
    use tauri::Manager;

    tauri::async_runtime::spawn(async move {
        let watchdog = app.state::<Watchdog>();
        loop {
            tokio::time::sleep(Duration::from_secs(2)).await;
            let main = app.get_webview_window("main").filter(|main| {
                main.is_focused().unwrap_or(false)
                    && main.is_visible().unwrap_or(false)
                    && !main.is_minimized().unwrap_or(true)
            });
            let Some(main) = main else {
                // Stay asleep while closed, minimized or in the background.
                watchdog.frozen(false, Instant::now());
                watchdog.focused.notified().await;
                continue;
            };
            // Runs between the page's own tasks, so a page stuck in one never answers.
            let handle = app.clone();
            let _ = main.eval_with_callback("0", move |_| handle.state::<Watchdog>().beat());
            if !watchdog.frozen(true, Instant::now()) {
                continue;
            }
            let choice = alert(
                &app,
                "Zoff isn't responding",
                "The window stopped responding. Reopen it in your Library, or check for an update that fixes this.",
                &["Reopen in Library", "Check for Updates", "Wait"],
            )
            .await;
            match choice {
                Some(0) => reopen(&app).await,
                Some(1) => update(&app).await,
                _ => {}
            }
            // Ask again only after another full grace period.
            app.state::<Watchdog>().frozen(false, Instant::now());
        }
    });
}

/// A native alert; resolves with the index of the button chosen.
#[cfg(target_os = "macos")]
async fn alert(app: &tauri::AppHandle, title: &str, text: &str, buttons: &[&str]) -> Option<usize> {
    use objc2::MainThreadMarker;
    use objc2_app_kit::{NSAlert, NSAlertFirstButtonReturn};
    use objc2_foundation::NSString;

    let (tx, rx) = tokio::sync::oneshot::channel();
    let title = title.to_owned();
    let text = text.to_owned();
    let buttons: Vec<String> = buttons.iter().map(|&button| button.to_owned()).collect();
    app.run_on_main_thread(move || {
        let Some(mtm) = MainThreadMarker::new() else {
            return;
        };
        let alert = NSAlert::new(mtm);
        alert.setMessageText(&NSString::from_str(&title));
        alert.setInformativeText(&NSString::from_str(&text));
        for button in &buttons {
            alert.addButtonWithTitle(&NSString::from_str(button));
        }
        let response = alert.runModal();
        let _ = tx.send(usize::try_from(response - NSAlertFirstButtonReturn).ok());
    })
    .ok()?;
    rx.await.ok().flatten()
}

/// Replaces the frozen window with a fresh one that opens on Library.
#[cfg(target_os = "macos")]
async fn reopen(app: &tauri::AppHandle) {
    use tauri::Manager;

    if let Some(main) = app.get_webview_window("main") {
        let _ = main.destroy();
    }
    for _ in 0..40 {
        if app.get_webview_window("main").is_none() {
            break;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    app.state::<Watchdog>().reset();
    let _ = crate::create_window(app, "main", "/library?safe");
}

#[cfg(target_os = "macos")]
async fn update(app: &tauri::AppHandle) {
    use tauri_plugin_updater::UpdaterExt;

    let checked = match app.updater() {
        Ok(updater) => updater.check().await.map_err(|e| e.to_string()),
        Err(e) => Err(e.to_string()),
    };
    match checked {
        Ok(Some(update)) => {
            let title = format!("Zoff {} is available", update.version);
            let install = alert(
                app,
                &title,
                "Install it now? Zoff restarts when it is done.",
                &["Install and Restart", "Later"],
            )
            .await;
            if install != Some(0) {
                return;
            }
            let installed = update
                .download_and_install(|_, _| {}, || {})
                .await
                .map_err(|e| e.to_string())
                .and_then(|()| crate::restart(app));
            if let Err(e) = installed {
                alert(app, "The update did not install", &e, &["OK"]).await;
            }
        }
        Ok(None) => {
            let choice = alert(
                app,
                "Zoff is up to date",
                "Reopen the window in your Library to keep going.",
                &["Reopen in Library", "Wait"],
            )
            .await;
            if choice == Some(0) {
                reopen(app).await;
            }
        }
        Err(e) => {
            alert(app, "Zoff could not check for updates", &e, &["OK"]).await;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{stalled, Watchdog, UNRESPONSIVE};
    use std::time::{Duration, Instant};

    #[test]
    fn a_window_is_frozen_after_a_grace_period_without_answers() {
        let start = Instant::now();
        let later = |seconds| start + Duration::from_secs(seconds);
        assert!(!stalled(None, start, later(5)));
        assert!(stalled(None, start, start + UNRESPONSIVE));
        assert!(!stalled(Some(later(10)), start, later(20)));
        assert!(stalled(Some(later(10)), start, later(23)));
        // An old answer does not count against a window you just came back to.
        assert!(!stalled(Some(start), later(60), later(65)));
    }

    #[test]
    fn coming_back_to_the_window_restarts_the_grace_period() {
        let dog = Watchdog::default();
        let start = Instant::now();
        dog.beat();
        assert!(!dog.frozen(true, start));
        assert!(dog.frozen(true, start + UNRESPONSIVE + Duration::from_secs(1)));
        assert!(!dog.frozen(false, start + Duration::from_secs(60)));
        assert!(!dog.frozen(true, start + Duration::from_secs(61)));
    }
}
