// Controller settings use the shared profile fetcher. Embed updates and
// controller actions revalidate only the matched page, never the site root.
export function shouldRevalidate() {
  return false;
}
