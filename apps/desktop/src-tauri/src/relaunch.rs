//! Restarts Zoff into a freshly installed update.
//!
//! Tauri's restart starts a new instance (`open -n`) while the old one is
//! still running, so macOS registers it as a second copy of the app and the
//! Dock shows an extra icon beside the one already there. Instead a detached
//! helper waits for this process to exit, then opens the bundle normally.

use std::{
    io,
    os::unix::process::CommandExt,
    path::Path,
    process::{Command, Stdio},
};

/// `$1` is the exiting process, `$2` the app bundle. Gives up after 30 s
/// rather than open a second copy beside one that never quit.
const WAIT_THEN_OPEN: &str = r#"i=0
while /bin/kill -0 "$1" 2>/dev/null; do
  i=$((i + 1))
  [ "$i" -gt 150 ] && exit 0
  /bin/sleep 0.2
done
/bin/sleep 0.3
exec /usr/bin/open "$2"
"#;

/// The `.app` bundle containing `binary` (`Zoff.app/Contents/MacOS/zoff-desktop`).
pub fn bundle(binary: &Path) -> Option<&Path> {
    let bundle = binary.parent()?.parent()?.parent()?;
    bundle
        .extension()
        .is_some_and(|ext| ext == "app")
        .then_some(bundle)
}

/// Starts the helper outside this process group, so it outlives the exit.
pub fn after_exit(bundle: &Path) -> io::Result<()> {
    Command::new("/bin/sh")
        .arg("-c")
        .arg(WAIT_THEN_OPEN)
        .arg("zoff-relaunch")
        .arg(std::process::id().to_string())
        .arg(bundle)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0)
        .spawn()
        .map(drop)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn finds_the_app_bundle() {
        let binary = PathBuf::from("/Applications/Zoff.app/Contents/MacOS/zoff-desktop");
        assert_eq!(bundle(&binary), Some(Path::new("/Applications/Zoff.app")));
        let loose = PathBuf::from("/Users/me/target/release/zoff-desktop");
        assert_eq!(bundle(&loose), None);
    }

    #[test]
    fn opens_the_bundle_only_after_the_process_exits() {
        let dir = std::env::temp_dir().join(format!("zoff-relaunch-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let marker = dir.join("opened");
        // Stand-in for `open`: records when it ran.
        let script = WAIT_THEN_OPEN.replace("/usr/bin/open \"$2\"", "/usr/bin/touch \"$2\"");
        let mut waited_on = Command::new("/bin/sleep").arg("1").spawn().unwrap();
        let mut helper = Command::new("/bin/sh")
            .arg("-c")
            .arg(&script)
            .arg("zoff-relaunch")
            .arg(waited_on.id().to_string())
            .arg(&marker)
            .spawn()
            .unwrap();
        std::thread::sleep(std::time::Duration::from_millis(500));
        assert!(!marker.exists(), "opened while the old process still ran");
        waited_on.wait().unwrap();
        helper.wait().unwrap();
        assert!(marker.exists());
        std::fs::remove_dir_all(dir).unwrap();
    }
}
