//! Loopback HTTP server for the desktop app.
//!
//! The UI is Platform's client build, embedded in the binary by Tauri and
//! served at `http://localhost:3018`. A stable HTTP origin keeps web storage
//! across restarts and gives provider embeds the referrer they require.
//! `/api` and Smolter data requests stream to Zoff's API (including SSE) with
//! the cookies the webview sends. No other runtime runs beside the app.

use bytes::Bytes;
use futures_util::TryStreamExt;
use http_body_util::{combinators::BoxBody, BodyExt, Empty, Full, StreamBody};
use hyper::{
    body::{Frame, Incoming},
    header::{self, HeaderMap, HeaderName, HeaderValue},
    server::conn::http1,
    service::service_fn,
    Method, Request, Response, StatusCode,
};
use hyper_util::rt::TokioIo;
use std::{
    borrow::Cow,
    convert::Infallible,
    io,
    sync::{Arc, OnceLock},
    time::Duration,
};
use tauri::{utils::assets::AssetKey, Assets, Context, Runtime, Wry};

pub const PORT: u16 = 3018;
const API_ORIGIN: &str = "https://zoff.me";
const DATA_ENDPOINT: &str = "/_vibes";

type Body = BoxBody<Bytes, io::Error>;

type Ui<R> = &'static dyn Assets<R>;

struct State<R: Runtime> {
    ui: Ui<R>,
    client: reqwest::Client,
}

/// Takes the UI Tauri embedded in the binary. Webviews load it from the
/// loopback origin rather than Tauri's own protocol, and without compression
/// each file is a static slice served without copying it onto the heap.
pub fn take_ui(context: &mut Context<Wry>) -> Ui<Wry> {
    static UI: OnceLock<Box<dyn Assets<Wry>>> = OnceLock::new();
    UI.get_or_init(|| context.set_assets(Box::new(NoAssets)))
        .as_ref()
}

struct NoAssets;

impl<R: Runtime> Assets<R> for NoAssets {
    fn get(&self, _key: &AssetKey) -> Option<Cow<'_, [u8]>> {
        None
    }

    fn iter(&self) -> Box<tauri::utils::assets::AssetsIter<'_>> {
        Box::new(std::iter::empty())
    }

    fn csp_hashes(
        &self,
        _html_path: &AssetKey,
    ) -> Box<dyn Iterator<Item = tauri::utils::assets::CspHash<'_>> + '_> {
        Box::new(std::iter::empty())
    }
}

/// Binds before any window opens, so a taken port fails startup instead of
/// silently pointing the app at another server.
pub fn bind() -> io::Result<std::net::TcpListener> {
    let listener = std::net::TcpListener::bind(("127.0.0.1", PORT))?;
    listener.set_nonblocking(true)?;
    Ok(listener)
}

pub fn start<R: Runtime>(ui: Ui<R>, listener: std::net::TcpListener) -> Result<(), String> {
    // Same provider the updater installs; whichever runs first wins.
    #[allow(deprecated)]
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    let client = reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .pool_idle_timeout(Duration::from_secs(30))
        .pool_max_idle_per_host(4)
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| e.to_string())?;
    let state = Arc::new(State { ui, client });

    tauri::async_runtime::spawn(async move {
        let Ok(listener) = tokio::net::TcpListener::from_std(listener) else {
            eprintln!("Zoff: unable to serve on port {PORT}");
            return;
        };
        loop {
            let Ok((stream, _)) = listener.accept().await else {
                continue;
            };
            let _ = stream.set_nodelay(true);
            let state = state.clone();
            tauri::async_runtime::spawn(async move {
                let service = service_fn(move |req| handle(state.clone(), req));
                let _ = http1::Builder::new()
                    .keep_alive(true)
                    .serve_connection(TokioIo::new(stream), service)
                    .await;
            });
        }
    });
    Ok(())
}

async fn handle<R: Runtime>(
    state: Arc<State<R>>,
    req: Request<Incoming>,
) -> Result<Response<Body>, Infallible> {
    let path = req.uri().path();
    if path == "/api" || path.starts_with("/api/") || is_data_request(path) {
        return Ok(proxy(&state, req).await);
    }
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return Ok(status(StatusCode::METHOD_NOT_ALLOWED));
    }
    let head = req.method() == Method::HEAD;
    Ok(serve_asset(state.ui, path, head))
}

/// Routes without a client loader (legal pages) load through the server
/// transport, which zoff.me answers for the same Platform build.
fn is_data_request(path: &str) -> bool {
    path == DATA_ENDPOINT
}

