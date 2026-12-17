//! Keep the main WebView2 controller in sync with its native window.

use std::cell::Cell;
use tauri::{Manager, WebviewWindow, WindowEvent};
use webview2_com::{
    IsDocumentPlayingAudioChangedEventHandler,
    Microsoft::Web::WebView2::Win32::{
        ICoreWebView2, ICoreWebView2_19, ICoreWebView2_8,
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
    },
};
use windows_core::{Interface, BOOL};

/// Older versions could save a window taller than the desktop. Repair just
/// those heights, leaving normal sizes and multi-monitor positions alone.
pub fn fit_saved_height(main: &WebviewWindow) {
    if main.is_maximized().unwrap_or(true) || main.is_fullscreen().unwrap_or(true) {
        return;
    }
    let (Ok(Some(monitor)), Ok(mut size), Ok(outer), Ok(mut position)) = (
        main.current_monitor(),
        main.inner_size(),
        main.outer_size(),
        main.outer_position(),
    ) else {
        return;
    };
    let area = monitor.work_area();
    if outer.height <= area.size.height {
        return;
    }
    size.height = area
        .size
        .height
        .saturating_sub(outer.height.saturating_sub(size.height));
    position.y = area.position.y;
    let _ = main.set_size(size);
    let _ = main.set_position(position);
}

/// Chromium can pause muted videos and defer starting a new iframe in a
/// hidden page. Allow playback to start before suppressing hidden paints.
fn needs_paints(minimized: bool, playing: bool, muted: bool, audible: bool) -> bool {
    !minimized || (playing && (muted || !audible))
}

/// WebView2 can reclaim cold pages without suspending JavaScript, replacing
/// the provider, or changing playback quality. Older runtimes keep defaults.
fn memory_target(core: &ICoreWebView2, low: bool) {
    if let Ok(memory) = core.cast::<ICoreWebView2_19>() {
        // SAFETY: only called inside with_webview on the owning thread.
        unsafe {
            let _ = memory.SetMemoryUsageTargetLevel(if low {
                COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
            } else {
                COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
            });
        }
    }
}

/// In a visible window, passive listening can use a smaller working set.
/// Minimize and restore own the target while the window is off screen.
pub fn idle_changed(main: &WebviewWindow, idle: bool) {
    if main.is_minimized().unwrap_or(true) {
        return;
    }
    let _ = main.with_webview(move |view| {
        // SAFETY: this callback runs on the controller's owning UI thread.
        if let Ok(core) = unsafe { view.controller().CoreWebView2() } {
            memory_target(&core, idle);
        }
    });
}

fn sync(main: &WebviewWindow, minimized: bool, resized: bool) {
    let reports = main.state::<crate::NowPlayingStates>();
    let (playing, muted) = {
        let Ok(states) = reports.0.lock() else { return };
        let state = states.get("main");
        (
            state.is_some_and(|s| s.is_playing),
            state.is_some_and(|s| s.volume == 0.0),
        )
    };
    // SAFETY: Tauri runs this callback on the controller's owning UI thread.
    let _ = main.with_webview(move |view| unsafe {
        let controller = view.controller();
        let Ok(core) = controller.CoreWebView2() else {
            return;
        };
        let mut audible = BOOL::default();
        if minimized && playing {
            if let Ok(media) = core.cast::<ICoreWebView2_8>() {
                let _ = media.IsDocumentPlayingAudio(&mut audible);
            }
        }
        let _ = controller.SetIsVisible(needs_paints(minimized, playing, muted, audible.as_bool()));
        if resized {
            memory_target(&core, minimized);
        }
    });
}

pub fn playback_changed(window: &WebviewWindow) {
    if window.label() == "main" && window.is_minimized().unwrap_or(false) {
        sync(window, true, false);
    }
}

/// WebView2's child HWND doesn't receive its parent's minimize/restore messages.
/// A normal resize or switching focus to another app should leave it alone.
pub fn follow_minimize(main: &WebviewWindow) {
    let app = main.app_handle().clone();
    // SAFETY: the handler is owned by this WebView2 instance. Avoid retaining
    // the controller in its own event handler.
    let _ = main.with_webview(move |view| unsafe {
        let Ok(media) = view
            .controller()
            .CoreWebView2()
            .and_then(|v| v.cast::<ICoreWebView2_8>())
        else {
            return;
        };
        let handler = IsDocumentPlayingAudioChangedEventHandler::create(Box::new(move |_, _| {
            if let Some(main) = app.get_webview_window("main") {
                playback_changed(&main);
            }
            Ok(())
        }));
        let mut token = 0;
        let _ = media.add_IsDocumentPlayingAudioChanged(&handler, &mut token);
    });
    let window = main.clone();
    let was_minimized = Cell::new(false);
    main.on_window_event(move |event| {
        if !matches!(event, WindowEvent::Resized(_)) {
            return;
        }
        let Ok(minimized) = window.is_minimized() else {
            return;
        };
        if was_minimized.replace(minimized) == minimized {
            return;
        }
        sync(&window, minimized, true);
    });
}

#[cfg(test)]
mod tests {
    use super::needs_paints;

    #[test]
    fn minimize_preserves_muted_playback_and_cold_starts() {
        assert!(needs_paints(false, false, false, false));
        assert!(needs_paints(true, true, true, false));
        assert!(needs_paints(true, true, true, true));
        assert!(needs_paints(true, true, false, false));
        assert!(!needs_paints(true, true, false, true));
        assert!(!needs_paints(true, false, false, false));
    }
}
