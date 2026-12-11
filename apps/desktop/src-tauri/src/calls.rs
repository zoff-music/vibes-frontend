//! Calls in other apps (Teams, Zoom, FaceTime) record from the microphone.
//! As a call ends, Bluetooth headsets and call apps send "play" to resume
//! whatever the call paused. Zoff notes when an app stops recording, so that
//! "play" does not start a room the listener paused themselves.

use std::ffi::c_void;
use std::mem::size_of;
use std::ptr::{null, null_mut};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

type ObjectId = u32;
type Status = i32;

#[repr(C)]
struct Address {
    selector: u32,
    scope: u32,
    element: u32,
}

type Listener = unsafe extern "C" fn(ObjectId, u32, *const Address, *mut c_void) -> Status;

#[link(name = "CoreAudio", kind = "framework")]
extern "C" {
    fn AudioObjectGetPropertyDataSize(
        object: ObjectId,
        address: *const Address,
        qualifier_size: u32,
        qualifier: *const c_void,
        size: *mut u32,
    ) -> Status;
    fn AudioObjectGetPropertyData(
        object: ObjectId,
        address: *const Address,
        qualifier_size: u32,
        qualifier: *const c_void,
        size: *mut u32,
        data: *mut c_void,
    ) -> Status;
    fn AudioObjectAddPropertyListener(
        object: ObjectId,
        address: *const Address,
        listener: Listener,
        client: *mut c_void,
    ) -> Status;
}

const SYSTEM: ObjectId = 1;
const GLOBAL: u32 = u32::from_be_bytes(*b"glob");
// Process objects (macOS 14+). Older systems report none, and Zoff keeps
// honouring every "play" there.
const PROCESSES: u32 = u32::from_be_bytes(*b"prs#");
const PID: u32 = u32::from_be_bytes(*b"ppid");
const RECORDING: u32 = u32::from_be_bytes(*b"piri");

/// A "play" this soon after a call ends belongs to the call.
const AFTER_CALL: Duration = Duration::from_secs(10);

struct Calls {
    watched: Vec<ObjectId>,
    recording: Vec<ObjectId>,
    ended: Option<Instant>,
}

static CALLS: Mutex<Calls> = Mutex::new(Calls {
    watched: Vec::new(),
    recording: Vec::new(),
    ended: None,
});
type OnEnd = Box<dyn Fn() + Send + Sync>;
static ON_END: OnceLock<OnEnd> = OnceLock::new();

const fn address(selector: u32) -> Address {
    Address {
        selector,
        scope: GLOBAL,
        element: 0,
    }
}

fn read<T: Copy + Default>(object: ObjectId, selector: u32) -> Option<T> {
    let mut value = T::default();
    let mut size = size_of::<T>() as u32;
    // SAFETY: `value` is a plain value of exactly `size` bytes.
    let status = unsafe {
        AudioObjectGetPropertyData(
            object,
            &address(selector),
            0,
            null(),
            &mut size,
            (&mut value as *mut T).cast(),
        )
    };
    (status == 0 && size as usize == size_of::<T>()).then_some(value)
}

fn processes() -> Vec<ObjectId> {
    let list = address(PROCESSES);
    let mut size = 0;
    // SAFETY: CoreAudio writes the list's byte size into `size`.
    if unsafe { AudioObjectGetPropertyDataSize(SYSTEM, &list, 0, null(), &mut size) } != 0 {
        return Vec::new();
    }
    let mut ids = vec![0; size as usize / size_of::<ObjectId>()];
    // SAFETY: `ids` holds `size` bytes of object IDs.
    let status = unsafe {
        AudioObjectGetPropertyData(SYSTEM, &list, 0, null(), &mut size, ids.as_mut_ptr().cast())
    };
    if status != 0 {
        return Vec::new();
    }
    ids.truncate(size as usize / size_of::<ObjectId>());
    ids
}

/// Whether an app that was recording has stopped (or quit).
fn stopped(before: &[ObjectId], now: &[ObjectId]) -> bool {
    before.iter().any(|process| !now.contains(process))
}

unsafe extern "C" fn changed(_: ObjectId, _: u32, _: *const Address, _: *mut c_void) -> Status {
    refresh();
    0
}

fn refresh() {
    let me = std::process::id() as i32;
    let processes = processes();
    let recording: Vec<ObjectId> = processes
        .iter()
        .copied()
        .filter(|&process| {
            read::<i32>(process, PID) != Some(me)
                && read::<u32>(process, RECORDING).unwrap_or(0) != 0
        })
        .collect();
    let (new, ended) = {
        let Ok(mut calls) = CALLS.lock() else {
            return;
        };
        let new: Vec<ObjectId> = processes
            .iter()
            .copied()
            .filter(|process| !calls.watched.contains(process))
            .collect();
        let ended = stopped(&calls.recording, &recording);
        if ended {
            calls.ended = Some(Instant::now());
        }
        calls.watched = processes;
        calls.recording = recording;
        (new, ended)
    };
    for process in new {
        // SAFETY: `changed` is a static function and takes no client data.
        unsafe {
            AudioObjectAddPropertyListener(process, &address(RECORDING), changed, null_mut())
        };
    }
    if ended {
        if let Some(on_end) = ON_END.get() {
            on_end();
        }
    }
}

/// Follows which apps record from a microphone; `on_end` runs as one stops.
pub fn watch(on_end: impl Fn() + Send + Sync + 'static) {
    if ON_END.set(Box::new(on_end)).is_err() {
        return;
    }
    // SAFETY: `changed` is a static function and takes no client data.
    unsafe { AudioObjectAddPropertyListener(SYSTEM, &address(PROCESSES), changed, null_mut()) };
    refresh();
}

/// Whether a call ended moments ago, so a "play" now is the call's.
pub fn just_ended() -> bool {
    CALLS
        .lock()
        .ok()
        .and_then(|calls| calls.ended)
        .is_some_and(|at| at.elapsed() < AFTER_CALL)
}

#[cfg(test)]
mod tests {
    use super::stopped;

    #[test]
    fn a_call_ends_when_any_recording_app_stops() {
        assert!(stopped(&[7], &[]));
        assert!(stopped(&[7, 9], &[9]));
        assert!(!stopped(&[7], &[7, 9]));
        assert!(!stopped(&[], &[]));
    }
}
