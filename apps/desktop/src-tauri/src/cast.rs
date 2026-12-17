//! Google Cast sender for the desktop app.
//!
//! WebKit has no Cast SDK, so the desktop shell speaks the Cast v2 protocol
//! itself: Bonjour finds `_googlecast._tcp` devices, a TLS connection to the
//! device launches Zoff's custom receiver (the same one Chrome and the mobile
//! apps use), and JSON messages flow over the `urn:x-cast:com.vibez.cast`
//! namespace. The webview only sees the device list, a session channel and
//! a send/disconnect pair.

use std::{
    collections::{HashMap, HashSet},
    net::{IpAddr, SocketAddr},
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc, Mutex,
    },
    time::Duration,
};

use futures_util::{stream, Stream, StreamExt};
use serde::Serialize;
use serde_json::{json, Value};
use tauri::ipc::Channel;
use tokio::{
    io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt},
    net::TcpStream,
    sync::{mpsc, oneshot},
    time::{interval, timeout, Instant},
};
use tokio_rustls::{
    rustls::{
        self,
        client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier},
        pki_types::{CertificateDer, ServerName, UnixTime},
        DigitallySignedStruct, SignatureScheme,
    },
    TlsConnector,
};

/// Zoff's registered custom receiver, shared with web and mobile.
pub const RECEIVER_APP_ID: &str = "1FAF5D9F";
pub const ZOFF_NAMESPACE: &str = "urn:x-cast:com.vibez.cast";

const SERVICE_TYPE: &str = "_googlecast._tcp.local.";
const CONNECTION_NAMESPACE: &str = "urn:x-cast:com.google.cast.tp.connection";
const HEARTBEAT_NAMESPACE: &str = "urn:x-cast:com.google.cast.tp.heartbeat";
const RECEIVER_NAMESPACE: &str = "urn:x-cast:com.google.cast.receiver";
const SENDER_ID: &str = "sender-zoff";
const PLATFORM_ID: &str = "receiver-0";
const MAX_FRAME: usize = 1 << 20;
const PENDING_MESSAGES: usize = 16;
const CONNECT_TIMEOUT: Duration = Duration::from_secs(20);
const HEARTBEAT: Duration = Duration::from_secs(5);
const IDLE_TIMEOUT: Duration = Duration::from_secs(20);

#[derive(Clone, Debug, PartialEq)]
struct Device {
    id: String,
    name: String,
    model: String,
    address: SocketAddr,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CastDevice {
    id: String,
    name: String,
    model: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CastSession {
    session_id: String,
    device_id: String,
    device_name: String,
}

/// Events streamed to the webview for the lifetime of one session.
#[derive(Clone, Debug, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum CastEvent {
    Message { data: String },
    Closed { reason: String },
}

struct ActiveSession {
    generation: u64,
    outgoing: mpsc::Sender<String>,
}

#[derive(Default)]
pub struct Cast {
    discovery: Mutex<Option<Discovery>>,
    session: Arc<Mutex<Option<ActiveSession>>>,
    generation: AtomicU64,
}

/// A picker subscribes to snapshots. The connected receiver owns a separate
/// session and does not need the Bonjour daemon once all pickers close.
#[derive(Default)]
struct Directory {
    devices: HashMap<String, Device>,
    subscribers: HashMap<String, Channel<Vec<CastDevice>>>,
}

impl Directory {
    fn update(&mut self, fullname: String, resolved: Option<Device>) -> bool {
        if let Some(device) = resolved {
            if self.devices.get(&fullname) == Some(&device) {
                return false;
            }
            self.devices.insert(fullname, device);
            true
        } else {
            self.devices.remove(&fullname).is_some()
        }
    }

