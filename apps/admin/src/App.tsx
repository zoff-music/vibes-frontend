import { Outlet } from '@kasperrt/smolter/preact';
import { SiteFooter, SiteLayout, ToastViewport } from '@vibes/ui/web';
import { AdminHeader } from './components/AdminHeader';
import { AdminLayout } from './components/AdminLayout';

export function App() {
  return (
    <>
      <ToastViewport />
      <div
        aria-hidden="true"
        className="bg-theme pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.09),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.14),transparent_70%)]" />
        <div className="absolute -right-32 bottom-0 h-[28rem] w-[48rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.08),transparent_70%)]" />
      </div>
      <SiteLayout
        contentClassName="flex flex-col"
        header={<AdminHeader />}
        footer={<SiteFooter />}
      >
        <AdminLayout>
          <Outlet />
        </AdminLayout>
      </SiteLayout>
    </>
  );
}
