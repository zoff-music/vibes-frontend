const buffer = 2;

interface RowWindow {
  start: number;
  end: number;
}

// Keep the existing rows until the viewport nears either edge of the buffer.
// This avoids rebuilding the virtual list on every single-row scroll.
export function rowWindow(
  top: number,
  height: number,
  rowHeight: number,
  total: number,
  previous?: RowWindow,
  overscan = 6,
): RowWindow {
  const scroll = Math.max(0, Math.min(top, total * rowHeight - height));
  const first = Math.floor(scroll / rowHeight);
  const end = Math.ceil((scroll + height) / rowHeight);
  if (
    previous &&
    previous.start <= Math.max(0, first - buffer) &&
    previous.end >= Math.min(total, end + buffer) &&
    previous.end <= total &&
    previous.end - previous.start <= end - first + overscan * 2 + 1
  )
    return previous;

  return {
    start: Math.max(0, first - overscan),
    end: Math.min(total, end + overscan),
  };
}

// The Library scrolls with the document below the toolbar and featured rooms.
// Each mounted row can start a playback request, so keep a smaller margin.
export function libraryWindow(
  top: number,
  height: number,
  rowHeight: number,
  total: number,
  previous?: RowWindow,
): RowWindow {
  const visibleHeight = height + Math.min(0, top);
  if (visibleHeight <= 0)
    return previous?.end === 0 ? previous : { start: 0, end: 0 };

  return rowWindow(top, visibleHeight, rowHeight, total, previous, 4);
}
