//! Native controls operate on the invoking window. The tray follows
//! the main window's theme and cannot issue window actions.

use serde::Deserialize;
use tauri::{Manager, Theme, WebviewWindow};

#[tauri::command]
pub async fn window_theme(window: WebviewWindow, dark: bool) -> Result<(), String> {
    crate::trusted(&window)?;
    let theme = if dark { Theme::Dark } else { Theme::Light };
    if window.label() == "main" {
        let color = if dark {
            crate::native::DARK
        } else {
            crate::native::LIGHT
        };
        let _ = window.set_background_color(Some(color));
        if let Some(tray) = window.get_webview_window(crate::tray::LABEL) {
            #[cfg(windows)]
            let _ = tray.set_theme(Some(theme));
            // The shared theme script handles first paint. An already open
            // popover has no theme store or system appearance listener.
            let _ = tray.eval(format!(
                "document.documentElement.classList.toggle('dark',{dark});\
                 document.documentElement.classList.toggle('theme-light',{});",
                !dark
            ));
        }
    }
    window.set_theme(Some(theme)).map_err(|e| e.to_string())
}

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum WindowAction {
    Drag,
    ToggleMaximize,
    EnterCinema,
    ExitCinema,
    #[cfg(windows)]
    Minimize,
    #[cfg(windows)]
    Close,
    #[cfg(windows)]
    IsMaximized,
}

impl WindowAction {
    fn allowed(&self, label: &str) -> bool {
        match self {
            #[cfg(windows)]
            Self::Minimize | Self::Close | Self::IsMaximized => label == "main",
            _ => matches!(label, "main" | "floating"),
        }
    }

    fn apply(self, window: WebviewWindow) -> tauri::Result<Option<bool>> {
        match self {
            Self::Drag => window.start_dragging()?,
            Self::ToggleMaximize if window.is_maximized()? => window.unmaximize()?,
            Self::ToggleMaximize => window.maximize()?,
            Self::EnterCinema => {
                // Tell the page whether it owns fullscreen, so an existing
                // fullscreen session survives leaving cinema mode.
                let enter = !window.is_fullscreen()?;
                if enter {
                    window.set_fullscreen(true)?;
                }
                return Ok(Some(enter));
            }
            Self::ExitCinema => window.set_fullscreen(false)?,
            #[cfg(windows)]
            Self::Minimize => window.minimize()?,
            #[cfg(windows)]
            Self::Close => window.close()?,
            #[cfg(windows)]
            Self::IsMaximized => return window.is_maximized().map(Some),
        }
        Ok(None)
    }
}

#[tauri::command]
pub async fn window_action(
    window: WebviewWindow,
    action: WindowAction,
) -> Result<Option<bool>, String> {
    crate::trusted(&window)?;
    if !action.allowed(window.label()) {
        return Err("Action unavailable for this window".into());
    }
    action.apply(window).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::WindowAction;

    fn action(name: &str) -> WindowAction {
        serde_json::from_value(serde_json::Value::from(name)).unwrap()
    }

    #[test]
    fn window_controls_stay_scoped_to_their_callers() {
        for name in ["drag", "toggle-maximize", "enter-cinema", "exit-cinema"] {
            let action = action(name);
            assert!(action.allowed("main"));
            assert!(action.allowed("floating"));
            assert!(!action.allowed("tray"));
        }
        #[cfg(windows)]
        for name in ["minimize", "is-maximized", "close"] {
            let action = action(name);
            assert!(action.allowed("main"));
            assert!(!action.allowed("floating"));
            assert!(!action.allowed("tray"));
        }
    }
}
