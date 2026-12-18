import type { RoomType } from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  FormRow,
  FormSection,
  PushButton,
  Segmented,
  Switch,
  textField,
} from '@vibes/ui/web';
import { useMemo, useState } from 'preact/compat';
import { QRCodeSVG } from 'qrcode.react';
import { PageHeader } from '../../../components/desktop/PageHeader';
import { copyText, openShareMenu } from '../../../utils/desktopBridge';

interface DesktopSharePageProps {
  roomId: string;
  roomName: string;
  roomType: RoomType;
  url: string;
  embedBasePath: string;
  onOpenPartyScreen: () => void;
  onClose: () => void;
}

type EmbedTheme = 'auto' | 'light' | 'dark';

/** Share as a page: link, QR code, embed code and party mode in one place. */
export function DesktopSharePage({
  roomId,
  roomName,
  roomType,
  url,
  embedBasePath,
  onOpenPartyScreen,
  onClose,
}: DesktopSharePageProps) {
  const [player, setPlayer] = useState(true);
  const [autoplay, setAutoplay] = useState(false);
  const [playlist, setPlaylist] = useState(true);
  const [skip, setSkip] = useState(true);
  const [vote, setVote] = useState(true);
  const [theme, setTheme] = useState<EmbedTheme>('auto');

  const embedCode = useMemo(() => {
    const [, embedUrl] = safeWrap(
      () => new URL(`${embedBasePath}/${encodeURIComponent(roomId)}`, url),
    );
    if (!embedUrl) return '';
    embedUrl.searchParams.set('player', String(player));
    embedUrl.searchParams.set('autoplay', String(player && autoplay));
    embedUrl.searchParams.set('playlist', String(playlist));
    embedUrl.searchParams.set('skip', String(skip));
    embedUrl.searchParams.set('vote', String(vote));
    embedUrl.searchParams.set('theme', theme);
    const loading = player && autoplay ? 'eager' : 'lazy';
    return `<iframe src="${embedUrl.toString()}" title="Zoff room ${roomId}" width="100%" height="480" loading="${loading}" frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }, [
    autoplay,
    embedBasePath,
    player,
    playlist,
    roomId,
    skip,
    theme,
    url,
    vote,
  ]);

  const roomLink = useMemo(() => {
    const [, parsed] = safeWrap(() => new URL(url));
    return parsed ? `${parsed.origin}${parsed.pathname}` : url;
  }, [url]);

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        className="mx-auto max-w-2xl"
        title={`Share ${roomName}`}
        subtitle="Anyone with the link can join in a browser or the Zoff apps."
        onClose={onClose}
        closeLabel="Close Share"
      />

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 pb-6">
        <FormSection title="Link">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <input
              readOnly
              aria-label="Room link"
              value={roomLink}
              onFocus={(event) => event.currentTarget.select()}
              className={textField}
            />
            <PushButton onClick={() => void copyText(url, 'Link copied')}>
              Copy
            </PushButton>
            <PushButton
              variant="primary"
              onClick={(event: MouseEvent) =>
                void openShareMenu(url, event.currentTarget as Element)
              }
            >
              Share…
            </PushButton>
          </div>
          <div className="flex items-center gap-4 px-3 py-3">
            <div className="shrink-0 rounded-lg bg-white p-1.5">
              <QRCodeSVG
                value={url}
                size={112}
                bgColor="#ffffff"
                fgColor="#2a1840"
                level="M"
                marginSize={1}
                title={`Join ${roomName}`}
              />
            </div>
            <div className="min-w-0">
              <p className="text-theme text-ui">Scan to join on a phone</p>
              <p className="text-theme-muted text-caption mt-0.5 leading-snug">
                Point a camera at the code. It opens {roomName} right where you
                are.
              </p>
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Present"
          footer={`Shows the ${roomType === 'WATCH' ? 'video' : 'player'} full screen with a QR code, for TVs and projectors.`}
        >
          <FormRow label={getRoomLabels(roomType).presentation}>
            <PushButton onClick={onOpenPartyScreen}>Start</PushButton>
          </FormRow>
        </FormSection>

        <FormSection
          title="Embed"
          footer="Paste the code into any page to show this room there."
        >
          <FormRow label="Show player">
            <Switch label="Show player" checked={player} onChange={setPlayer} />
          </FormRow>
          <FormRow label="Autoplay" description="Browsers may start it muted.">
            <Switch
              label="Autoplay"
              disabled={!player}
              checked={player && autoplay}
              onChange={setAutoplay}
            />
          </FormRow>
          <FormRow label="Show queue">
            <Switch
              label="Show queue"
              checked={playlist}
              onChange={setPlaylist}
            />
          </FormRow>
          <FormRow label="Allow skipping">
            <Switch label="Allow skipping" checked={skip} onChange={setSkip} />
          </FormRow>
          <FormRow label="Allow voting">
            <Switch label="Allow voting" checked={vote} onChange={setVote} />
          </FormRow>
          <FormRow label="Appearance">
            <Segmented
              label="Embed appearance"
              value={theme}
              options={[
                ['auto', 'Auto'],
                ['light', 'Light'],
                ['dark', 'Dark'],
              ]}
              onChange={setTheme}
            />
          </FormRow>
          <div className="flex flex-col gap-2 px-3 py-3">
            <code className="border-theme bg-theme text-theme-muted text-caption block max-h-24 overflow-y-auto rounded-md border p-2 font-mono leading-relaxed break-all select-all">
              {embedCode}
            </code>
            <div className="flex justify-end">
              <PushButton
                onClick={() => void copyText(embedCode, 'Embed code copied')}
              >
                Copy Code
              </PushButton>
            </div>
          </div>
        </FormSection>
      </div>
    </div>
  );
}