    fn snapshot(&self) -> Vec<CastDevice> {
        let mut list: Vec<CastDevice> = self
            .devices
            .values()
            .map(|device| CastDevice {
                id: device.id.clone(),
                name: device.name.clone(),
                model: device.model.clone(),
            })
            .collect();
        list.sort_by_cached_key(|device| device.name.to_lowercase());
        let mut seen = HashSet::new();
        list.retain(|device| seen.insert(device.id.clone()));
        list
    }
}

struct Discovery {
    daemon: mdns_sd::ServiceDaemon,
    directory: Arc<Mutex<Directory>>,
    task: tauri::async_runtime::JoinHandle<()>,
}

impl Discovery {
    fn start() -> Result<Self, String> {
        let daemon = mdns_sd::ServiceDaemon::new().map_err(|e| e.to_string())?;
        let events = daemon.browse(SERVICE_TYPE).map_err(|e| {
            let _ = daemon.shutdown();
            e.to_string()
        })?;
        let directory = Arc::new(Mutex::new(Directory::default()));
        let updates = directory.clone();
        let task = tauri::async_runtime::spawn(async move {
            while let Ok(event) = events.recv_async().await {
                let (fullname, device) = match event {
                    mdns_sd::ServiceEvent::ServiceResolved(service) => {
                        let Some(device) = device_from_service(&service) else {
                            continue;
                        };
                        (service.fullname.clone(), Some(device))
                    }
                    mdns_sd::ServiceEvent::ServiceRemoved(_, fullname) => (fullname, None),
                    _ => continue,
                };
                let (devices, subscribers) = {
                    let Ok(mut current) = updates.lock() else {
                        break;
                    };
                    if !current.update(fullname, device) {
                        continue;
                    }
                    (
                        current.snapshot(),
                        current.subscribers.values().cloned().collect::<Vec<_>>(),
                    )
                };
                for subscriber in subscribers {
                    let _ = subscriber.send(devices.clone());
                }
            }
        });
        Ok(Self {
            daemon,
            directory,
            task,
        })
    }
}

impl Drop for Discovery {
    fn drop(&mut self) {
        self.task.abort();
        let _ = self.daemon.shutdown();
    }
}

impl Cast {
    pub fn browse(&self, window: &str, channel: Channel<Vec<CastDevice>>) -> Result<(), String> {
        let mut discovery = self.discovery.lock().map_err(|e| e.to_string())?;
        let browser = match discovery.as_mut() {
            Some(existing) => existing,
            None => discovery.insert(Discovery::start()?),
        };
        let mut directory = browser.directory.lock().map_err(|e| e.to_string())?;
        if let Err(error) = channel.send(directory.snapshot()) {
            let unused = directory.subscribers.is_empty();
            drop(directory);
            if unused {
                *discovery = None;
            }
            return Err(error.to_string());
        }
        directory.subscribers.insert(window.to_owned(), channel);
        Ok(())
    }

    pub fn stop_browsing(&self, window: &str) {
        let Ok(mut discovery) = self.discovery.lock() else {
            return;
        };
        let Some(browser) = discovery.as_ref() else {
            return;
        };
        let empty = {
            let Ok(mut directory) = browser.directory.lock() else {
                return;
            };
            directory.subscribers.remove(window);
            directory.subscribers.is_empty()
        };
        if empty {
            *discovery = None;
        }
    }

    fn device(&self, id: &str) -> Result<Device, String> {
        let discovery = self.discovery.lock().map_err(|e| e.to_string())?;
        discovery
            .as_ref()
            .and_then(|browser| {
                browser
                    .directory
                    .lock()
                    .ok()?
                    .devices
                    .values()
                    .find(|device| device.id == id)
                    .cloned()
            })
            .ok_or_else(|| "That Cast device is no longer available".into())
    }

    /// Connects to a device, launches the Zoff receiver and resolves once its
    /// message channel is open. Any previous session is stopped first.
    pub async fn connect(
        &self,
        device_id: &str,
        events: Channel<CastEvent>,
    ) -> Result<CastSession, String> {
        let device = self.device(device_id)?;
        self.disconnect();

        let generation = self.generation.fetch_add(1, Ordering::SeqCst) + 1;
        let (outgoing, rx) = mpsc::channel(PENDING_MESSAGES);
        let (ready, ready_rx) = oneshot::channel();
        {
            let mut session = self.session.lock().map_err(|e| e.to_string())?;
            *session = Some(ActiveSession {
                generation,
                outgoing,
            });
        }

        let slot = self.session.clone();
        let name = device.name.clone();
        let id = device.id.clone();
        tauri::async_runtime::spawn(async move {
            let reason = match run_session(&device, rx, ready, &events).await {
                Ok(()) => "stopped".to_owned(),
                Err(error) => error,
            };
            let mut session = slot.lock().ok();
            if let Some(active) = session.as_deref_mut() {
                if active.as_ref().is_some_and(|s| s.generation == generation) {
                    *active = None;
                }
            }
            let _ = events.send(CastEvent::Closed { reason });
        });

        match timeout(CONNECT_TIMEOUT, ready_rx).await {
            Ok(Ok(Ok(session_id))) => Ok(CastSession {
                session_id,
                device_id: id,
                device_name: name,
            }),
            Ok(Ok(Err(error))) => Err(error),
            Ok(Err(_)) => Err("The Cast session ended before it started".into()),
            Err(_) => {
                self.disconnect();
                Err("The Cast device did not respond in time".into())
            }
        }
    }

