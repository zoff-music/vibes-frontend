import type { Providers, RoomSettingsV2, RoomV2 } from '@vibes/models';
import { useMutation } from '@vibes/shared/use-request';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Text, View } from 'react-native';
import {
  Button,
  Card,
  Copy,
  Field,
  Screen,
  SheetHeader,
} from '@/components/native';
import { RoomConfiguration } from '@/components/room-configuration';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import { Toast, ToastViewport } from '@/components/toast';
import { useAppTheme } from '@/hooks/use-app-theme';
import { updateControllerRoom } from '@/requests/update-controller-room';
import { updateRoomSession } from '@/requests/update-room-session';
import { updateRoomSettings } from '@/requests/update-room-settings';

interface RoomSettingsSheetProps {
  controllerToken?: string;
  onAuthenticated?: (roomId: string, password: string) => Promise<void>;
  onClose: () => void;
  onLoggedOut?: (roomId: string) => Promise<void>;
  onUpdated: () => Promise<void>;
  providers: Providers;
  remoteId?: string;
  room: RoomV2;
  visible: boolean;
}

export function RoomSettingsSheet({
  controllerToken,
  onAuthenticated,
  onClose,
  onLoggedOut,
  onUpdated,
  providers,
  remoteId,
  room,
  visible,
}: RoomSettingsSheetProps) {
  const theme = useAppTheme();
  const [, submitRoomSession] = useMutation(updateRoomSession, {
    id: room.id,
  });
  const [, submitRoomSettings] = useMutation(updateRoomSettings, {
    id: room.id,
  });
  const [, submitRemote] = useMutation(updateControllerRoom, {
    controllerToken: controllerToken ?? '',
    id: remoteId ?? '',
  });
  const [activeRoom, setActiveRoom] = useState(room);
  const [settings, setSettings] = useState(room.settings);
  const [mode, setMode] = useState(room.mode);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const wasVisible = useRef(false);

  useEffect(() => {
    const opened = visible && !wasVisible.current;
    wasVisible.current = visible;

    if (!opened) return;

    setActiveRoom(room);
    setSettings(room.settings);
    setMode(room.mode);
    setPassword('');
    setError('');
  }, [room, visible]);

  const authenticate = async () => {
    if (loading) return;
    const submittedPassword = password.trim();

    if (!submittedPassword) {
      setError(
        activeRoom.hasPassword
          ? 'Enter the room admin password.'
          : 'Enter a new admin password.',
      );

      return;
    }

    setLoading(true);
    const result = controllerToken
      ? await submitRemote({
          intent: 'authenticate',
          password: submittedPassword,
          roomId: activeRoom.id,
        })
      : await submitRoomSession({
          intent: 'authenticate',
          password: submittedPassword,
        });

    if (result.data?.intent !== 'roomUpdated') {
      setLoading(false);
      setError(result.error || 'The admin password was not accepted.');

      return;
    }

    setLoading(false);
    setActiveRoom(result.data.room);
    setSettings(result.data.room.settings);
    setMode(result.data.room.mode);
    setPassword('');
    setError('warning' in result.data ? result.data.warning : '');
    await onUpdated();

    if (onAuthenticated) {
      await onAuthenticated(activeRoom.id, submittedPassword);
    }
  };

  const save = async (
    nextMode: RoomV2['mode'],
    nextSettings: RoomSettingsV2,
  ) => {
    setLoading(true);
    setError('');
    const result = controllerToken
      ? await submitRemote({
          intent: 'settings',
          roomId: activeRoom.id,
          update: { mode: nextMode, settings: nextSettings },
        })
      : await submitRoomSettings({
          update: { mode: nextMode, settings: nextSettings },
        });
    setLoading(false);
    const updatedRoom =
      result.data && 'room' in result.data ? result.data.room : null;

    if (!updatedRoom) {
      setMode(activeRoom.mode);
      setSettings(activeRoom.settings);
      setError(result.error || 'Could not update room settings.');

      return;
    }

    setActiveRoom(updatedRoom);
    setMode(updatedRoom.mode);
    setSettings(updatedRoom.settings);
    setError(
      result.data &&
        'warning' in result.data &&
        typeof result.data.warning === 'string'
        ? result.data.warning
        : '',
    );
    await onUpdated();
  };

  const logOut = async () => {
    setLoading(true);
    setError('');
    const result = controllerToken
      ? await submitRemote({
          intent: 'logout',
          roomId: activeRoom.id,
        })
      : await submitRoomSession({ intent: 'logoutAdmin' });

    if (result.error || result.data?.intent !== 'success') {
      setLoading(false);
      setError(result.error || 'Could not sign out as room admin.');

      return;
    }

    if (onLoggedOut) {
      await onLoggedOut(activeRoom.id);
    }

    const guestRoom = {
      ...activeRoom,
      isAdmin: false,
    };
    setActiveRoom(guestRoom);
    setSettings(guestRoom.settings);
    setMode(guestRoom.mode);
    setError('warning' in result.data ? result.data.warning : '');
    setLoading(false);
    await onUpdated();
  };

  const changeMode = (nextMode: RoomV2['mode']) => {
    setMode(nextMode);
    void save(nextMode, settings);
  };

  const changeSettings = (nextSettings: RoomSettingsV2) => {
    setSettings(nextSettings);
    void save(mode, nextSettings);
  };

  const canEdit = Boolean(activeRoom.isAdmin) || !activeRoom.hasPassword;
  const needsAdminAccess = !activeRoom.isAdmin;

  const renderSettings = () => (
    <View className="gap-5">
      {needsAdminAccess && (
        <Card>
          <Copy muted>ADMIN ACCESS</Copy>
          <Copy muted>
            {activeRoom.hasPassword
              ? 'Enter the room password to unlock changes. You can still review every setting below before authenticating.'
              : 'Add an admin password to protect room controls and unlock public-room visibility.'}
          </Copy>
          <Field
            autoCapitalize="none"
            autoComplete={
              activeRoom.hasPassword ? 'current-password' : 'new-password'
            }
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void authenticate()}
            placeholder={
              activeRoom.hasPassword ? 'Admin password' : 'New admin password'
            }
          />
          <Button
            disabled={loading || !password.trim()}
            label={
              loading
                ? 'Saving password…'
                : activeRoom.hasPassword
                  ? 'Authenticate'
                  : 'Add password'
            }
            onPress={() => void authenticate()}
          />
          {error && (
            <Text
              accessibilityLiveRegion="assertive"
              accessibilityRole="alert"
              className="font-heading text-error text-sm"
            >
              {error}
            </Text>
          )}
        </Card>
      )}
      {activeRoom.isAdmin && (
        <Card>
          <Copy muted>ADMIN ACCESS</Copy>
          <Copy muted>
            You are authenticated as this room&apos;s admin. Logging out removes
            the saved password from this device.
          </Copy>
          <Button
            disabled={loading}
            label={loading ? 'Logging out…' : 'Log out'}
            tone="danger"
            onPress={() => void logOut()}
          />
        </Card>
      )}
      <RoomConfiguration
        roomType={activeRoom.roomType}
        disabled={!canEdit || loading}
        flagged={activeRoom.flagged}
        hasPassword={activeRoom.hasPassword}
        mode={mode}
        providers={providers}
        settings={settings}
        onModeChange={changeMode}
        onSettingsChange={changeSettings}
      />
      {loading && <Copy muted>Saving change…</Copy>}
      {!needsAdminAccess && <Toast message={error} />}
    </View>
  );

  return (
    <Modal
      animationType="slide"
      backdropColor={theme.background}
      presentationStyle="pageSheet"
      visible={visible}
      onRequestClose={onClose}
    >
      <Screen>
        <SafeAreaView pageSheet edges={['top', 'bottom']} style={safeAreaStyle}>
          <SheetHeader
            title="Room settings"
            closeLabel="Close room settings"
            onClose={onClose}
          />
          <FlatList
            contentContainerClassName="px-5 pb-10"
            data={sheetItems}
            keyExtractor={(item) => item}
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            renderItem={renderSettings}
          />
        </SafeAreaView>
        <ToastViewport />
      </Screen>
    </Modal>
  );
}

const safeAreaStyle = { flex: 1 };

const sheetItems = ['room-settings'];
