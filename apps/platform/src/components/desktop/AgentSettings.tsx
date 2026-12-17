import { useFetcher } from '@kasperrt/smolter/preact';
import type { McpKey } from '@vibes/models';
import { CheckCircleIcon, CopyIcon, InfoIcon } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import type { AgentAccessData } from '../../routes/resources.agents/clientLoader';
import { siteUrl } from '../../seo/metadata';
import { copyText } from '../../utils/desktopBridge';
import { FormSection, PushButton } from './controls';

const path = '/resources/agents';
const endpoint = `${siteUrl}/api/v1/mcp`;

interface IssuedKeyProps {
  issued: McpKey;
}

function IssuedKey({ issued }: IssuedKeyProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="grid min-w-0 gap-2 px-4 py-3">
      <p className="text-theme text-ui font-medium">
        Save your key before closing settings
      </p>
      <code
        id="agent-key"
        className="border-theme bg-theme min-w-0 rounded-lg border px-3 py-2 font-mono text-xs break-all select-all"
      >
        {visible ? issued.key : '••••••••••••••••'}
      </code>
      <div className="flex flex-wrap items-center gap-2">
        <PushButton
          variant="primary"
          onClick={() => void copyText(issued.key, 'Key copied')}
        >
          <CopyIcon className="size-3.5" />
          Copy key
        </PushButton>
        <PushButton
          aria-controls="agent-key"
          aria-expanded={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? 'Hide' : 'Show'}
        </PushButton>
      </div>
    </div>
  );
}

interface AgentSettingsProps {
  active: boolean;
}

export function AgentSettings({ active }: AgentSettingsProps) {
  const fetcher = useFetcher<AgentAccessData>();
  const [confirm, setConfirm] = useState<'issue' | 'revoke' | null>(null);
  const data = fetcher.data;
  const busy = fetcher.state !== 'idle';

  useEffect(() => {
    if (active && !data && !busy) void fetcher.load(path);
  }, [active, busy, data, fetcher]);

  const submit = (intent: 'issue' | 'revoke') => {
    setConfirm(null);
    void fetcher.submit({ intent }, { method: 'post', action: path });
  };

  return (
    <>
      <FormSection
        title="MCP server"
        description="Add this URL to your agent as a Streamable HTTP server. It can browse public rooms and queues without a key."
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <code className="text-theme min-w-0 font-mono text-xs break-all select-all">
            {endpoint}
          </code>
          <PushButton onClick={() => void copyText(endpoint, 'URL copied')}>
            <CopyIcon className="size-3.5" />
            Copy URL
          </PushButton>
        </div>
      </FormSection>

      <FormSection
        title="Agent key"
        description="Allow an agent to create rooms, add songs and control playback on your behalf."
      >
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3">
          {!data && (
            <span className="text-theme-muted text-ui" role="status">
              Checking access…
            </span>
          )}
          {data?.error && (
            <>
              <p className="text-error text-ui" role="alert">
                {data.error}
              </p>
              <PushButton
                disabled={busy}
                onClick={() => void fetcher.load(path)}
              >
                Check status
              </PushButton>
            </>
          )}
          {data?.status && !data.status.active && (
            <>
              <div role="status">
                <p className="text-theme text-ui font-medium">No active key</p>
                <p className="text-theme-muted text-caption">
                  Keys last 30 days.
                </p>
              </div>
              <PushButton
                variant="primary"
                disabled={busy}
                onClick={() => submit('issue')}
              >
                {busy ? 'Generating…' : 'Generate key'}
              </PushButton>
            </>
          )}
          {data?.status?.active && (
            <>
              <div role="status">
                <p className="text-theme text-ui flex items-center gap-1.5 font-medium">
                  <CheckCircleIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                  Key active
                </p>
                <p className="text-theme-muted text-caption">
                  {data.issued
                    ? `Expires ${new Date(data.issued.expiresAt).toLocaleDateString()}`
                    : 'Keys last 30 days.'}
                </p>
              </div>
              {!confirm && (
                <div className="flex flex-wrap gap-2">
                  <PushButton
                    disabled={busy}
                    onClick={() => setConfirm('issue')}
                  >
                    Replace key
                  </PushButton>
                  <PushButton
                    variant="destructive"
                    disabled={busy}
                    onClick={() => setConfirm('revoke')}
                  >
                    Revoke key
                  </PushButton>
                </div>
              )}
            </>
          )}
        </div>
        {confirm && (
          <div className="text-theme text-ui grid gap-3 px-4 py-3">
            <p>
              Every agent using the current key will lose access immediately.
            </p>
            {confirm === 'revoke' && (
              <p className="text-theme-muted text-caption">
                You may need to wait up to 24 hours to generate another key on
                this network.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <PushButton variant="destructive" onClick={() => submit(confirm)}>
                {confirm === 'issue' ? 'Replace now' : 'Revoke now'}
              </PushButton>
              <PushButton onClick={() => setConfirm(null)}>Cancel</PushButton>
            </div>
          </div>
        )}
        {data?.issued && !busy && !confirm && (
          <IssuedKey issued={data.issued} />
        )}
        <div className="text-theme-muted text-caption flex items-start gap-2.5 px-4 py-3 leading-relaxed">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          <p>
            Agents with a key share your votes and room permissions, including
            admin access. If an agent signs out of a room, you sign out too.
          </p>
        </div>
        {data?.status?.active && (
          <p className="text-theme-muted text-caption px-4 py-3 leading-relaxed">
            Store the key as a bearer token or <code>X-Zoff-Agent-Key</code>{' '}
            header in your client’s secret settings. Keep it out of chats and
            URLs.
          </p>
        )}
      </FormSection>

      <div className="px-1">
        <h4 className="text-theme text-ui font-semibold">Adding music</h4>
        <p className="text-theme-muted text-caption mt-1 leading-relaxed">
          Find a song or playlist on Zoff or elsewhere, then give your agent the
          link or ID. Zoff fills in the track details.
        </p>
      </div>
    </>
  );
}
