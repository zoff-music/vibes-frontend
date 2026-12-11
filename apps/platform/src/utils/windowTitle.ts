// Route metadata writes web page titles on every navigation; the desktop
// window keeps its own. One observer serves the whole document, so two shell
// renders (a room opening while Library is still loading) can never trade
// titles back and forth: each write would wake the other's observer, and
// the window froze on "Loading" with every control dead.
let windowTitle = '';
let observer: MutationObserver | null = null;

function apply() {
  if (windowTitle && document.title !== windowTitle) {
    document.title = windowTitle;
  }
}

/** Keeps the desktop window's title, whatever route metadata writes. */
export function keepWindowTitle(title: string) {
  // document.title reads back trimmed and collapsed; store it that way so a
  // title with extra spaces does not look changed after every write.
  windowTitle = title.replace(/\s+/g, ' ').trim();
  apply();
  if (observer) return;
  observer = new MutationObserver(apply);
  observer.observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}
