import { Scripts } from '@kasperrt/smolter/preact/document';
import entryFallback from './entry-fallback.js?raw';

interface ClientScriptsProps {
  nonce?: string;
}

export function ClientScripts({ nonce }: ClientScriptsProps) {
  return (
    <>
      <Scripts {...(nonce && { nonce })} />
      {/* Keep the recovery guard immediately after Smolter's server-only module. */}
      {import.meta.env.SSR &&
        import.meta.env.BASE_URL.startsWith('https://') && (
          <script
            {...(nonce && { nonce })}
            dangerouslySetInnerHTML={{ __html: entryFallback }}
          />
        )}
    </>
  );
}
