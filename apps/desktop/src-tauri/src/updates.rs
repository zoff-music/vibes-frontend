//! A single native updater owns the signed release and its download. The
//! webview receives only the fields it displays and whole-percent changes.

use serde::{Deserialize, Serialize};
use std::{sync::Mutex, time::Duration};
use tauri::{async_runtime, ipc::Channel, AppHandle, Manager, WebviewWindow};
use tauri_plugin_updater::{Update, UpdaterExt};

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
enum Status {
    Idle,
    Checking,
    Available,
    Downloading,
    Installing,
    Error,
    Disabled,
}

#[derive(Clone, Serialize)]
pub struct Snapshot {
    status: Status,
    version: Option<String>,
    notes: Option<String>,
    progress: Option<u8>,
    message: String,
}

struct Session<T> {
    snapshot: Snapshot,
    pending: Option<T>,
    client: Option<Channel<Snapshot>>,
    timer: Option<async_runtime::JoinHandle<()>>,
}

impl<T> Session<T> {
    fn new(enabled: bool) -> Self {
        Self {
            snapshot: Snapshot {
                status: if enabled {
                    Status::Idle
                } else {
                    Status::Disabled
                },
                version: None,
                notes: None,
                progress: None,
                message: if enabled {
                    "Check for a newer version of Zoff."
                } else {
                    "Updates are available in signed release builds."
                }
                .into(),
            },
            pending: None,
            client: None,
            timer: None,
        }
    }

    fn send(&self) {
        if let Some(client) = &self.client {
            let _ = client.send(self.snapshot.clone());
        }
    }

    fn publish(&mut self, status: Status, message: impl Into<String>) {
        self.snapshot.status = status;
        self.snapshot.message = message.into();
        self.snapshot.progress = None;
        self.send();
    }

    fn begin_check(&mut self) -> bool {
        if !matches!(
            self.snapshot.status,
            Status::Idle | Status::Available | Status::Error
        ) {
            return false;
        }
        self.publish(Status::Checking, "Checking for updates…");
        true
    }

    fn available(&mut self, update: T, version: String, notes: Option<String>) {
        self.pending = Some(update);
        self.snapshot.version = Some(version.clone());
        self.snapshot.notes = notes;
        self.publish(Status::Available, format!("Zoff {version} is available."));
    }

    fn up_to_date(&mut self) {
        self.pending = None;
        self.snapshot.version = None;
        self.snapshot.notes = None;
        self.publish(Status::Idle, "You’re up to date.");
    }

    fn check_failed(&mut self) {
        if let (Some(_), Some(version)) = (&self.pending, &self.snapshot.version) {
            self.publish(Status::Available, format!("Zoff {version} is available."));
        } else {
            self.publish(
                Status::Error,
                "Could not check for updates. Zoff will try again later.",
            );
        }
    }

    fn begin_install(&mut self) -> Option<T> {
        if self.snapshot.status != Status::Available {
            return None;
        }
        let version = self.snapshot.version.as_ref()?;
        let update = self.pending.take()?;
        self.publish(Status::Downloading, format!("Downloading Zoff {version}…"));
        Some(update)
    }

    fn install_failed(&mut self, update: T) {
        self.pending = Some(update);
        self.publish(
            Status::Available,
            "The update could not be installed. Check your connection and try again.",
        );
    }

    fn restart_failed(&mut self) {
        self.snapshot.version = None;
        self.snapshot.notes = None;
        self.publish(
            Status::Error,
            "Update installed. Quit and reopen Zoff to finish.",
        );
    }
}

pub struct Updates(Mutex<Session<Update>>);

impl Default for Updates {
    fn default() -> Self {
        let enabled = option_env!("ZOFF_DESKTOP_RELEASE") == Some("1");
        Self(Mutex::new(Session::new(enabled)))
    }
}

impl Updates {
    fn session(&self) -> std::sync::MutexGuard<'_, Session<Update>> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn detach(&self) {
        let mut session = self.session();
        session.client = None;
        if let Some(timer) = session.timer.take() {
            timer.abort();
        }
    }
}

async fn check(app: &AppHandle) {
    let updates = app.state::<Updates>();
    if !updates.session().begin_check() {
        return;
    }
    let result = match app
        .updater_builder()
        .timeout(Duration::from_secs(20))
        .build()
    {
        Ok(updater) => updater.check().await,
        Err(e) => Err(e),
    };
    let mut session = updates.session();
    match result {
        Ok(Some(mut update)) => {
            let version = update.version.clone();
            let notes = update.body.take();
            // The installer only needs the selected platform, not the entire feed.
            update.raw_json = serde_json::Value::Null;
            session.available(update, version, notes);
        }
        Ok(None) => session.up_to_date(),
        Err(_) => session.check_failed(),
    }
}

pub fn request_check(app: &AppHandle) {
    let app = app.clone();
    async_runtime::spawn(async move { check(&app).await });
}

