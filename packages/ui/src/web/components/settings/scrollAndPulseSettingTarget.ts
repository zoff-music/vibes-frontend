export function scrollAndPulseSettingTarget(targetId: string) {
  const target = document.getElementById(targetId);
  if (!target) return false;
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  target.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: target.hasAttribute('data-section') ? 'start' : 'center',
  });
  target.focus({ preventScroll: true });
  if (reducedMotion) return true;
  target.classList.remove('settings-search-target-pulse');
  void target.offsetWidth;
  target.classList.add('settings-search-target-pulse');
  const clear = () => target.classList.remove('settings-search-target-pulse');
  target.addEventListener('animationend', clear, { once: true });
  return true;
}
