#[cfg(target_os = "macos")]
pub fn is_dark_appearance() -> bool {
    use objc2::{class, msg_send, runtime::AnyObject};
    use objc2_foundation::NSString;

    unsafe {
        let defaults: *mut AnyObject = msg_send![class!(NSUserDefaults), standardUserDefaults];
        if defaults.is_null() {
            return true;
        }
        let key = NSString::from_str("AppleInterfaceStyle");
        let style: *mut NSString = msg_send![defaults, stringForKey: &*key];
        if style.is_null() {
            return false;
        }
        (*style).to_string() == "Dark"
    }
}

#[cfg(target_os = "macos")]
pub fn show(
    window: &tauri::WebviewWindow,
    url: String,
    at: Option<(f64, f64)>,
) -> Result<(), String> {
    use objc2::{class, msg_send, rc::Retained, runtime::AnyObject};
    use objc2_foundation::{NSArray, NSPoint, NSRect, NSSize, NSString, NSURL};

    window
        .with_webview(move |webview| unsafe {
            let Some(url) = NSURL::URLWithString(&NSString::from_str(&url)) else {
                return;
            };
            let items = NSArray::from_slice(&[&*url]);
            let picker: *mut AnyObject = msg_send![class!(NSSharingServicePicker), alloc];
            let picker: *mut AnyObject = msg_send![picker, initWithItems: &*items];
            let Some(picker) = Retained::from_raw(picker) else {
                return;
            };
            let view = webview.inner().cast::<AnyObject>();
            let bounds: NSRect = msg_send![view, bounds];
            let flipped: bool = msg_send![view, isFlipped];
            let point = match at {
                Some((x, y)) => {
                    let cy = if flipped { y } else { bounds.size.height - y };
                    NSPoint::new(
                        x.clamp(8.0, (bounds.size.width - 8.0).max(8.0)),
                        cy.clamp(8.0, (bounds.size.height - 8.0).max(8.0)),
                    )
                }
                None => NSPoint::new(
                    bounds.size.width / 2.0,
                    if flipped { 60.0 } else { bounds.size.height - 60.0 },
                ),
            };
            let anchor = NSRect::new(point, NSSize::new(1.0, 1.0));
            let _: () =
                msg_send![&*picker, showRelativeToRect: anchor, ofView: view, preferredEdge: 1usize];
        })
        .map_err(|e| e.to_string())
}
