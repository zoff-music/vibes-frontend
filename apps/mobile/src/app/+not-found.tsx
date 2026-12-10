import { Redirect } from 'expo-router';

/** Unknown native paths fall back to the home screen instead of an error page. */
export default function NotFoundRoute() {
  return <Redirect href="/" />;
}
