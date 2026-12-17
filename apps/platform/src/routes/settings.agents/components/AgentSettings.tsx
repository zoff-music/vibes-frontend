import { useFetcher, useLoaderData } from '@kasperrt/smolter/preact';
import { Button } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import { SiteHero } from '../../../components/layout/SiteHero';
import { SitePage } from '../../../components/layout/SitePage';
import { siteUrl } from '../../../seo/metadata';
import { copyText } from '../../../utils/desktopBridge';
import type { AgentAccessData } from '../clientLoader';

const path = '/settings/agents';
const endpoint = `${siteUrl}/api/v1/mcp`;

function AgentKey() {
  const initial = useLoaderData<AgentAccessData>();
  const fetcher = useFetcher<AgentAccessData>();
  const [confirm, setConfirm] = useState<'issue' | 'revoke' | null>(null);
  const [visible, setVisible] = useState(false);
  const data = fetcher.data ?? initial;
  const busy = fetcher.state !== 'idle';
  const key = data?.issued;

  useEffect(() => {
    if (!data && fetcher.state === 'idle') void fetcher.load(path);
  }, [data, fetcher]);

  const submit = (intent: 'issue' | 'revoke') => {
    setConfirm(null);
    setVisible(false);
    void fetcher.submit({ intent }, { method: 'post', action: path });
  };

  return (
    <div className="grid gap-4">
      <h2 className="text-theme text-xl font-semibold">Agent key</h2>
      <p className="text-theme-muted text-sm leading-relaxed">
        A key shares this browser’s votes and room permissions, including admin
        access. An agent signing in or out of a room changes your access too.
        Only connect a client you trust.
      </p>
      {!data && <p role="status">Checking access…</p>}
      {data?.error && (
        <div className="grid justify-items-start gap-3">
          <p className="text-error text-sm" role="alert">
            {data.error}
          </p>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void fetcher.load(path)}
          >
            Check status
          </Button>
        </div>
      )}
      {data?.status && !data.status.active && (
        <div className="grid justify-items-start gap-3">
          <p role="status" className="text-theme-muted text-sm">
            No active key. Each key lasts 30 days.
          </p>
          <Button loading={busy} onClick={() => submit('issue')}>
            Generate key
          </Button>
        </div>
      )}
      {data?.status?.active && (
        <>
          <p role="status" className="text-sm font-medium">
            Key active
            {key && ` until ${new Date(key.expiresAt).toLocaleDateString()}`}
          </p>
          {key && !busy && (
            <div className="grid min-w-0 gap-3">
              <p className="text-theme-muted text-sm">
                Save this key now. You can’t retrieve it after leaving this
                page.
              </p>
              <code
                id="agent-key"
                className="border-theme bg-theme min-w-0 rounded-lg border p-3 font-mono text-sm break-all select-all"
              >
                {visible ? key.key : '••••••••••••••••'}
              </code>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void copyText(key.key, 'Key copied')}>
                  Copy key
                </Button>
                <Button
                  variant="secondary"
                  aria-controls="agent-key"
                  aria-expanded={visible}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? 'Hide' : 'Show'}
                </Button>
              </div>
            </div>
          )}
          {!confirm && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setConfirm('issue')}
              >
                Replace key
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => setConfirm('revoke')}
              >
                Revoke key
              </Button>
            </div>
          )}
          {confirm && (
            <div className="grid gap-3">
              <p className="text-sm">
                All clients using the current key will lose access immediately.
              </p>
              {confirm === 'revoke' && (
                <p className="text-theme-muted text-sm">
                  You may need to wait up to 24 hours to generate another key on
                  this network.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="destructive" onClick={() => submit(confirm)}>
                  {confirm === 'issue' ? 'Replace now' : 'Revoke now'}
                </Button>
                <Button variant="secondary" onClick={() => setConfirm(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function AgentSettings() {
  return (
    <SitePage>
      <SiteHero
        id="agent-access"
        title="AI agent access"
        description="Connect an MCP client to browse rooms, queue songs and manage playback. Anyone can browse. Changes require a key."
        aside={<AgentKey />}
      >
        <div className="mt-6 grid min-w-0 gap-4 text-sm leading-relaxed">
          <div className="grid gap-2">
            <h2 className="font-semibold">Streamable HTTP endpoint</h2>
            <div className="flex flex-wrap items-center gap-2">
              <code className="break-all select-all">{endpoint}</code>
              <Button
                size="small"
                variant="secondary"
                onClick={() => void copyText(endpoint, 'Endpoint copied')}
              >
                Copy URL
              </Button>
            </div>
          </div>
          <p>
            Save your key as the <code>X-Zoff-Agent-Key</code> header or a
            bearer token in your client’s secret settings. Keep it out of chats
            and URLs.
          </p>
          <p className="text-theme-muted">
            Find songs and playlists on Zoff or elsewhere, then give the agent a
            link or provider ID. Zoff fetches the metadata. Media search stays
            on the platform.
          </p>
        </div>
      </SiteHero>
    </SitePage>
  );
}
