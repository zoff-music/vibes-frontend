import { useEffect } from 'preact/compat';

const samsungBackKey = 10009;

export function useSpatialNavigation(onBack: (() => void) | null = null) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (
        onBack &&
        (event.keyCode === samsungBackKey ||
          event.key === 'Escape' ||
          event.key === 'GoBack')
      ) {
        event.preventDefault();
        onBack();
        return;
      }

      const direction = getDirection(event.key);
      if (!direction) return;

      // Left and Right edit text until the caret reaches the corresponding edge.
      const field = document.activeElement;
      if (
        field instanceof HTMLInputElement &&
        field.selectionStart !== null &&
        field.selectionEnd !== null
      ) {
        if (direction === 'left' && field.selectionEnd > 0) return;
        if (direction === 'right' && field.selectionStart < field.value.length)
          return;
      }

      const candidates = getFocusableElements();

      if (candidates.length === 0) return;

      const activeElement = document.activeElement;

      if (
        !(activeElement instanceof HTMLElement) ||
        !candidates.includes(activeElement)
      ) {
        event.preventDefault();
        candidates[0]?.focus();

        return;
      }

      const nextElement = findNextElement(activeElement, candidates, direction);

      if (!nextElement) return;

      event.preventDefault();
      nextElement.focus();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);
}

type Direction = 'down' | 'left' | 'right' | 'up';

function getDirection(key: string): Direction | null {
  if (key === 'ArrowDown') return 'down';

  if (key === 'ArrowLeft') return 'left';

  if (key === 'ArrowRight') return 'right';

  if (key === 'ArrowUp') return 'up';

  return null;
}

function getFocusableElements() {
  const elements = document.querySelectorAll<HTMLElement>(
    'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]',
  );

  const entry = document.querySelector('[data-room-entry="true"]');
  return [...elements].filter((element) => {
    if (element.offsetParent === null) return false;
    // Suggestions overlap the library. Keep the header and open entry reachable.
    return (
      !entry || entry.contains(element) || Boolean(element.closest('header'))
    );
  });
}

function findNextElement(
  activeElement: HTMLElement,
  candidates: HTMLElement[],
  direction: Direction,
) {
  const active = getCenter(activeElement.getBoundingClientRect());
  let closest: HTMLElement | null = null;
  let closestScore = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    if (candidate === activeElement) continue;

    const center = getCenter(candidate.getBoundingClientRect());
    const horizontalDistance = center.x - active.x;
    const verticalDistance = center.y - active.y;

    if (!isInDirection(horizontalDistance, verticalDistance, direction)) {
      continue;
    }

    const primaryDistance =
      direction === 'left' || direction === 'right'
        ? Math.abs(horizontalDistance)
        : Math.abs(verticalDistance);
    const crossDistance =
      direction === 'left' || direction === 'right'
        ? Math.abs(verticalDistance)
        : Math.abs(horizontalDistance);
    const score = primaryDistance + crossDistance * crossAxisPenalty;

    if (score >= closestScore) continue;

    closest = candidate;
    closestScore = score;
  }

  return closest;
}

function getCenter(rect: DOMRect) {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function isInDirection(
  horizontalDistance: number,
  verticalDistance: number,
  direction: Direction,
) {
  if (direction === 'down') return verticalDistance > 0;

  if (direction === 'left') return horizontalDistance < 0;

  if (direction === 'right') return horizontalDistance > 0;

  return verticalDistance < 0;
}

const crossAxisPenalty = 2;
