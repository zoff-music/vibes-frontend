import {
  type ActionFunctionArgs,
  data,
  redirect,
} from '@kasperrt/smolter/preact';
import { getRateLimitMessage } from '@vibes/api';
import { getServerApi } from '../../http.server';

export interface AdminActionData {
  error?: string;
  rateLimitMessage?: string;
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const intent = String(formData.get('intent') ?? '');
  let setCookieHeaders: string[] = [];
  const serverApi = getServerApi(request, {
    fetchLifecycle: {
      afterResponse(apiRequest, response) {
        if (!apiRequest.url.includes('/admin/sessions')) {
          return;
        }

        setCookieHeaders = response.headers.getSetCookie();
      },
    },
  });
  const cookieHeader = request.headers.get('cookie');
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;

  if (intent === 'logout') {
    const [error] = await serverApi.delete('/admin/sessions', null, {
      headers,
      signal: request.signal,
    });

    if (error) {
      return getActionError(error, 'Failed to sign out.');
    }

    return redirect('/admin/login', {
      headers: getResponseHeaders(setCookieHeaders),
    });
  }

  if (intent !== 'login') {
    return data<AdminActionData>(
      { error: 'Unsupported admin action.' },
      { status: 400 },
    );
  }

  const username = String(formData.get('username') ?? '');
  const password = String(formData.get('password') ?? '');
  const [error, session] = await serverApi.post(
    '/admin/sessions',
    null,
    { username, password },
    { headers, signal: request.signal },
  );

  if (error || !session?.authorized) {
    return getActionError(error, 'Invalid admin username or password.');
  }

  return redirect('/admin/overview', {
    headers: getResponseHeaders(setCookieHeaders),
  });
}

function getActionError(error: Error | null, fallback: string) {
  const rateLimitMessage = error ? getRateLimitMessage(error) : null;

  return {
    error: rateLimitMessage ?? fallback,
    ...(rateLimitMessage && { rateLimitMessage }),
  };
}

function getResponseHeaders(setCookieHeaders: string[]) {
  if (setCookieHeaders.length === 0) {
    return undefined;
  }

  const headers = new Headers();

  for (const setCookieHeader of setCookieHeaders) {
    headers.append('Set-Cookie', setCookieHeader);
  }

  return headers;
}
