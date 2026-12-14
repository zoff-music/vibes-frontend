((link) => {
  const activate = () => {
    link.media = 'all';
  };
  if (link.sheet) {
    activate();
    return;
  }
  link.addEventListener('load', activate, { once: true });
  link.addEventListener(
    'error',
    () => {
      link.dataset.criticalStylesheet = 'error';
    },
    { once: true },
  );
})(document.currentScript.previousElementSibling);