/// Files have an extension; every other path is a client route rendered by
/// the shell document.
fn is_file_path(path: &str) -> bool {
    path.rsplit('/')
        .next()
        .is_some_and(|name| name.contains('.'))
}

fn serve_asset<R: Runtime>(ui: Ui<R>, path: &str, head: bool) -> Response<Body> {
    if path.contains("..") || path.contains('\0') {
        return status(StatusCode::BAD_REQUEST);
    }
    let file = is_file_path(path);
    let key = if file { path } else { "/index.html" };
    let Some(bytes) = ui.get(&AssetKey::from(key)) else {
        return status(StatusCode::NOT_FOUND);
    };
    let length = bytes.len();
    let body = match (head, bytes) {
        (true, _) => Empty::new().map_err(never).boxed(),
        (false, Cow::Borrowed(bytes)) => {
            Full::new(Bytes::from_static(bytes)).map_err(never).boxed()
        }
        (false, Cow::Owned(bytes)) => Full::new(Bytes::from(bytes)).map_err(never).boxed(),
    };
    let cache = if path.starts_with("/assets/") {
        "public, max-age=31536000, immutable"
    } else if file && !path.ends_with(".json") && !path.ends_with(".html") {
        "public, max-age=3600"
    } else {
        "no-cache"
    };
    let mut response = Response::new(body);
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static(mime_type(key)),
    );
    headers.insert(header::CONTENT_LENGTH, HeaderValue::from(length));
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static(cache));
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    response
}

fn mime_type(path: &str) -> &'static str {
    match path.rsplit_once('.').map(|(_, ext)| ext) {
        Some("html") => "text/html; charset=utf-8",
        Some("js" | "mjs") => "text/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json") => "application/json; charset=utf-8",
        Some("webmanifest") => "application/manifest+json",
        Some("svg") => "image/svg+xml",
        Some("png") => "image/png",
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("webp") => "image/webp",
        Some("avif") => "image/avif",
        Some("gif") => "image/gif",
        Some("ico") => "image/x-icon",
        Some("woff2") => "font/woff2",
        Some("woff") => "font/woff",
        Some("txt") => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

#[cfg(target_os = "macos")]
extern "C" {
    fn malloc_zone_pressure_relief(zone: *mut std::ffi::c_void, goal: usize) -> usize;
}

/// Hands memory freed after page loads and closed windows back to the
/// system, so the app's footprint tracks what it actually holds.
#[cfg(target_os = "macos")]
pub fn relieve_memory() {
    unsafe {
        malloc_zone_pressure_relief(std::ptr::null_mut(), 0);
    }
}

fn is_hop_by_hop(name: &HeaderName) -> bool {
    matches!(
        name.as_str(),
        "connection"
            | "keep-alive"
            | "proxy-connection"
            | "proxy-authenticate"
            | "proxy-authorization"
            | "te"
            | "trailer"
            | "transfer-encoding"
            | "upgrade"
    )
}

fn upstream_request(client: &reqwest::Client, req: Request<Incoming>) -> reqwest::RequestBuilder {
    let (parts, body) = req.into_parts();
    let target = parts
        .uri
        .path_and_query()
        .map_or("/", |value| value.as_str());

    let mut headers = HeaderMap::with_capacity(parts.headers.len());
    for (name, value) in &parts.headers {
        if is_hop_by_hop(name)
            || name == header::HOST
            || name == header::ORIGIN
            || name == header::REFERER
            || name == header::CONTENT_LENGTH
        {
            continue;
        }
        headers.append(name.clone(), value.clone());
    }
    headers.insert(header::ORIGIN, HeaderValue::from_static(API_ORIGIN));
    headers.insert(
        header::REFERER,
        HeaderValue::from_static("https://zoff.me/"),
    );

    let mut request = client
        .request(parts.method.clone(), format!("{API_ORIGIN}{target}"))
        .headers(headers);
    if parts.method != Method::GET && parts.method != Method::HEAD {
        // Preserve the HTTP size hint and let the upstream connection apply
        // backpressure instead of holding the entire upload in the shell.
        request = request.body(reqwest::Body::wrap(body));
    }

    request
}

