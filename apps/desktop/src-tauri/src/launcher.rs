//! Local launcher IPC. Nothing here is reachable from the HTTP server. A client
//! sends one newline-delimited JSON array of CLI arguments and gets one reply.
//! The active room owns all network requests, permissions and provider metadata.

use serde::Serialize;
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    fs,
    io::{self, Read, Write},
    os::unix::{
        fs::{DirBuilderExt, FileTypeExt, PermissionsExt},
        net::{UnixListener, UnixStream},
    },
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU32, Ordering},
        Arc, Mutex,
    },
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::{ipc::Channel, AppHandle, Manager, WebviewWindow};
use tokio::{
    io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader},
    sync::{oneshot, Semaphore},
    time::timeout,
};

const JOIN: &str = "Join a room in Zoff first.";
const TIMEOUT: &str = "Zoff did not respond in time. Check the room before trying again.";
const MAX_REQUEST: u64 = 8 * 1024;
const MAX_REPLY: u64 = 128 * 1024;
const RESPONSE_TIME: Duration = Duration::from_secs(15);

#[derive(Debug, Serialize, PartialEq)]
#[serde(tag = "action", rename_all = "lowercase")]
enum Command {
    Status,
    Search {
        query: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        provider: Option<String>,
    },
    Item {
        id: String,
    },
    Add {
        value: String,
    },
    Skip,
}

fn command(args: &[String]) -> Result<Command, &'static str> {
    let args = args.iter().map(|s| s.trim()).collect::<Vec<_>>();
    match args.as_slice() {
        ["status"] => Ok(Command::Status),
        ["skip"] => Ok(Command::Skip),
        ["search", query] | ["search", query, "youtube" | "soundcloud"]
            if !query.is_empty() && query.len() <= 1024 =>
        {
            Ok(Command::Search {
                query: query.to_string(),
                provider: args.get(2).map(|s| s.to_string()),
            })
        }
        ["item", id] if !id.is_empty() && id.len() <= 64 => Ok(Command::Item { id: id.to_string() }),
        ["add", value] if !value.is_empty() && value.len() <= 4096 => Ok(Command::Add { value: value.to_string() }),
        _ => Err("Use --launcher status, search <query> [youtube|soundcloud], add <result ID or link>, or skip."),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Request {
    id: u32,
    room_id: String,
    expires_at: u64,
    command: Command,
}

struct Pending {
    window: String,
    reply: oneshot::Sender<Value>,
}

#[derive(Default)]
pub struct Launcher {
    channels: Mutex<HashMap<String, Channel<Request>>>,
    pending: Mutex<HashMap<u32, Pending>>,
    sequence: AtomicU32,
}

impl Launcher {
    pub fn detach(&self, window: &str) {
        if let Ok(mut channels) = self.channels.lock() {
            channels.remove(window);
        }
        if let Ok(mut pending) = self.pending.lock() {
            pending.retain(|_, request| request.window != window);
        }
    }

    async fn request(&self, app: &AppHandle, command: Command) -> Result<Value, &'static str> {
        let player = crate::player(app).ok_or(JOIN)?;
        crate::trusted(&player).map_err(|_| JOIN)?;
        let label = player.label();
        let room_id = app
            .state::<crate::NowPlayingStates>()
            .0
            .lock()
            .map_err(|_| JOIN)?
            .get(label)
            .and_then(|state| state.room_id.clone())
            .ok_or(JOIN)?;
        let channel = self
            .channels
            .lock()
            .map_err(|_| JOIN)?
            .get(label)
            .cloned()
            .ok_or(JOIN)?;
        let id = self.sequence.fetch_add(1, Ordering::Relaxed);
        let (reply, receiver) = oneshot::channel();
        self.pending.lock().map_err(|_| JOIN)?.insert(
            id,
            Pending {
                window: label.to_owned(),
                reply,
            },
        );
        // A suspended webview may receive a command after the caller has
        // already timed out. Don't let a delayed wake-up skip the next song.
        let expires_at = (SystemTime::now() + RESPONSE_TIME)
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        let sent = channel.send(Request {
            id,
            room_id,
            expires_at,
            command,
        });
        let result = if sent.is_ok() {
            timeout(RESPONSE_TIME, receiver)
                .await
                .map_err(|_| TIMEOUT)
                .and_then(|message| message.map_err(|_| JOIN))
        } else {
            Err(JOIN)
        };
        self.pending.lock().map_err(|_| JOIN)?.remove(&id);
        result
    }

    fn respond(&self, window: &str, id: u32, reply: Value) {
        if let Ok(mut pending) = self.pending.lock() {
            if pending
                .get(&id)
                .is_some_and(|request| request.window == window)
            {
                if let Some(request) = pending.remove(&id) {
                    let _ = request.reply.send(reply);
                }
            }
        }
    }
}

