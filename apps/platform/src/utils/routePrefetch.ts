interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/** Only warm visible route code on connections that can spare the bandwidth. */
export function routePrefetch() {
  const connection =
    typeof navigator === 'undefined'
      ? undefined
      : (navigator as Navigator & { connection?: Connection }).connection;
  if (
    connection?.saveData ||
    connection?.effectiveType === 'slow-2g' ||
    connection?.effectiveType === '2g'
  )
    return 'intent';
  return 'viewport';
}
