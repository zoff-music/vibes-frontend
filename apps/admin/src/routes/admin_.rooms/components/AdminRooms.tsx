import { Button } from '@vibes/ui/web';
import { AdminRoomCard } from '../components/AdminRoomCard';
import { useAdminRooms } from '../hooks/useAdminRooms';
import { AdminRoomFilters } from './AdminRoomFilters';

export function AdminRooms() {
  const {
    roomSearch,
    fetcher,
    liveRoomResult,
    editingRoomId,
    editingName,
    isLoading,
    rooms,
    hasRooms,
    totalViewers,
    refreshRooms,
    handleStartRename,
    cancelRename,
    handleEditingNameChange,
    saveRename,
    handleEditingNameKeyDown,
    handleClearPassword,
    handleDeleteRoom,
    handleFlagRoom,
    filterFlaggedRooms,
    searchRooms,
    sortRooms,
    loadPreviousRooms,
    loadNextRooms,
  } = useAdminRooms();

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-pixel text-3xl tracking-tight normal-case">
            Rooms
          </h1>
          <p className="text-theme-muted mt-1 text-sm">
            {hasRooms
              ? `${liveRoomResult.total} rooms, ${totalViewers} participants on this page`
              : roomSearch.q
                ? 'No rooms match this search'
                : 'No active rooms yet'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            aria-pressed={roomSearch.flagged}
            disabled={isLoading}
            onClick={filterFlaggedRooms}
            size="small"
            variant={roomSearch.flagged ? 'tertiary-active' : 'tertiary'}
          >
            Flagged rooms
          </Button>
          <Button onClick={refreshRooms} size="small" variant="tertiary">
            Refresh
          </Button>
        </div>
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

      <AdminRoomFilters
        disabled={isLoading}
        onSearch={searchRooms}
        onSort={sortRooms}
        search={roomSearch}
      />

      <div className="grid gap-2.5">
        {rooms.map((room) => (
          <AdminRoomCard
            editingName={editingName}
            editingRoomId={editingRoomId}
            isLoading={isLoading}
            key={room.id}
            onCancelRename={cancelRename}
            onClearPassword={handleClearPassword}
            onDelete={handleDeleteRoom}
            onFlag={handleFlagRoom}
            onEditingNameChange={handleEditingNameChange}
            onEditingNameKeyDown={handleEditingNameKeyDown}
            onSaveRename={saveRename}
            onStartRename={handleStartRename}
            room={room}
          />
        ))}
      </div>

      <nav
        aria-label="Room pagination"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-theme-muted text-sm">
          {liveRoomResult.total === 0
            ? 'No rooms'
            : `${liveRoomResult.from + 1}–${liveRoomResult.to + 1} of ${liveRoomResult.total}`}
        </p>
        <div className="flex gap-2">
          <Button
            disabled={roomSearch.from === 0 || isLoading}
            onClick={loadPreviousRooms}
            size="small"
            variant="tertiary"
          >
            Previous
          </Button>
          <Button
            disabled={
              liveRoomResult.to + 1 >= liveRoomResult.total || isLoading
            }
            onClick={loadNextRooms}
            size="small"
            variant="tertiary"
          >
            Next
          </Button>
        </div>
      </nav>
    </main>
  );
}
