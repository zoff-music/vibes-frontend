import { Form, useLoaderData, useNavigation } from '@kasperrt/smolter/preact';
import { Button, Input, LinkButton, Select } from '@vibes/ui/web';
import type { AdminReactionsLoaderData } from '../loader';
import { reactionPageSize, reactionPageUrl } from '../utils/page';

export function AdminReactions() {
  const { result, platform, q } = useLoaderData<AdminReactionsLoaderData>();
  const pending = useNavigation().state !== 'idle';

  return (
    <main className="space-y-6">
      <h1 className="font-pixel text-3xl tracking-tight normal-case">
        Changelog reactions
      </h1>
      <Form
        key={`${platform}:${q}`}
        method="get"
        action="/admin/reactions"
        role="search"
        aria-label="Filter changelog reactions"
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <Input
          type="search"
          name="q"
          aria-label="Search by version"
          placeholder="Search by version…"
          maxLength={32}
          defaultValue={q}
          containerClassName="mb-0 min-w-0 flex-1"
        />
        <Select
          aria-label="Filter by platform"
          name="platform"
          defaultValue={platform}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All platforms</option>
          <option value="desktop">Desktop</option>
          <option value="mobile">Mobile</option>
        </Select>
        <Button
          type="submit"
          variant="tertiary"
          size="field"
          disabled={pending}
        >
          Search
        </Button>
      </Form>
      {result.count === 0 && (
        <p className="border-theme bg-theme-surface text-theme-muted rounded-2xl border p-6 text-sm">
          {platform || q
            ? 'No releases match these filters.'
            : 'No changelog reactions yet.'}
        </p>
      )}
      {result.count > 0 && (
        <div className="border-theme bg-theme-surface overflow-x-auto rounded-2xl border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Reaction counts by platform and release version
            </caption>
            <thead className="text-theme-muted text-xs tracking-wider uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Platform
                </th>
                <th scope="col" className="px-4 py-3">
                  Version
                </th>
                <th scope="col" className="px-4 py-3">
                  Reactions
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {result.releases.map((release) => (
                <tr
                  key={`${release.platform}/${release.version}`}
                  className="border-theme border-t"
                >
                  <td className="px-4 py-3">
                    {release.platform === 'desktop' ? 'Desktop' : 'Mobile'}
                  </td>
                  <th
                    scope="row"
                    className="px-4 py-3 font-medium tabular-nums"
                  >
                    {release.version}
                  </th>
                  <td className="px-4 py-3">
                    <ul className="flex flex-wrap gap-x-4 gap-y-1">
                      {Object.entries(release.counts)
                        .sort(([, a], [, b]) => b - a)
                        .map(([emoji, count]) => (
                          <li
                            key={emoji}
                            className="inline-flex items-center gap-1.5 tabular-nums"
                          >
                            <span>{emoji}</span> <span>{count}</span>
                          </li>
                        ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {release.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.total > reactionPageSize && (
        <nav
          aria-label="Release pagination"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-theme-muted text-sm">
            {result.from + 1}–{result.to + 1} of {result.total} releases
          </p>
          <div className="flex gap-2">
            {result.from > 0 && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={reactionPageUrl(
                  platform,
                  q,
                  Math.max(0, result.from - reactionPageSize),
                )}
              >
                Previous
              </LinkButton>
            )}
            {result.to + 1 < result.total && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={reactionPageUrl(platform, q, result.to + 1)}
              >
                Next
              </LinkButton>
            )}
          </div>
        </nav>
      )}
    </main>
  );
}
