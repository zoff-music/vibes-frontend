import { useFetcher, useRootData } from '@kasperrt/smolter/preact';
import { showRateLimitMessageToast } from '@vibes/shared';
import { Button } from '@vibes/ui/web';
import { useEffect } from 'preact/compat';
import type { AdminActionData } from '../routes/admin_.login/action';
import type { AdminLoaderData } from '../utils/admin-session/loader';

interface LayoutProps {
  children: import('preact').ComponentChildren;
}

export function AdminLayout({ children }: LayoutProps) {
  const {
    admin: { session },
  } = useRootData<{ admin: AdminLoaderData }>();
  const fetcher = useFetcher<AdminActionData>();
  const isSubmitting = fetcher.state !== 'idle';

  useEffect(() => {
    if (fetcher.data?.rateLimitMessage)
      showRateLimitMessageToast(fetcher.data.rateLimitMessage);
  }, [fetcher.data]);

  if (!session.authorized || !session.user) return <>{children}</>;

  return (
    <div className="text-theme relative mx-auto w-full max-w-6xl px-5 py-8 sm:px-6">
      <div className="space-y-8">
        <div className="border-theme flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <div>
            <p className="text-theme-subtle text-xs font-medium tracking-wider uppercase">
              Zoff administration
            </p>
            <p className="text-theme mt-0.5 text-lg font-semibold">
              {session.user.username}
            </p>
          </div>

          <fetcher.Form action="/admin/login" method="post">
            <input name="intent" type="hidden" value="logout" />
            <Button
              disabled={isSubmitting}
              size="small"
              type="submit"
              variant="tertiary"
            >
              Sign out
            </Button>
          </fetcher.Form>
        </div>

        {children}
      </div>
    </div>
  );
}