    pub async fn send(&self, message: String) -> Result<(), String> {
        if message.len() > MAX_FRAME {
            return Err("Cast message too large".into());
        }
        serde_json::from_str::<serde::de::IgnoredAny>(&message)
            .map_err(|_| "Cast messages must be JSON")?;
        let outgoing = {
            let session = self.session.lock().map_err(|e| e.to_string())?;
            session.as_ref().ok_or("Not casting")?.outgoing.clone()
        };
        outgoing
            .send(message)
            .await
            .map_err(|_| "The Cast session has ended".into())
    }

    pub fn disconnect(&self) {
        if let Ok(mut session) = self.session.lock() {
            // Closing the sender lets the session drain accepted commands
            // before sending STOP, even when its queue was full.
            *session = None;
        }
    }
}

fn device_from_service(service: &mdns_sd::ResolvedService) -> Option<Device> {
    let txt = |key: &str| service.txt_properties.get_property_val_str(key);
    let id = txt("id").filter(|id| !id.is_empty())?.to_owned();
    let ip = service
        .get_addresses_v4()
        .into_iter()
        .filter(|ip| !ip.is_loopback())
        .min()
        .map(IpAddr::V4)
        .or_else(|| {
            service
                .get_addresses()
                .iter()
                .map(|ip| ip.to_ip_addr())
                .find(|ip| !ip.is_loopback())
        })?;
    let model = txt("md").unwrap_or_default().to_owned();
    let name = txt("fn")
        .filter(|name| !name.is_empty())
        .map(str::to_owned)
        .unwrap_or_else(|| {
            if model.is_empty() {
                "Chromecast".to_owned()
            } else {
                model.clone()
            }
        });
    Some(Device {
        id,
        name,
        model,
        address: SocketAddr::new(ip, service.get_port()),
    })
}

async fn run_session(
    device: &Device,
    mut outgoing: mpsc::Receiver<String>,
    ready: oneshot::Sender<Result<String, String>>,
    events: &Channel<CastEvent>,
) -> Result<(), String> {
    let mut ready = Some(ready);
    let fail = |ready: &mut Option<oneshot::Sender<Result<String, String>>>, error: String| {
        if let Some(ready) = ready.take() {
            let _ = ready.send(Err(error.clone()));
        }
        error
    };

    let stream = match connect_tls(device.address).await {
        Ok(stream) => stream,
        Err(error) => return Err(fail(&mut ready, error)),
    };
    let (reader, mut writer) = tokio::io::split(stream);
    let mut incoming = std::pin::pin!(read_frames(reader));

    let mut request_id = 1_u64;
    let mut transport: Option<String> = None;
    let mut session_id = String::new();
    write_json(
        &mut writer,
        PLATFORM_ID,
        CONNECTION_NAMESPACE,
        &json!({ "type": "CONNECT" }),
    )
    .await?;
    write_json(
        &mut writer,
        PLATFORM_ID,
        RECEIVER_NAMESPACE,
        &json!({ "type": "LAUNCH", "appId": RECEIVER_APP_ID, "requestId": request_id }),
    )
    .await?;

    let mut heartbeat = interval(HEARTBEAT);
    let mut last_seen = Instant::now();
    loop {
        tokio::select! {
            frame = incoming.next() => {
                let Some(frame) = frame else {
                    return Err(fail(&mut ready, "The Cast device closed the connection".into()));
                };
                last_seen = Instant::now();
                let message: Value = serde_json::from_str(&frame.payload).unwrap_or(Value::Null);
                let kind = message["type"].as_str().unwrap_or_default();
                match frame.namespace.as_str() {
                    HEARTBEAT_NAMESPACE if kind == "PING" => {
                        write_json(&mut writer, &frame.source, HEARTBEAT_NAMESPACE, &json!({ "type": "PONG" })).await?;
                    }
                    RECEIVER_NAMESPACE if kind == "RECEIVER_STATUS" => {
                        let app = message["status"]["applications"]
                            .as_array()
                            .and_then(|apps| apps.iter().find(|app| app["appId"] == RECEIVER_APP_ID));
                        match (app, &transport) {
                            (Some(app), None) => {
                                let Some(id) = app["transportId"].as_str() else { continue };
                                session_id = app["sessionId"].as_str().unwrap_or_default().to_owned();
                                write_json(&mut writer, id, CONNECTION_NAMESPACE, &json!({ "type": "CONNECT" })).await?;
                                transport = Some(id.to_owned());
                                if let Some(ready) = ready.take() {
                                    let _ = ready.send(Ok(session_id.clone()));
                                }
                            }
                            (None, Some(_)) => return Err("Another app took over the Cast device".into()),
                            _ => {}
                        }
                    }
                    RECEIVER_NAMESPACE if kind == "LAUNCH_ERROR" || kind == "INVALID_REQUEST" => {
                        let reason = message["reason"].as_str().unwrap_or(kind);
                        return Err(fail(&mut ready, format!("The Cast device could not open Zoff ({reason})")));
                    }
                    CONNECTION_NAMESPACE if kind == "CLOSE" => {
                        if transport.as_deref() == Some(frame.source.as_str()) || frame.source == PLATFORM_ID {
                            return Err(fail(&mut ready, "The Cast device ended the session".into()));
                        }
                    }
                    ZOFF_NAMESPACE if transport.as_deref() == Some(frame.source.as_str()) => {
                        let _ = events.send(CastEvent::Message { data: frame.payload });
                    }
                    _ => {}
                }
            }
            command = outgoing.recv() => match command {
                Some(payload) => {
                    let Some(transport) = &transport else { continue };
                    write_frame(&mut writer, &encode_message(SENDER_ID, transport, ZOFF_NAMESPACE, &payload)).await?;
                }
                None => {
                    if !session_id.is_empty() {
                        request_id += 1;
                        let stop = json!({ "type": "STOP", "sessionId": session_id, "requestId": request_id });
                        let _ = write_json(&mut writer, PLATFORM_ID, RECEIVER_NAMESPACE, &stop).await;
                    }
                    if let Some(transport) = &transport {
                        let _ = write_json(&mut writer, transport, CONNECTION_NAMESPACE, &json!({ "type": "CLOSE" })).await;
                    }
                    let _ = write_json(&mut writer, PLATFORM_ID, CONNECTION_NAMESPACE, &json!({ "type": "CLOSE" })).await;
                    let _ = timeout(IDLE_TIMEOUT, writer.shutdown()).await;
                    return Ok(());
                }
            },
            _ = heartbeat.tick() => {
                if last_seen.elapsed() > IDLE_TIMEOUT {
                    return Err(fail(&mut ready, "Lost connection to the Cast device".into()));
                }
                write_json(&mut writer, PLATFORM_ID, HEARTBEAT_NAMESPACE, &json!({ "type": "PING" })).await?;
            }
        }
    }
}

async fn connect_tls(
    address: SocketAddr,
) -> Result<tokio_rustls::client::TlsStream<TcpStream>, String> {
    // The loopback server installs the process-wide ring provider at startup.
    let provider = rustls::crypto::CryptoProvider::get_default()
        .cloned()
        .ok_or("TLS is not available")?;
    let config = rustls::ClientConfig::builder_with_provider(provider.clone())
        .with_safe_default_protocol_versions()
        .map_err(|e| e.to_string())?
        .dangerous()
        .with_custom_certificate_verifier(Arc::new(CastDeviceCertificate(provider)))
        .with_no_client_auth();
    let tcp = timeout(Duration::from_secs(5), TcpStream::connect(address))
        .await
        .map_err(|_| "The Cast device did not answer")?
        .map_err(|e| format!("Could not reach the Cast device ({e})"))?;
    let _ = tcp.set_nodelay(true);
    let name = ServerName::IpAddress(address.ip().into());
    TlsConnector::from(Arc::new(config))
        .connect(name, tcp)
        .await
        .map_err(|e| format!("Could not secure the Cast connection ({e})"))
}

/// Cast devices present self-signed certificates, so (like every Cast sender
/// outside Chrome) the chain is not checked against a CA. Handshake signatures
/// are still verified, which keeps the channel encrypted to the device that
/// answered on the LAN.
#[derive(Debug)]
struct CastDeviceCertificate(Arc<rustls::crypto::CryptoProvider>);

impl ServerCertVerifier for CastDeviceCertificate {
    fn verify_server_cert(
        &self,
        _end_entity: &CertificateDer<'_>,
        _intermediates: &[CertificateDer<'_>],
        _server_name: &ServerName<'_>,
        _ocsp_response: &[u8],
        _now: UnixTime,
    ) -> Result<ServerCertVerified, rustls::Error> {
        Ok(ServerCertVerified::assertion())
    }

    fn verify_tls12_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        rustls::crypto::verify_tls12_signature(
            message,
            cert,
            dss,
            &self.0.signature_verification_algorithms,
        )
    }

