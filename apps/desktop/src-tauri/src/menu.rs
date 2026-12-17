//! Build the application menu once in the shell. Only context menus need
//! webview-provided items. A track, position or volume change shouldn't
//! rebuild shortcuts or send a separate IPC call for every menu item.

use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuEvent, MenuItem, SubmenuBuilder},
    AppHandle, Manager, WebviewWindow, Wry,
};
use tauri_plugin_opener::OpenerExt;

const PREFIX: &str = "zoff-app-";

#[derive(Clone, Copy, PartialEq, Debug)]
struct Controls {
    room: bool,
    playing: bool,
    play: bool,
    skip: bool,
}

impl Controls {
    fn for_player(report: Option<&crate::NowPlaying>) -> Self {
        let room = report.filter(|state| state.room_id.is_some());
        Self {
            room: room.is_some(),
            playing: room.is_some_and(|state| state.is_playing),
            play: room.is_none_or(|state| state.can_play),
            skip: room.is_some_and(|state| state.can_skip),
        }
    }
}

struct AppMenu {
    play: MenuItem<Wry>,
    next: MenuItem<Wry>,
    resume: MenuItem<Wry>,
    room_items: Vec<MenuItem<Wry>>,
    current: Mutex<Controls>,
}

pub fn sync(app: &AppHandle) {
    let Some(menu) = app.try_state::<AppMenu>() else {
        return;
    };
    let next = Controls::for_player(crate::player_state(app).as_deref());
    let prev = {
        let Ok(mut current) = menu.current.lock() else {
            return;
        };
        std::mem::replace(&mut *current, next)
    };
    if prev.playing != next.playing {
        let _ = menu.play.set_text(if next.playing {
            "Pause (Space)"
        } else {
            "Play (Space)"
        });
    }
    if prev.play != next.play {
        let _ = menu.play.set_enabled(next.play);
    }
    if prev.skip != next.skip {
        let _ = menu.next.set_enabled(next.skip);
    }
    if prev.room != next.room {
        let _ = menu.resume.set_enabled(!next.room);
        for item in &menu.room_items {
            let _ = item.set_enabled(next.room);
        }
    }
}

pub fn handle(app: &AppHandle, event: MenuEvent) {
    let Some(command) = event.id().as_ref().strip_prefix(PREFIX) else {
        app.state::<crate::popup::Popup>()
            .select(event.id().as_ref());
        return;
    };
    match command {
        "help" | "release-notes" => {
            let url = if command == "help" {
                "https://zoff.me/faq"
            } else {
                crate::native::RELEASE_NOTES
            };
            let _ = app.opener().open_url(url, None::<&str>);
        }
        "check-updates" => {
            if let Some(main) = app.get_webview_window("main") {
                crate::dispatch(&main, "about");
                crate::updates::request_check(app);
            }
        }
        "play-pause" | "next" | "resume" | "volume-up" | "volume-down" | "mute" => {
            let _ = crate::run_playback_command(app, command);
        }
        _ => {
            if let Some(main) = app.get_webview_window("main") {
                crate::dispatch(&main, command);
            }
        }
    }
}

