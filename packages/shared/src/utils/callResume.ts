// As a call ends, Bluetooth headsets and call apps send "play" to resume
// whatever the call paused. The desktop app reports when another app stops
// recording from the microphone; for a short while after, a "play" from
// outside Zoff is the call's, and must not start a room the listener paused.
const CALL_RESUME_MS = 10_000;
let callEndedAt = Number.NEGATIVE_INFINITY;

/** Another app (a call) just stopped recording from the microphone. */
export function noteCallEnded(at = Date.now()) {
  callEndedAt = at;
}

/** Whether a "play" from outside Zoff now would be a call's resume. */
export function isCallResume(at = Date.now()) {
  return at >= callEndedAt && at - callEndedAt < CALL_RESUME_MS;
}
