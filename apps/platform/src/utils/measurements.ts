import { analyticsDisabled } from '@vibes/api';
import {
  type Measurement,
  type MeasurementVisit,
  placements,
  visitSchema,
} from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import { safeParse } from 'valibot';
import { onRoomAttempt } from './measurementEvents';

const visitKey = 'zoff.visit';
const dwell = 750;
const idle = 5000;
let memoryVisit: MeasurementVisit | undefined;

function source(): Measurement['source'] {
  const [, referrer] = safeWrap(() => new URL(document.referrer));
  if (!referrer) return 'direct';
  const host = referrer.hostname;
  if (host === location.hostname) return 'internal';
  if (/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return 'google';
  if (
    /(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|brave\.com)$/.test(
      host,
    )
  )
    return 'search';
  return 'referral';
}

function visit(page: Measurement['page']) {
  const now = Date.now();
  if (memoryVisit && memoryVisit.expires > now) return memoryVisit;
  const [, stored] = safeWrap((): unknown =>
    JSON.parse(sessionStorage.getItem(visitKey) ?? 'null'),
  );
  const parsed = safeParse(visitSchema, stored);
  if (
    parsed.success &&
    parsed.output.expires > now &&
    parsed.output.expires <= now + 1800000
  ) {
    memoryVisit = parsed.output;
    return memoryVisit;
  }
  memoryVisit = {
    visitId: crypto.randomUUID(),
    entry: page,
    source: source(),
    device: innerWidth < 768 ? 'narrow' : 'wide',
    expires: now + 1800000,
  };
  safeWrap(() => sessionStorage.setItem(visitKey, JSON.stringify(memoryVisit)));
  return memoryVisit;
}

function placement(element: Element) {
  const names: readonly string[] = placements;
  const slot = names.indexOf(element.getAttribute('data-measure') ?? '');
  return slot < 0 ? 0 : 1 << slot;
}

export function observePage(
  page: Measurement['page'],
  send: (snapshot: Measurement) => void,
) {
  if (analyticsDisabled() || !crypto.randomUUID) return;
  const { expires, ...identity } = visit(page);
  const variant =
    page === 'create' &&
    document
      .querySelector('form[data-start-variant]')
      ?.getAttribute('data-start-variant');
  const view: Measurement = {
    ...identity,
    page,
    viewId: crypto.randomUUID(),
    variant: variant === 'control' || variant === 'shortcut' ? variant : '',
    activeMs: 0,
    depth: 0,
    present: Array.from(document.querySelectorAll('[data-measure]')).reduce(
      (mask, node) => mask | placement(node),
      0,
    ),
    seen: 0,
    clicked: 0,
    clicks: 0,
    submitted: false,
    created: false,
  };
  const events = new AbortController();
  const options = { signal: events.signal, passive: true, capture: true };
  let focused = document.hasFocus() && !document.hidden;
  let last = performance.now();
  let activeUntil = last;
  let active = 0;
  let sent = '';
  let frame = 0;
  let pending = 0;
  let report = 0;
  const visibleSince = new Map<number, number>();

  function account() {
    const now = performance.now();
    if (focused) active += Math.max(0, Math.min(now, activeUntil) - last);
    last = now;
  }

  function flush() {
    account();
    if (analyticsDisabled()) return;
    view.activeMs = Math.min(1800000, Math.round(active));
    const key = JSON.stringify(view);
    if (sent === key) return;
    sent = key;
    send({ ...view });
  }

  function reportSoon() {
    if (report) return;
    report = window.setTimeout(() => {
      report = 0;
      flush();
    }, 1200);
  }

  // One layout pass on a scroll/resize frame or dwell deadline. Oversized
  // sections qualify when they fill at least half of the available viewport.
  function inspect() {
    frame = 0;
    clearTimeout(pending);
    if (!focused) return;
    const now = performance.now();
    let wait = Infinity;
    const visible = new Set<number>();
    const height = document.documentElement.scrollHeight;
    const depth = (100 * (scrollY + innerHeight + 1)) / Math.max(1, height);
    for (const threshold of [25, 50, 75, 100]) {
      if (threshold > view.depth && depth >= threshold) visible.add(-threshold);
    }
    for (const element of document.querySelectorAll('[data-measure]')) {
      const bit = placement(element);
      view.present |= bit;
      if (!bit || view.seen & bit) continue;
      const r = element.getBoundingClientRect();
      const w = Math.max(
        0,
        Math.min(innerWidth, r.right) - Math.max(0, r.left),
      );
      const h = Math.max(
        0,
        Math.min(innerHeight, r.bottom) - Math.max(0, r.top),
      );
      if (
        w * h > 0 &&
        2 * w * h >=
          Math.min(innerHeight, r.height) * Math.min(innerWidth, r.width)
      )
        visible.add(bit);
    }
    for (const key of visibleSince.keys()) {
      if (!visible.has(key)) visibleSince.delete(key);
    }
    for (const key of visible) {
      const since = visibleSince.get(key) ?? now;
      const remaining = dwell - (now - since);
      if (remaining > 0) {
        visibleSince.set(key, since);
        wait = Math.min(wait, remaining);
      } else {
        if (key < 0) view.depth = Math.max(view.depth, -key);
        else view.seen |= key;
        visibleSince.delete(key);
        reportSoon();
      }
    }
    if (Number.isFinite(wait))
      pending = window.setTimeout(schedule, Math.ceil(wait));
  }

  function schedule() {
    if (!frame && focused) frame = requestAnimationFrame(inspect);
  }

  function interact(event: Event) {
    if (!event.isTrusted || !focused) return;
    account();
    activeUntil = last + idle;
    if (event.type !== 'click' || !(event.target instanceof Element)) return;
    const element = event.target.closest('[data-measure]');
    if (element) {
      const bit = placement(element);
      view.present |= bit;
      view.seen |= bit;
      view.clicked |= bit;
    }
    view.clicks = Math.min(10000, view.clicks + 1);
    reportSoon();
  }

  function focusChanged(event: Event) {
    account();
    focused =
      event.type !== 'pagehide' &&
      event.type !== 'blur' &&
      !document.hidden &&
      document.hasFocus();
    activeUntil = last;
    if (focused) schedule();
    else {
      visibleSince.clear();
      flush();
    }
  }

  for (const type of ['focus', 'blur', 'pageshow', 'pagehide'])
    window.addEventListener(type, focusChanged, { signal: events.signal });
  document.addEventListener('visibilitychange', focusChanged, options);
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove', 'click'])
    window.addEventListener(type, interact, options);
  window.addEventListener('scroll', schedule, options);
  window.addEventListener('resize', schedule, options);
  const resize = new ResizeObserver(schedule);
  resize.observe(document.body);
  const stopAttempts =
    page === 'create' &&
    onRoomAttempt(() => {
      view.submitted = true;
      flush();
      return () => {
        view.created = true;
        flush();
      };
    });
  const heartbeat = window.setInterval(() => {
    if (focused) flush();
  }, 15000);
  function stop() {
    if (events.signal.aborted) return;
    events.abort();
    if (stopAttempts) stopAttempts();
    resize.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(pending);
    clearTimeout(report);
    clearTimeout(expire);
    clearInterval(heartbeat);
    flush();
  }
  const expire = window.setTimeout(stop, Math.max(0, expires - Date.now()));
  schedule();
  flush();
  return stop;
}
