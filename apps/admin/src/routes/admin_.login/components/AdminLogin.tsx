import { useFetcher } from '@kasperrt/smolter/preact';
import { showRateLimitMessageToast } from '@vibes/shared';
import { Button, Input } from '@vibes/ui/web';
import { type ChangeEvent, useEffect, useState } from 'preact/compat';
import type { AdminActionData } from '../action';

export function AdminLogin() {
  const fetcher = useFetcher<AdminActionData>();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const isSubmitting = fetcher.state !== 'idle';

  useEffect(() => {
    if (fetcher.data?.rateLimitMessage) {
      showRateLimitMessageToast(fetcher.data.rateLimitMessage);
    }
  }, [fetcher.data]);

  const handleUsernameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUsername(event.currentTarget.value);
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPassword(event.currentTarget.value);
  };

  return (
    <main className="text-theme relative grid flex-1 place-items-center px-4 py-12 sm:px-6">
      <div className="relative z-10 w-full max-w-md">
        <div className="border-theme bg-theme-surface rounded-2xl border p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <p className="border-theme bg-theme text-theme-muted inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
              <span
                aria-hidden="true"
                className="bg-primary size-1.5 rounded-full"
              />
              Zoff administration
            </p>
            <h1 className="font-pixel text-theme mt-4 text-3xl leading-tight tracking-tight normal-case">
              Admin access
            </h1>
            <p className="text-theme-muted mt-2 text-sm">
              Sign in with your administrator account.
            </p>
          </div>

          <fetcher.Form
            action="/admin/login"
            className="grid gap-4"
            method="post"
          >
            <input name="intent" type="hidden" value="login" />
            <Input
              label="Username"
              containerClassName="mb-0 min-w-0"
              autoComplete="username"
              disabled={isSubmitting}
              maxLength={64}
              minLength={3}
              name="username"
              onChange={handleUsernameChange}
              placeholder="Username"
              required
              type="text"
              value={username}
            />

            <Input
              label="Password"
              containerClassName="mb-0 min-w-0"
              autoComplete="current-password"
              disabled={isSubmitting}
              maxLength={128}
              minLength={16}
              name="password"
              onChange={handlePasswordChange}
              placeholder="Password"
              required
              type="password"
              value={password}
            />

            {fetcher.data?.error && (
              <p
                aria-live="polite"
                className="border-error/30 bg-error/10 text-error rounded-xl border px-3 py-2 text-xs"
                role="alert"
              >
                {fetcher.data.error}
              </p>
            )}

            <Button
              className="mt-1 w-full"
              disabled={!username || !password || isSubmitting}
              size="field"
              type="submit"
              variant="primary"
            >
              {isSubmitting ? 'Signing in…' : 'Enter dashboard'}
            </Button>
          </fetcher.Form>
        </div>
      </div>
    </main>
  );
}
