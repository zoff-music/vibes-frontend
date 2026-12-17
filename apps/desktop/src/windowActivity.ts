const idleAfterMs = 15_000;

/** Send transitions only. A burst of input updates one deadline, and a
 * passive listener has no timer running once the window is idle. */
export function windowActivity(report: (idle: boolean) => void) {
  let deadline = performance.now() + idleAfterMs;
  let idle = false;

  function settle() {
    const remaining = deadline - performance.now();
    if (remaining > 0) {
      setTimeout(settle, Math.ceil(remaining));
      return;
    }
    idle = true;
    report(true);
  }

  setTimeout(settle, idleAfterMs);
  return () => {
    deadline = performance.now() + idleAfterMs;
    if (!idle) return;
    idle = false;
    report(false);
    setTimeout(settle, idleAfterMs);
  };
}