async fn proxy<R: Runtime>(state: &State<R>, req: Request<Incoming>) -> Response<Body> {
    let upstream = match upstream_request(&state.client, req).send().await {
        Ok(upstream) => upstream,
        Err(_) => {
            let mut response = Response::new(
                Full::new(Bytes::from_static(
                    br#"{"error":"Upstream API unreachable"}"#,
                ))
                .map_err(never)
                .boxed(),
            );
            *response.status_mut() = StatusCode::BAD_GATEWAY;
            response.headers_mut().insert(
                header::CONTENT_TYPE,
                HeaderValue::from_static("application/json; charset=utf-8"),
            );
            return response;
        }
    };

    let mut response = Response::builder().status(upstream.status());
    if let Some(headers) = response.headers_mut() {
        for (name, value) in upstream.headers() {
            if is_hop_by_hop(name) {
                continue;
            }
            if name == header::SET_COOKIE {
                // The app origin is plain-HTTP loopback; Secure cookies would
                // never be sent back to it.
                if let Ok(cookie) = value.to_str() {
                    if let Ok(value) = HeaderValue::from_str(&strip_secure(cookie)) {
                        headers.append(name.clone(), value);
                    }
                }
                continue;
            }
            headers.append(name.clone(), value.clone());
        }
    }
    // Streams chunk by chunk, so server-sent events arrive as they are sent;
    // dropping the webview connection drops the upstream request.
    let stream = upstream
        .bytes_stream()
        .map_ok(Frame::data)
        .map_err(io::Error::other);
    response
        .body(BodyExt::boxed(StreamBody::new(stream)))
        .unwrap_or_else(|_| status(StatusCode::BAD_GATEWAY))
}

fn strip_secure(cookie: &str) -> String {
    cookie
        .split(';')
        .filter(|part| !part.trim().eq_ignore_ascii_case("secure"))
        .collect::<Vec<_>>()
        .join(";")
}

fn status(code: StatusCode) -> Response<Body> {
    let mut response = Response::new(Empty::new().map_err(never).boxed());
    *response.status_mut() = code;
    response
}

fn never(never: Infallible) -> io::Error {
    match never {}
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn uploads_forward_the_first_chunk_before_the_webview_finishes() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        #[allow(deprecated)]
        let _ = rustls::crypto::ring::default_provider().install_default();
        let client = reqwest::Client::new();
        let (mut webview, socket) = tokio::io::duplex(1024);
        let forwarded = tokio::sync::Notify::new();
        let service = service_fn(|request| async {
            let mut request = upstream_request(&client, request).build().unwrap();
            assert_eq!(request.url().as_str(), "https://zoff.me/api/items?q=1");
            let mut body = request.body_mut().take().unwrap();
            assert_eq!(hyper::body::Body::size_hint(&body).exact(), Some(6));
            let first = body.frame().await.unwrap().unwrap().into_data().unwrap();
            assert_eq!(first, "abc");
            forwarded.notify_one();
            assert_eq!(body.collect().await.unwrap().to_bytes(), "def");
            Ok::<_, Infallible>(status(StatusCode::NO_CONTENT))
        });
        let connection = http1::Builder::new().serve_connection(TokioIo::new(socket), service);
        let upload = async {
            webview
                .write_all(b"POST /api/items?q=1 HTTP/1.1\r\nHost: localhost\r\nContent-Length: 6\r\nConnection: close\r\n\r\nabc")
                .await
                .unwrap();
            forwarded.notified().await;
            webview.write_all(b"def").await.unwrap();
            let mut reply = String::new();
            webview.read_to_string(&mut reply).await.unwrap();
            assert!(reply.starts_with("HTTP/1.1 204"));
        };
        tokio::time::timeout(Duration::from_secs(2), async {
            let (result, ()) = tokio::join!(connection, upload);
            result.unwrap();
        })
        .await
        .expect("upload should not wait for the whole request");
    }

    #[test]
    fn strips_only_the_secure_attribute() {
        assert_eq!(
            strip_secure("session=abc; Path=/; Secure; HttpOnly; SameSite=Lax"),
            "session=abc; Path=/; HttpOnly; SameSite=Lax"
        );
        assert_eq!(strip_secure("a=secure-value; secure"), "a=secure-value");
    }

    #[test]
    fn routes_data_requests_and_files() {
        assert!(is_data_request("/_vibes"));
        assert!(!is_data_request("/_vibes-manifest.json"));
        assert!(!is_data_request("/library"));
        assert!(is_file_path("/assets/app-123.js"));
        assert!(is_file_path("/_vibes-manifest.json"));
        assert!(!is_file_path("/electro"));
        assert!(!is_file_path("/rooms/create"));
    }

    #[test]
    fn types_served_files() {
        assert_eq!(mime_type("/assets/a.js"), "text/javascript; charset=utf-8");
        assert_eq!(mime_type("/index.html"), "text/html; charset=utf-8");
        assert_eq!(mime_type("/assets/f.woff2"), "font/woff2");
        assert_eq!(mime_type("/unknown"), "application/octet-stream");
    }
}
