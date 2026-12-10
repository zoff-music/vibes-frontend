import { Button, Input } from '@vibes/ui/web';
import { AdminUserCard } from '../components/AdminUserCard';
import { useAdminUsers } from '../hooks/useAdminUsers';

export function AdminUsers() {
  const {
    users,
    currentUser,
    fetcher,
    username,
    newPassword,
    resetAdminID,
    resetPassword,
    isSubmitting,
    handleUsernameChange,
    handleNewPasswordChange,
    handleResetPasswordChange,
    handleStartReset,
    cancelReset,
    handleDelete,
    handleResetPassword,
  } = useAdminUsers();

  return (
    <main className="space-y-6">
      <header>
        <h1 className="font-pixel text-3xl tracking-tight normal-case">
          Admin users
        </h1>
        <p className="text-theme-muted mt-1 text-sm">
          Create accounts, reset another admin&apos;s password, or revoke their
          access.
        </p>
      </header>

      {fetcher.data?.error && !fetcher.data.rateLimitMessage && (
        <p
          aria-live="polite"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500"
          role="alert"
        >
          {fetcher.data.error}
        </p>
      )}
      {fetcher.data?.message && (
        <p
          aria-live="polite"
          className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-700 dark:text-green-300"
          role="status"
        >
          {fetcher.data.message}
        </p>
      )}

      <section className="border-theme bg-theme-surface rounded-2xl border p-5 shadow-xs">
        <h2 className="text-theme font-sans text-base font-semibold tracking-normal normal-case">
          Create admin user
        </h2>
        <p className="text-theme-muted mt-1 text-xs sm:text-sm">
          Usernames are lowercase. Passwords must contain at least 16
          characters.
        </p>

        <fetcher.Form className="mt-5 grid gap-4 md:grid-cols-2" method="post">
          <input name="intent" type="hidden" value="createUser" />
          <Input
            label="Username"
            containerClassName="min-w-0"
            autoComplete="off"
            disabled={isSubmitting}
            maxLength={64}
            minLength={3}
            name="username"
            onChange={handleUsernameChange}
            pattern="[A-Za-z0-9_\-]+"
            required
            type="text"
            value={username}
          />
          <Input
            label="Password"
            containerClassName="min-w-0"
            autoComplete="new-password"
            disabled={isSubmitting}
            maxLength={128}
            minLength={16}
            name="password"
            onChange={handleNewPasswordChange}
            required
            type="password"
            value={newPassword}
          />
          <div className="md:col-span-2">
            <Button
              disabled={!username || newPassword.length < 16 || isSubmitting}
              size="field"
              type="submit"
              variant="primary"
            >
              Create Admin
            </Button>
          </div>
        </fetcher.Form>
      </section>

      <section className="space-y-3">
        {users.map((admin) => (
          <AdminUserCard
            admin={admin}
            currentUserID={currentUser?.id ?? ''}
            isSubmitting={isSubmitting}
            key={admin.id}
            onCancelReset={cancelReset}
            onDelete={handleDelete}
            onResetPassword={handleResetPassword}
            onResetPasswordChange={handleResetPasswordChange}
            onStartReset={handleStartReset}
            resetAdminID={resetAdminID}
            resetPassword={resetPassword}
          />
        ))}
      </section>
    </main>
  );
}
