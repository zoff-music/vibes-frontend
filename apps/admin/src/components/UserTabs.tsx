import { NavLink } from '@kasperrt/smolter/preact';
import { siteNavigationClassName } from '@vibes/ui/web';

export function UserTabs() {
  return (
    <header className="space-y-3">
      <h1 className="font-pixel text-3xl tracking-tight normal-case">Users</h1>
      <nav
        aria-label="User management"
        className="bg-theme-surface border-theme inline-flex gap-1 rounded-xl border p-1"
      >
        <NavLink end to="/admin/users" className={siteNavigationClassName}>
          Moderators
        </NavLink>
        <NavLink
          to="/admin/users/listeners"
          className={siteNavigationClassName}
        >
          Users
        </NavLink>
      </nav>
    </header>
  );
}