    fn verify_tls13_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        rustls::crypto::verify_tls13_signature(
            message,
            cert,
            dss,
            &self.0.signature_verification_algorithms,
        )
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        self.0.signature_verification_algorithms.supported_schemes()
    }
}

#[derive(Debug, PartialEq)]
struct Frame {
    source: String,
    destination: String,
    namespace: String,
    payload: String,
}

/// Keep a partial read alive across select! branches. Dropping the session
/// drops the reader and its reusable buffer, even if the peer stays silent.
fn read_frames(reader: impl AsyncRead + Unpin) -> impl Stream<Item = Frame> {
    stream::unfold((reader, Vec::new()), |(mut reader, mut body)| async move {
        loop {
            let length = reader.read_u32().await.ok()? as usize;
            if length > MAX_FRAME {
                return None;
            }
            body.resize(length, 0);
            reader.read_exact(&mut body).await.ok()?;
            if let Some(frame) = decode_message(&body) {
                return Some((frame, (reader, body)));
            }
        }
    })
}

async fn write_json<W: AsyncWrite + Unpin>(
    writer: &mut W,
    destination: &str,
    namespace: &str,
    message: &Value,
) -> Result<(), String> {
    let payload = message.to_string();
    write_frame(
        writer,
        &encode_message(SENDER_ID, destination, namespace, &payload),
    )
    .await
}

