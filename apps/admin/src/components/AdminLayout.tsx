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
    <div className="text-theme relative mx-auto w-full max-w-6xl px-5 py-6 sm:px-6">
      <div className="space-y-8">
        <div className="border-theme border-b pb-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-theme-subtle text-xs tracking-widest uppercase">
                Zoff administration
              </p>
              <p className="text-2xl font-black tracking-tight">
                {session.user.username}
              </p>
            </div>

            <fetcher.Form action="/admin/login" method="post">
              <input name="intent" type="hidden" value="logout" />
              <Button disabled={isSubmitting} type="submit" variant="secondary">
                Sign Out
              </Button>
            </fetcher.Form>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
