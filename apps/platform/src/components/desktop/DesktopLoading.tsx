/** Shown while a desktop page loads: a spinner in the middle of the content. */
export function DesktopLoading() {
  return (
    <div
      role="status"
      className="desktop-loading flex min-h-0 w-full flex-1 items-center justify-center"
    >
      <span className="border-theme border-t-primary size-7 animate-spin rounded-full border-2" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