async fn write_frame<W: AsyncWrite + Unpin>(writer: &mut W, body: &[u8]) -> Result<(), String> {
    let mut frame = Vec::with_capacity(body.len() + 4);
    frame.extend_from_slice(&(body.len() as u32).to_be_bytes());
    frame.extend_from_slice(body);
    timeout(IDLE_TIMEOUT, writer.write_all(&frame))
        .await
        .map_err(|_| "The Cast device stopped reading messages")?
        .map_err(|e| format!("Lost connection to the Cast device ({e})"))
}

// The Cast channel's `CastMessage` protobuf has seven scalar fields, so it is
// encoded by hand rather than pulling in a protobuf toolchain:
// 1 protocol_version (enum, CASTV2_1_0 = 0), 2 source_id, 3 destination_id,
// 4 namespace, 5 payload_type (enum, STRING = 0), 6 payload_utf8, 7 payload_binary.

fn encode_message(source: &str, destination: &str, namespace: &str, payload: &str) -> Vec<u8> {
    let mut out = Vec::with_capacity(payload.len() + 96);
    out.extend_from_slice(&[0x08, 0x00]);
    put_string(&mut out, 2, source);
    put_string(&mut out, 3, destination);
    put_string(&mut out, 4, namespace);
    out.extend_from_slice(&[0x28, 0x00]);
    put_string(&mut out, 6, payload);
    out
}

fn put_string(out: &mut Vec<u8>, field: u8, value: &str) {
    out.push((field << 3) | 2);
    put_varint(out, value.len() as u64);
    out.extend_from_slice(value.as_bytes());
}

fn put_varint(out: &mut Vec<u8>, mut value: u64) {
    while value >= 0x80 {
        out.push((value as u8) | 0x80);
        value >>= 7;
    }
    out.push(value as u8);
}

fn varint(bytes: &[u8], at: &mut usize) -> Option<u64> {
    let mut value = 0_u64;
    for shift in (0..64).step_by(7) {
        let byte = *bytes.get(*at)?;
        *at += 1;
        value |= u64::from(byte & 0x7f) << shift;
        if byte & 0x80 == 0 {
            return Some(value);
        }
    }
    None
}

