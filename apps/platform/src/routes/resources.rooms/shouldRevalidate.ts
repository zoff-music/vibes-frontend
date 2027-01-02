// Each fetcher remembers its last URL, which can belong to a hidden tab
// or an unused prefetch. Only the active list should request a new page.
export function shouldRevalidate() {
  return false;
}
