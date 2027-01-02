// Bind the result to the view that submitted the request, even if the user
// navigates before the server answers. Never pass room or form data.
type Attempt = () => () => void;
let attempt: Attempt | null = null;

export function onRoomAttempt(listener: Attempt) {
  attempt = listener;
  return () => {
    if (attempt === listener) attempt = null;
  };
}

export function measureRoomAttempt() {
  return attempt?.();
}
