import { QRCodeSVG } from 'qrcode.react';
import { CloseIcon } from '../icons';
import { Button } from './Button';

interface PartyScreenJoinCardProps {
  onExit: () => void;
  roomName: string;
  roomType: RoomType;
  url: string;
  /** Desktop: a column card under Up Next, sized for the inspector. */
  stacked?: boolean;
}

export function PartyScreenJoinCard({
  onExit,
  roomName,
  roomType,
  url,
  stacked = false,
}: PartyScreenJoinCardProps) {
  const labels = getRoomLabels(roomType);

  if (stacked) {
    return (
      <div className="border-theme bg-theme-elevated m-4 mt-3 flex shrink-0 flex-col items-center rounded-2xl border p-4 text-center shadow-sm">
        <div className="inline-flex rounded-xl bg-white p-2">
          <QRCodeSVG
            className="size-40"
            value={url}
            size={160}
            bgColor="#ffffff"
            fgColor="#000000"
            level="H"
            marginSize={2}
            title={`Join ${roomName}`}
            imageSettings={{
              src: platformLogoUrl,
              height: 28,
              width: 28,
              excavate: true,
            }}
          />
        </div>
        <p className="text-theme-muted mt-3 text-xs font-semibold tracking-wide uppercase">
          Scan to join
        </p>
        <p className="font-display text-theme mt-1 w-full truncate text-lg">
          {roomName}
        </p>
        <p className="text-theme-subtle mt-0.5 text-xs">
          Add {labels.items} and vote from your phone
        </p>
        <Button
          className="mt-3 w-full gap-2 whitespace-nowrap"
          onClick={onExit}
          title={`Exit ${labels.presentation} (Esc)`}
          variant="tertiary"
        >
          <CloseIcon className="size-4" />
          Exit {labels.presentation}
          <span className="text-theme-subtle text-2xs">Esc</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="panel-strong border-primary/30 mt-5 flex shrink-0 items-center gap-5 rounded-3xl border p-4">
      <div className="inline-flex shrink-0 rounded-2xl bg-white p-2">
        <QRCodeSVG
          className="h-36 w-36 xl:h-44 xl:w-44"
          value={url}
          size={176}
          bgColor="#ffffff"
          fgColor="#000000"
          level="H"
          marginSize={4}
          title={`Join ${roomName}`}
          imageSettings={{
            src: platformLogoUrl,
            height: 30,
            width: 30,
            excavate: true,
          }}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-pixel text-2xs text-secondary tracking-label">
          Scan to join
        </p>
        <p className="font-display text-theme mt-3 truncate text-xl">
          {roomName}
        </p>
        <p className="text-theme-subtle mt-2 text-xs">
          Add {labels.items} and vote from your phone
        </p>
        <Button className="mt-4 gap-2" onClick={onExit} variant="tertiary">
          <CloseIcon className="h-4 w-4" />
          Exit {labels.presentation}
        </Button>
      </div>
    </div>
  );
}

const platformLogoUrl = `${import.meta.env.BASE_URL}logo.png`;

import type { RoomType } from '@vibes/models';
import { getRoomLabels } from '../../shared';
