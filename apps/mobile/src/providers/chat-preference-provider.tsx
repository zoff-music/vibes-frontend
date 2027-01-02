import {
  createContext,
  type PropsWithChildren,
  useContext,
  useMemo,
} from 'react';
import { useStoredPreference } from '@/hooks/use-stored-preference';
import { chatPreferenceStorageKey } from '@/lib/storage-keys';
import { useStartupPreferences } from '@/providers/startup-preferences';

interface ChatPreference {
  enabled: boolean;
  warning: string;
  setEnabled: (enabled: boolean) => Promise<void>;
}
const Context = createContext<ChatPreference | null>(null);

export function ChatPreferenceProvider({ children }: PropsWithChildren) {
  const { chat } = useStartupPreferences();
  const [{ value: enabled, warning }, setEnabled] = useStoredPreference(
    chatPreferenceStorageKey,
    chat,
    'Chat preference changed for this session, but could not be saved.',
  );
  const value = useMemo(
    () => ({ enabled, warning, setEnabled }),
    [enabled, warning, setEnabled],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useChatPreference() {
  const context = useContext(Context);

  if (!context) throw new Error('ChatPreferenceProvider is required');

  return context;
}
