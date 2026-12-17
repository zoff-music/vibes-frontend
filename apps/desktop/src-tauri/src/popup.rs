//! Context menus take one request and return one selection. Items and their
//! handlers live only for the duration of the native menu.

use serde::Deserialize;
use std::sync::Mutex;
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, MenuItemKind, PredefinedMenuItem, Submenu},
    Manager, WebviewWindow, Wry,
};

const PREFIX: &str = "zoff-popup-";

#[derive(Default)]
pub struct Popup {
    open: tokio::sync::Mutex<()>,
    selection: Mutex<Option<usize>>,
}

impl Popup {
    pub fn select(&self, id: &str) {
        if let Some(index) = id.strip_prefix(PREFIX).and_then(|n| n.parse().ok()) {
            if let Ok(mut selected) = self.selection.lock() {
                *selected = Some(index);
            }
        }
    }
}

#[derive(Default, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Kind {
    #[default]
    Normal,
    Separator,
    Checkbox,
    Radio,
    Share,
}

#[derive(Deserialize)]
pub struct Item {
    #[serde(rename = "type", default)]
    kind: Kind,
    id: Option<String>,
    label: Option<String>,
    enabled: Option<bool>,
    checked: Option<bool>,
    url: Option<String>,
    submenu: Option<Vec<Item>>,
}

enum Choice {
    Action(Option<String>),
    Share(String),
}

fn build_items(
    window: &WebviewWindow,
    entries: Vec<Item>,
    depth: usize,
    choices: &mut Vec<Choice>,
) -> tauri::Result<Vec<MenuItemKind<Wry>>> {
    if depth > 3 {
        return Ok(Vec::new());
    }
    let mut items = Vec::with_capacity(entries.len().min(60));
    for entry in entries.into_iter().take(60) {
        if entry.kind == Kind::Separator {
            items.push(MenuItemKind::Predefined(PredefinedMenuItem::separator(
                window,
            )?));
            continue;
        }
        let label: String = entry.label.unwrap_or_default().chars().take(120).collect();
        let enabled = entry.enabled.unwrap_or(true);
        if let Some(children) = entry.submenu {
            let submenu = Submenu::new(window, label, enabled)?;
            for child in build_items(window, children, depth + 1, choices)? {
                submenu.append(&child)?;
            }
            items.push(MenuItemKind::Submenu(submenu));
            continue;
        }
        // Page IDs are data, never application menu commands.
        let id = format!("{PREFIX}{}", choices.len());
        let item = match entry.kind {
            Kind::Checkbox | Kind::Radio => MenuItemKind::Check(CheckMenuItem::with_id(
                window,
                id,
                label,
                enabled,
                entry.checked.unwrap_or(false),
                None::<&str>,
            )?),
            _ => {
                MenuItemKind::MenuItem(MenuItem::with_id(window, id, label, enabled, None::<&str>)?)
            }
        };
        items.push(item);
        choices.push(match (entry.kind, entry.url) {
            (Kind::Share, Some(url)) => Choice::Share(url),
            _ => Choice::Action(entry.id),
        });
    }
    Ok(items)
}

// Always enter the UI queue from the async command. The native menu posts
// its selection there before popup returns, including on Windows and GTK.
async fn on_ui<T: Send + 'static>(
    window: &WebviewWindow,
    work: impl FnOnce(WebviewWindow) -> tauri::Result<T> + Send + 'static,
) -> Result<T, String> {
    let (send, receive) = tokio::sync::oneshot::channel();
    let view = window.clone();
    window
        .run_on_main_thread(move || {
            let _ = send.send(work(view));
        })
        .map_err(|e| e.to_string())?;
    receive
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn popup_menu(
    window: WebviewWindow,
    items: Vec<Item>,
    at: Option<tauri::LogicalPosition<f64>>,
) -> Result<Option<String>, String> {
    crate::trusted(&window)?;
    if !matches!(window.label(), "main" | "floating") {
        return Err("Context menus require a player window".into());
    }
    let popup = window.state::<Popup>();
    let _open = popup
        .open
        .try_lock()
        .map_err(|_| "A menu is already open")?;
    let mut choices = on_ui(&window, move |window| {
        let menu = Menu::new(&window)?;
        let mut choices = Vec::new();
        for item in build_items(&window, items, 0, &mut choices)? {
            menu.append(&item)?;
        }
        if let Some(position) = at {
            window.popup_menu_at(&menu, position)?;
        } else {
            window.popup_menu(&menu)?;
        }
        Ok(choices)
    })
    .await?;
    // A second trip through the event queue distinguishes dismissal from
    // selection without polling or guessing a delay.
    let index = on_ui(&window, |window| {
        let popup = window.state::<Popup>();
        let choice = popup.selection.lock().ok().and_then(|mut s| s.take());
        Ok(choice)
    })
    .await?;
    let Some(index) = index.filter(|i| *i < choices.len()) else {
        return Ok(None);
    };
    match choices.swap_remove(index) {
        Choice::Action(id) => Ok(id),
        Choice::Share(url) => {
            crate::share(&window, url, at.map(|p| (p.x, p.y)))?;
            Ok(None)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::Popup;

    #[test]
    fn ignores_application_and_tray_actions() {
        let popup = Popup::default();
        popup.select("zoff-app-play-pause");
        popup.select("zoff-popup-not-an-index");
        assert_eq!(*popup.selection.lock().unwrap(), None);
        popup.select("zoff-popup-2");
        assert_eq!(*popup.selection.lock().unwrap(), Some(2));
    }
}
