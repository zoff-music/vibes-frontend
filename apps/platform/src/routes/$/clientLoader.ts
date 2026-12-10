// Unknown paths stay a 404 when routes render in the browser alone.
export function clientLoader() {
  return new Response('Not Found', { status: 404, statusText: 'Not Found' });
}
