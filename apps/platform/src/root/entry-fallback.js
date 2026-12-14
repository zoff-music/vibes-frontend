((entry) => {
  if (entry?.type !== 'module' || !entry.src) return;
  const url = new URL(entry.src);
  if (
    url.origin === location.origin ||
    !/^\/assets\/[\w-]+\.js$/.test(url.pathname)
  )
    return;

  const stop = () => {
    clearTimeout(timer);
    entry.removeEventListener('error', retry);
    entry.removeEventListener('load', stop);
  };
  const retry = () => {
    stop();
    if (document.documentElement.dataset.zoffStarted) return;
    const local = document.createElement('script');
    local.type = 'module';
    local.nonce = entry.nonce;
    local.src = location.origin + url.pathname;
    entry.replaceWith(local);
  };
  const timer = setTimeout(retry, 4000);
  entry.addEventListener('error', retry);
  entry.addEventListener('load', stop);
})(document.currentScript.previousElementSibling);