pub fn install(window: &WebviewWindow) -> tauri::Result<()> {
    let app = window.app_handle();
    if app.try_state::<AppMenu>().is_some() {
        sync(app);
        return Ok(());
    }

    let item = |id: &str, title: &str, enabled, key: Option<&str>| {
        MenuItem::with_id(app, format!("{PREFIX}{id}"), title, enabled, key)
    };
    let action = |id, text, key| item(id, text, true, key);
    let room_item = |id, text, key| item(id, text, false, key);
    let application = SubmenuBuilder::new(app, "Zoff")
        .item(&action("about", "About Zoff", None)?)
        .item(&action("check-updates", "Check for Updates…", None)?)
        .separator()
        .item(&action("settings", "Settings…", Some("CmdOrCtrl+,"))?)
        .separator();
    #[cfg(target_os = "macos")]
    let application = application
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator();
    let application = application.quit().build()?;
    let file = SubmenuBuilder::new(app, "File")
        .item(&action("create", "New Room", Some("CmdOrCtrl+N"))?)
        .item(&action(
            "generate",
            "Generate Room with AI…",
            Some("Alt+CmdOrCtrl+N"),
        )?)
        .separator()
        .item(&action("library", "Library", Some("CmdOrCtrl+L"))?)
        .item(&action("search", "Find…", Some("CmdOrCtrl+F"))?)
        .separator()
        .close_window()
        .build()?;
    let edit = SubmenuBuilder::new(app, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;

    let queue = room_item("inspector-queue", "Up Next", Some("Alt+CmdOrCtrl+1"))?;
    let chat = room_item("inspector-chat", "Chat", Some("Alt+CmdOrCtrl+2"))?;
    let people = room_item("inspector-people", "People", Some("Alt+CmdOrCtrl+3"))?;
    let inspector = room_item("inspector", "Toggle Inspector", Some("Alt+CmdOrCtrl+0"))?;
    let view = SubmenuBuilder::new(app, "View")
        .item(&action(
            "sidebar",
            "Toggle Sidebar",
            Some("Shift+CmdOrCtrl+L"),
        )?)
        .separator()
        .items(&[&queue, &chat, &people, &inspector])
        .separator()
        .item(&action("back", "Back", Some("CmdOrCtrl+["))?)
        .item(&action("forward", "Forward", Some("CmdOrCtrl+]"))?)
        .separator()
        .fullscreen()
        .build()?;

    // The page handles Space and the arrow shortcuts so editing text still works.
    let mac = cfg!(target_os = "macos");
    let play = action("play-pause", "Play (Space)", None)?;
    let next = room_item(
        "next",
        if mac {
            "Next (⌘→)"
        } else {
            "Next (Ctrl+→)"
        },
        None,
    )?;
    let up = room_item(
        "volume-up",
        if mac {
            "Volume Up (⌘↑)"
        } else {
            "Volume Up (Ctrl+↑)"
        },
        None,
    )?;
    let down = room_item(
        "volume-down",
        if mac {
            "Volume Down (⌘↓)"
        } else {
            "Volume Down (Ctrl+↓)"
        },
        None,
    )?;
    let mute = room_item(
        "mute",
        if mac {
            "Mute (⌥⌘↓)"
        } else {
            "Mute (Ctrl+Alt+↓)"
        },
        None,
    )?;
    let resume = action("resume", "Resume Last Room", Some("Shift+CmdOrCtrl+P"))?;
    let controls = SubmenuBuilder::new(app, "Controls")
        .items(&[&play, &next])
        .separator()
        .items(&[&up, &down, &mute])
        .separator()
        .item(&resume)
        .build()?;

    let add = room_item("add", "Add to Queue…", Some("CmdOrCtrl+K"))?;
    let copy = room_item("copy-link", "Copy Room Link", Some("Shift+CmdOrCtrl+C"))?;
    let share = room_item("share", "Share Room…", None)?;
    let favourite = room_item("favourite", "Favourite", Some("CmdOrCtrl+D"))?;
    let settings = room_item("room-settings", "Room Settings…", Some("Shift+CmdOrCtrl+,"))?;
    let room = SubmenuBuilder::new(app, "Room")
        .items(&[&add, &copy, &share])
        .separator()
        .items(&[&favourite, &settings])
        .build()?;
    let windows = SubmenuBuilder::new(app, "Window")
        .minimize()
        .maximize()
        .separator();
    #[cfg(target_os = "macos")]
    let windows = windows.bring_all_to_front();
    let windows = windows.build()?;
    let help = SubmenuBuilder::new(app, "Help")
        .item(&action("help", "Zoff Help", None)?)
        .item(&action("release-notes", "Release Notes", None)?)
        .build()?;
    let menu = Menu::with_items(
        app,
        &[
            &application,
            &file,
            &edit,
            &view,
            &controls,
            &room,
            &windows,
            &help,
        ],
    )?;
    #[cfg(windows)]
    {
        window.set_menu(menu)?;
        window.hide_menu()?;
    }
    #[cfg(not(windows))]
    app.set_menu(menu)?;
    app.manage(AppMenu {
        play,
        next,
        resume,
        room_items: vec![
            queue, chat, people, inspector, up, down, mute, add, copy, share, favourite, settings,
        ],
        current: Mutex::new(Controls::for_player(None)),
    });
    sync(app);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::Controls;
    use crate::NowPlaying;

    #[test]
    fn controls_follow_permissions_without_updating_for_volume_or_position() {
        let idle = Controls::for_player(None);
        assert!(idle.play && !idle.room && !idle.skip);
        let mut state = NowPlaying {
            room_id: Some("room".into()),
            is_playing: true,
            ..Default::default()
        };
        let listening = Controls::for_player(Some(&state));
        assert!(listening.playing && listening.room && !listening.play && !listening.skip);
        state.volume = 80.0;
        state.position_ms = 5000.0;
        assert_eq!(Controls::for_player(Some(&state)), listening);
        state.can_play = true;
        state.can_skip = true;
        let host = Controls::for_player(Some(&state));
        assert!(host.play && host.skip);
        state.room_id = None;
        assert_eq!(Controls::for_player(Some(&state)), idle);
    }
}