fn percent(received: u64, total: Option<u64>) -> Option<u8> {
    let total = total.filter(|&n| n > 0)?;
    Some(
        ((received as f64 / total as f64) * 100.0)
            .round()
            .min(100.0) as u8,
    )
}

async fn install(app: &AppHandle) {
    let updates = app.state::<Updates>();
    let Some(update) = updates.session().begin_install() else {
        return;
    };
    let mut received = 0u64;
    let mut last = None;
    // The plugin verifies the download with the bundled public key before
    // calling its platform installer. No bytes cross the webview bridge.
    let result = update
        .download_and_install(
            |size, total| {
                received = received.saturating_add(size as u64);
                let progress = percent(received, total);
                if progress != last {
                    last = progress;
                    let mut session = updates.session();
                    session.snapshot.progress = progress;
                    session.send();
                }
            },
            || {
                updates
                    .session()
                    .publish(Status::Installing, "Installing and restarting…")
            },
        )
        .await;
    if result.is_err() {
        updates.session().install_failed(update);
        return;
    }
    updates.session().publish(Status::Installing, "Restarting…");
    if crate::restart(app).is_err() {
        updates.session().restart_failed();
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Action {
    Connect,
    Check,
    Install,
}

#[tauri::command]
pub async fn desktop_update(
    window: WebviewWindow,
    action: Action,
    on_state: Option<tauri::ipc::JavaScriptChannelId>,
) -> Result<(), String> {
    crate::trusted(&window)?;
    if window.label() != "main" {
        return Err("Updates require the main window".into());
    }
    let app = window.app_handle();
    match action {
        Action::Check => check(app).await,
        Action::Install => install(app).await,
        Action::Connect => {
            let updates = app.state::<Updates>();
            let mut session = updates.session();
            let client = on_state
                .ok_or("Missing update channel")?
                .channel_on(window.as_ref().clone());
            client
                .send(session.snapshot.clone())
                .map_err(|e| e.to_string())?;
            if session.snapshot.status == Status::Disabled {
                return Ok(());
            }
            session.client = Some(client);
            if session.timer.is_none() {
                let app = app.clone();
                session.timer = Some(async_runtime::spawn(async move {
                    tokio::time::sleep(Duration::from_secs(15)).await;
                    loop {
                        request_check(&app);
                        tokio::time::sleep(Duration::from_secs(3600)).await;
                    }
                }));
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn local_builds_never_check_or_install() {
        let mut session = Session::<u8>::new(false);
        assert!(!session.begin_check());
        assert!(session.begin_install().is_none());
        assert_eq!(session.snapshot.status, Status::Disabled);
    }

    #[test]
    fn checks_are_serialized_and_newer_releases_wait_for_a_click() {
        let mut session = Session::new(true);
        assert!(session.begin_install().is_none());
        assert!(session.begin_check());
        assert!(!session.begin_check());
        session.available(1, "0.3.0".into(), Some("Release notes".into()));
        assert_eq!(session.snapshot.status, Status::Available);
        assert_eq!(session.snapshot.notes.as_deref(), Some("Release notes"));
        assert!(session.begin_check());
        assert!(session.begin_install().is_none());
        session.check_failed();
        assert_eq!(session.begin_install(), Some(1));
        assert!(!session.begin_check());
        assert!(session.begin_install().is_none());
        session.install_failed(1);
        assert_eq!(session.begin_install(), Some(1));
    }

    #[test]
    fn restart_failure_does_not_offer_an_already_installed_update() {
        let mut session = Session::new(true);
        session.available(1, "0.3.0".into(), Some("Release notes".into()));
        assert_eq!(session.begin_install(), Some(1));
        session.restart_failed();
        assert!(session.snapshot.version.is_none() && session.snapshot.notes.is_none());
        assert!(session.begin_check());
        session.check_failed();
        assert_eq!(session.snapshot.status, Status::Error);
        assert!(session.begin_install().is_none());
    }

    #[test]
    fn a_current_release_drops_the_pending_download() {
        let mut session = Session::new(true);
        session.check_failed();
        assert_eq!(session.snapshot.status, Status::Error);
        session.available(1, "0.3.0".into(), Some("Release notes".into()));
        session.up_to_date();
        assert!(session.pending.is_none() && session.snapshot.notes.is_none());
        assert!(session.begin_install().is_none());
        assert_eq!(session.snapshot.status, Status::Idle);
    }

    #[test]
    fn progress_is_indeterminate_or_a_bounded_whole_percent() {
        assert_eq!(percent(1, None), None);
        assert_eq!(percent(1, Some(0)), None);
        assert_eq!(percent(10, Some(300)), Some(3));
        assert_eq!(percent(11, Some(300)), Some(4));
        assert_eq!(percent(301, Some(300)), Some(100));
    }
}