fn decode_message(bytes: &[u8]) -> Option<Frame> {
    let mut frame = Frame {
        source: String::new(),
        destination: String::new(),
        namespace: String::new(),
        payload: String::new(),
    };
    let mut at = 0;
    while at < bytes.len() {
        let key = varint(bytes, &mut at)?;
        let (field, wire) = (key >> 3, key & 7);
        match wire {
            0 => {
                varint(bytes, &mut at)?;
            }
            2 => {
                let length = usize::try_from(varint(bytes, &mut at)?).ok()?;
                let end = at.checked_add(length).filter(|end| *end <= bytes.len())?;
                let value = &bytes[at..end];
                at = end;
                let text = || String::from_utf8(value.to_vec()).ok();
                match field {
                    2 => frame.source = text()?,
                    3 => frame.destination = text()?,
                    4 => frame.namespace = text()?,
                    6 => frame.payload = text()?,
                    _ => {}
                }
            }
            _ => return None,
        }
    }
    Some(frame)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovery_only_publishes_changes_and_lists_each_receiver_once() {
        let mut directory = Directory::default();
        let receiver = Device {
            id: "tv".into(),
            name: "TV".into(),
            model: "Test".into(),
            address: "127.0.0.1:8009".parse().unwrap(),
        };
        assert!(directory.update("one".into(), Some(receiver.clone())));
        assert!(!directory.update("one".into(), Some(receiver.clone())));
        assert!(directory.update("two".into(), Some(receiver.clone())));
        assert_eq!(directory.snapshot().len(), 1);
        assert!(directory.update("one".into(), None));
        assert!(!directory.update("one".into(), None));
        assert!(directory.update(
            "two".into(),
            Some(Device {
                name: "Den".into(),
                ..receiver
            })
        ));
        assert_eq!(directory.snapshot()[0].name, "Den");
        assert!(directory.update("two".into(), None));
        assert!(directory.snapshot().is_empty());
    }

    /// A minimal Cast device: TLS with a self-signed certificate, LAUNCH →
    /// RECEIVER_STATUS, a Zoff receiver that says `receiverReady`, and STOP.
    async fn fake_receiver(
        listener: tokio::net::TcpListener,
        received: mpsc::UnboundedSender<Frame>,
    ) {
        let key = rcgen::generate_simple_self_signed(vec!["cast.local".into()]).unwrap();
        let config = rustls::ServerConfig::builder()
            .with_no_client_auth()
            .with_single_cert(
                vec![key.cert.der().clone()],
                rustls::pki_types::PrivateKeyDer::Pkcs8(key.signing_key.serialize_der().into()),
            )
            .unwrap();
        let (tcp, _) = listener.accept().await.unwrap();
        let tls = tokio_rustls::TlsAcceptor::from(Arc::new(config))
            .accept(tcp)
            .await
            .unwrap();
        let (reader, mut writer) = tokio::io::split(tls);
        let mut frames = std::pin::pin!(read_frames(reader));
        let reply = |source: &str, namespace: &str, payload: Value| {
            encode_message(source, SENDER_ID, namespace, &payload.to_string())
        };
        while let Some(frame) = frames.next().await {
            let message: Value = serde_json::from_str(&frame.payload).unwrap_or(Value::Null);
            let body = match (frame.namespace.as_str(), message["type"].as_str()) {
                (RECEIVER_NAMESPACE, Some("LAUNCH")) => {
                    assert_eq!(message["appId"], RECEIVER_APP_ID);
                    Some(reply(
                        PLATFORM_ID,
                        RECEIVER_NAMESPACE,
                        json!({
                            "type": "RECEIVER_STATUS",
                            "status": { "applications": [
                                { "appId": RECEIVER_APP_ID, "sessionId": "session-1", "transportId": "web-1" }
                            ] }
                        }),
                    ))
                }
                (CONNECTION_NAMESPACE, Some("CONNECT")) if frame.destination == "web-1" => {
                    Some(reply(
                        "web-1",
                        ZOFF_NAMESPACE,
                        json!({ "action": "receiverReady" }),
                    ))
                }
                (RECEIVER_NAMESPACE, Some("STOP")) => {
                    let _ = received.send(frame);
                    return;
                }
                (ZOFF_NAMESPACE, _) => {
                    let _ = received.send(frame);
                    None
                }
                _ => None,
            };
            if let Some(body) = body {
                write_frame(&mut writer, &body).await.unwrap();
            }
        }
    }

    #[tokio::test]
    async fn partial_cast_frames_survive_other_events_and_release_the_reader_on_drop() {
        let (reader, mut peer) = tokio::io::duplex(1024);
        let body = encode_message("tv", SENDER_ID, ZOFF_NAMESPACE, "hello");
        let header = (body.len() as u32).to_be_bytes();
        {
            let mut frames = std::pin::pin!(read_frames(reader));
            for part in [&header[..2], &header[2..], &body[..3]] {
                peer.write_all(part).await.unwrap();
                tokio::select! {
                    biased;
                    _ = frames.next() => panic!("Incomplete frame"),
                    _ = std::future::ready(()) => {}
                }
            }
            peer.write_all(&body[3..]).await.unwrap();
            let frame = timeout(Duration::from_secs(1), frames.next())
                .await
                .unwrap();
            assert_eq!(frame, decode_message(&body));
        }
        assert!(peer.write_all(&header).await.is_err());
    }

    #[tokio::test]
    async fn oversized_frames_are_rejected_before_reading_the_body() {
        let header = (MAX_FRAME as u32 + 1).to_be_bytes();
        let mut frames = std::pin::pin!(read_frames(&header[..]));
        assert_eq!(frames.next().await, None);
    }

    #[tokio::test]
    async fn casts_to_the_zoff_receiver_over_tls() {
        #[allow(deprecated)]
        let _ = rustls::crypto::ring::default_provider().install_default();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let device = Device {
            id: "tv".into(),
            name: "TV".into(),
            model: "Chromecast".into(),
            address: listener.local_addr().unwrap(),
        };
        let (received_tx, mut received) = mpsc::unbounded_channel();
        tokio::spawn(fake_receiver(listener, received_tx));

        let events = Arc::new(Mutex::new(Vec::new()));
        let sink = events.clone();
        let channel = Channel::<CastEvent>::new(move |body| {
            if let tauri::ipc::InvokeResponseBody::Json(json) = body {
                sink.lock().unwrap().push(json);
            }
            Ok(())
        });
        let (outgoing, rx) = mpsc::channel(PENDING_MESSAGES);
        let (ready, ready_rx) = oneshot::channel();
        let session = tokio::spawn(async move { run_session(&device, rx, ready, &channel).await });

        assert_eq!(ready_rx.await.unwrap(), Ok("session-1".to_owned()));
        outgoing
            .send(r#"{"action":"joinRoom","roomId":"electro"}"#.into())
            .await
            .unwrap();
        let join = received.recv().await.unwrap();
        assert_eq!(
            (join.namespace.as_str(), join.destination.as_str()),
            (ZOFF_NAMESPACE, "web-1")
        );
        assert!(join.payload.contains("electro"));

        // The receiver's own messages reach the webview channel.
        timeout(Duration::from_secs(2), async {
            while !events
                .lock()
                .unwrap()
                .iter()
                .any(|event| event.contains("receiverReady"))
            {
                tokio::time::sleep(Duration::from_millis(10)).await;
            }
        })
        .await
        .expect("receiverReady forwarded to the webview");

        drop(outgoing);
        let stop = received.recv().await.unwrap();
        assert!(stop.payload.contains("session-1"));
        assert_eq!(session.await.unwrap(), Ok(()));
    }

    #[test]
    fn cast_messages_round_trip() {
        let payload = r#"{"action":"joinRoom","roomId":"électro"}"#;
        let bytes = encode_message(SENDER_ID, "web-7", ZOFF_NAMESPACE, payload);
        assert_eq!(
            decode_message(&bytes),
            Some(Frame {
                source: SENDER_ID.into(),
                destination: "web-7".into(),
                namespace: ZOFF_NAMESPACE.into(),
                payload: payload.into(),
            })
        );
    }

    #[test]
    fn long_payloads_use_multi_byte_lengths() {
        let payload = format!(r#"{{"queue":"{}"}}"#, "x".repeat(70_000));
        let bytes = encode_message(SENDER_ID, PLATFORM_ID, RECEIVER_NAMESPACE, &payload);
        assert_eq!(
            decode_message(&bytes).map(|frame| frame.payload),
            Some(payload)
        );
    }

    #[test]
    fn truncated_messages_are_rejected() {
        let bytes = encode_message(SENDER_ID, PLATFORM_ID, RECEIVER_NAMESPACE, "{}");
        assert_eq!(decode_message(&bytes[..bytes.len() - 1]), None);
    }
}