#[tauri::command]
pub fn launcher_connect(
    window: WebviewWindow,
    state: tauri::State<'_, Launcher>,
    channel: Channel<Request>,
) -> Result<(), String> {
    crate::trusted(&window)?;
    state
        .channels
        .lock()
        .map_err(|e| e.to_string())?
        .insert(window.label().to_owned(), channel);
    Ok(())
}

#[tauri::command]
pub fn launcher_reply(
    window: WebviewWindow,
    state: tauri::State<'_, Launcher>,
    id: u32,
    reply: Value,
) -> Result<(), String> {
    crate::trusted(&window)?;
    state.respond(window.label(), id, reply);
    Ok(())
}

fn socket_path() -> io::Result<PathBuf> {
    let base =
        dirs::data_dir().ok_or_else(|| io::Error::other("Missing application data directory"))?;
    Ok(base.join("me.zoff.desktop/cli/zoff.sock"))
}

fn bind(path: &Path) -> io::Result<UnixListener> {
    let dir = path
        .parent()
        .ok_or_else(|| io::Error::other("Invalid launcher directory"))?;
    fs::DirBuilder::new()
        .recursive(true)
        .mode(0o700)
        .create(dir)?;
    let metadata = fs::symlink_metadata(dir)?;
    if !metadata.is_dir() || metadata.permissions().mode() & 0o077 != 0 {
        return Err(io::Error::new(
            io::ErrorKind::PermissionDenied,
            "Launcher directory must be private",
        ));
    }
    // The desktop already owns its single-instance lock and loopback port.
    // A prior crash can leave a socket behind. Never unlink a file or symlink.
    if fs::symlink_metadata(path).is_ok_and(|m| m.file_type().is_socket()) {
        fs::remove_file(path)?;
    }
    let listener = UnixListener::bind(path)?;
    listener.set_nonblocking(true)?;
    Ok(listener)
}

async fn read_request(stream: &mut tokio::net::UnixStream) -> Result<Command, &'static str> {
    const INVALID: &str = "Invalid launcher request.";
    let mut line = Vec::new();
    BufReader::new(stream)
        .take(MAX_REQUEST + 1)
        .read_until(b'\n', &mut line)
        .await
        .map_err(|_| INVALID)?;
    if line.len() as u64 > MAX_REQUEST || line.last() != Some(&b'\n') {
        return Err(INVALID);
    }
    let args = serde_json::from_slice::<Vec<String>>(&line).map_err(|_| INVALID)?;
    command(&args)
}

async fn serve(app: AppHandle, mut stream: tokio::net::UnixStream) {
    let Ok(request) = timeout(Duration::from_secs(2), read_request(&mut stream)).await else {
        return;
    };
    let result = match request {
        Ok(command) => app.state::<Launcher>().request(&app, command).await,
        Err(error) => Err(error),
    };
    let reply = result.unwrap_or_else(|error| json!({ "error": error }));
    let mut output = reply.to_string();
    if output.len() as u64 >= MAX_REPLY {
        output = json!({ "error": "Zoff returned too many results." }).to_string();
    }
    output.push('\n');
    let _ = timeout(Duration::from_secs(2), stream.write_all(output.as_bytes())).await;
}

pub fn start(app: &AppHandle) -> io::Result<()> {
    app.manage(Launcher::default());
    let listener = bind(&socket_path()?)?;
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let Ok(listener) = tokio::net::UnixListener::from_std(listener) else {
            return;
        };
        let slots = Arc::new(Semaphore::new(8));
        while let Ok(permit) = slots.clone().acquire_owned().await {
            let Ok((stream, _)) = listener.accept().await else {
                break;
            };
            let handle = app.clone();
            tauri::async_runtime::spawn(async move {
                let _permit = permit;
                serve(handle, stream).await;
            });
        }
    });
    Ok(())
}

fn send(path: &Path, args: &[String]) -> io::Result<Value> {
    let mut stream = UnixStream::connect(path)?;
    stream.set_write_timeout(Some(Duration::from_secs(2)))?;
    stream.set_read_timeout(Some(RESPONSE_TIME + Duration::from_secs(3)))?;
    writeln!(stream, "{}", serde_json::to_string(args)?)?;
    let mut response = Vec::new();
    stream.take(MAX_REPLY).read_to_end(&mut response)?;
    Ok(serde_json::from_slice(&response)?)
}

pub fn cli(args: Vec<String>) -> ! {
    let result = command(&args).and_then(|_| {
        socket_path()
            .and_then(|path| send(&path, &args))
            .map_err(|err| match err.kind() {
                io::ErrorKind::NotFound | io::ErrorKind::ConnectionRefused => {
                    "Open Zoff and join a room first."
                }
                _ => TIMEOUT,
            })
    });
    let reply = result.unwrap_or_else(|error| json!({ "error": error }));
    println!("{reply}");
    std::process::exit(i32::from(reply.get("error").is_some()));
}
