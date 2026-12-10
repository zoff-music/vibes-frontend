import type { AdminRoomSummaryV2 } from '@vibes/models';
import { getProviderDisplayName, getRoomLabels } from '@vibes/ui/shared';
import { Button, ExplicitBadge, Input, LinkButton } from '@vibes/ui/web';
import type { ChangeEvent, KeyboardEvent, MouseEvent } from 'preact/compat';

interface AdminRoomCardProps {
  editingName: string;
  editingRoomId: string | null;
  isLoading: boolean;
  onCancelRename: () => void;
  onClearPassword: (event: MouseEvent<HTMLButtonElement>) => void;
  onDelete: (event: MouseEvent<HTMLButtonElement>) => void;
  onFlag: (event: MouseEvent<HTMLButtonElement>) => void;
  onEditingNameChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onEditingNameKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onSaveRename: () => void;
  onStartRename: (event: MouseEvent<HTMLButtonElement>) => void;
  room: AdminRoomSummaryV2;
}

export function AdminRoomCard({
  editingName,
  editingRoomId,
  isLoading,
  onCancelRename,
  onClearPassword,
  onDelete,
  onFlag,
  onEditingNameChange,
  onEditingNameKeyDown,
  onSaveRename,
  onStartRename,
  room,
}: AdminRoomCardProps) {
  const isEditing = editingRoomId === room.id;
  const labels = getRoomLabels(room.roomType);

  return (
    <article className="border-theme bg-theme-surface min-w-0 rounded-2xl border px-4 py-3.5 shadow-xs">
      <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-theme font-sans text-sm font-semibold tracking-normal break-words normal-case">
              {room.name}
            </h2>
            {room.flagged && <ExplicitBadge />}
            <span className="text-theme-muted text-xs">
              {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
            </span>
            {room.activeSources.map((source) => (
              <span
                key={source}
                className="border-theme text-theme-muted rounded-full border px-2 py-0.5 text-xs"
              >
                {getProviderDisplayName(source)}
              </span>
            ))}
          </div>
          <div className="text-theme-muted flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <span>{room.isPublic ? 'Public' : 'Private'}</span>
            <span>
              {room.userCount}{' '}
              {room.userCount === 1 ? labels.participant : labels.participants}
            </span>
            <span>
              {room.playlistItemCount}{' '}
              {room.playlistItemCount === 1 ? labels.item : labels.items}
            </span>
            <span>
              {room.hasAdminPassword ? 'Password set' : 'No password'}
            </span>
            <span>{room.checkedAt ? 'Checked' : 'Not checked'}</span>
            {room.flaggedAt && (
              <time dateTime={room.flaggedAt}>
                Flagged {room.flaggedAt.slice(0, 16).replace('T', ' ')} UTC
              </time>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1">
          <LinkButton
            reloadDocument
            size="small"
            to={`/${encodeURIComponent(room.id)}`}
            variant="ghost"
          >
            Open
          </LinkButton>
          <Button
            disabled={isLoading || isEditing}
            onClick={onStartRename}
            size="small"
            value={room.id}
            variant="ghost"
          >
            Rename
          </Button>
          <Button
            disabled={!room.hasAdminPassword || isLoading}
            onClick={onClearPassword}
            size="small"
            value={room.id}
            variant="ghost"
          >
            Clear password
          </Button>
          <Button
            disabled={isLoading}
            onClick={onFlag}
            size="small"
            value={room.id}
            variant={room.flagged ? 'tertiary-active' : 'tertiary'}
          >
            {room.flagged ? 'Unflag' : 'Flag'}
          </Button>
          <Button
            disabled={isLoading}
            onClick={onDelete}
            size="small"
            value={room.id}
            variant="destructive"
          >
            Delete
          </Button>
        </div>
      </div>
      {isEditing && (
        <div className="border-theme mt-3 flex min-w-0 flex-wrap items-center gap-2 border-t pt-3">
          <Input
            aria-label="Room name"
            containerClassName="min-w-0 sm:flex-1"
            disabled={isLoading}
            onChange={onEditingNameChange}
            onKeyDown={onEditingNameKeyDown}
            type="text"
            value={editingName}
          />
          <Button
            disabled={!editingName.trim() || isLoading}
            onClick={onSaveRename}
            size="field"
            variant="tertiary"
          >
            Save
          </Button>
          <Button
            disabled={isLoading}
            onClick={onCancelRename}
            size="field"
            variant="ghost"
          >
            Cancel
          </Button>
        </div>
      )}
    </article>
  );
}
