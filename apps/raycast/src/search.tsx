import { Action, ActionPanel, Icon, List } from '@raycast/api';
import type { DesktopLauncherItem, SourceType } from '@vibes/models';
import { useEffect, useRef, useState } from 'react';
import { request } from './launcher';
import { perform } from './perform';

const names = { youtube: 'YouTube', soundcloud: 'SoundCloud' };

interface Room {
  room: string;
  sources: SourceType[];
}

interface Results {
  room: string;
  items: DesktopLauncherItem[];
}

interface RefreshProps {
  refresh: () => void;
}

interface ResultActionsProps extends RefreshProps {
  item: DesktopLauncherItem;
  add: (id: string) => Promise<void>;
}

function Refresh({ refresh }: RefreshProps) {
  return (
    <Action
      title="Refresh Room"
      icon={Icon.ArrowClockwise}
      shortcut={{ modifiers: ['cmd'], key: 'r' }}
      onAction={refresh}
    />
  );
}

function ResultActions({ item, add, refresh }: ResultActionsProps) {
  return (
    <ActionPanel>
      <Action
        title="Add to Queue"
        icon={Icon.Plus}
        onAction={() => add(item.id)}
      />
      {item.url && (
        <Action.OpenInBrowser
          title={`Open on ${names[item.source]}`}
          url={item.url}
        />
      )}
      {item.url && (
        <Action.CopyToClipboard title="Copy Link" content={item.url} />
      )}
      <Refresh refresh={refresh} />
    </ActionPanel>
  );
}

export default function Search() {
  const [room, setRoom] = useState<Room | null>(null);
  const [source, setSource] = useState<SourceType | null>(null);
  const [text, setText] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState('');
  const adding = useRef(false);
  const query = text.trim();
  const provider = source ?? room?.sources[0];
  const refresh = () => {
    setRoom(null);
    setSource(null);
    setResults(null);
    setError('');
  };

  useEffect(() => {
    if (room || error) return;
    let active = true;
    void request(['status']).then((reply) => {
      if (!active) return;
      if ('sources' in reply) {
        setRoom(reply);
        if (!reply.sources.length)
          setError('This room has no enabled sources.');
      } else {
        setError(
          'error' in reply ? reply.error : 'Could not read the active room.',
        );
      }
    });
    return () => {
      active = false;
    };
  }, [room, error]);

  useEffect(() => {
    if (!provider) return;
    setResults(null);
    setError('');
    if (query.length < 3) return;
    let active = true;
    const timer = setTimeout(async () => {
      const reply = await request(['search', query, provider]);
      if (!active) return;
      if ('items' in reply) setResults(reply);
      else
        setError(
          'error' in reply ? reply.error : 'Could not search this room.',
        );
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, provider]);

  const add = async (id: string) => {
    if (adding.current) return;
    adding.current = true;
    await perform(['add', id]).finally(() => {
      adding.current = false;
    });
  };

  const loading = !error && (!room || (query.length >= 3 && !results));
  const title = results?.room ?? room?.room ?? 'Zoff';
  return (
    <List
      filtering={false}
      isLoading={loading}
      navigationTitle={`Add to ${title}`}
      onSearchTextChange={setText}
      searchBarPlaceholder={
        provider ? `Search ${names[provider]} or paste a link…` : 'Search Zoff…'
      }
      {...(room &&
        room.sources.length > 1 &&
        provider && {
          searchBarAccessory: (
            <List.Dropdown
              tooltip="Search Source"
              value={provider}
              onChange={(value) => {
                const selected = room.sources.find((item) => item === value);
                if (selected) setSource(selected);
              }}
            >
              {room.sources.map((item) => (
                <List.Dropdown.Item
                  key={item}
                  value={item}
                  title={names[item]}
                />
              ))}
            </List.Dropdown>
          ),
        })}
    >
      <List.EmptyView
        icon={error ? Icon.ExclamationMark : Icon.MagnifyingGlass}
        title={
          error ||
          (loading
            ? 'Checking Zoff…'
            : results
              ? 'No results'
              : `Search in ${title}`)
        }
        description={
          error
            ? 'Press ⌘R to refresh the active room.'
            : 'Type at least three characters or paste a track link.'
        }
        actions={
          <ActionPanel>
            <Refresh refresh={refresh} />
          </ActionPanel>
        }
      />
      {results?.items.map((item) => (
        <List.Item
          key={item.id}
          title={item.title}
          subtitle={item.publisher}
          icon={item.source === 'youtube' ? Icon.Video : Icon.Music}
          accessories={[
            ...(item.warning
              ? [{ icon: Icon.ExclamationMark, tooltip: item.warning }]
              : []),
            { text: item.duration },
            { tag: names[item.source] },
          ]}
          actions={<ResultActions item={item} add={add} refresh={refresh} />}
        />
      ))}
    </List>
  );
}
