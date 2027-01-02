import type { ApiClient } from '@vibes/api';
import type { Providers, RoomSettingsV2, RoomV2 } from '@vibes/models';
import { useRequest } from '@vibes/shared/use-request';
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
import {
  authenticateRoomAdmin,
  logOutRoomAdmin,
  updateRoomSettings,
} from '@/requests/room-settings';

interface RoomSettingsSheetProps {
  controller?: ApiClient;
  onAdminChange?: (roomId: string, isAdmin: boolean) => void;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  providers: Providers;
  room: RoomV2;
  visible: boolean;
}

export function RoomSettingsSheet({
  controller,
  onAdminChange,
  onClose,
  onUpdated,
  providers,
  room,
  visible,
}: RoomSettingsSheetProps) {
  const theme = useAppTheme();
  const target = { id: room.id, controller };
  const owner = visible ? (controller ?? room.id) : undefined;
  const [, signIn] = useRequest(authenticateRoomAdmin, owner);
  const [, signOut] = useRequest(logOutRoomAdmin, owner);
  const [, submitRoomSettings] = useRequest(updateRoomSettings, owner);
  const [activeRoom, setActiveRoom] = useState(room);
  const [settings, setSettings] = useState(room.settings);
  const [mode, setMode] = useState(room.mode);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const editing = useRef<string | null>(null);
  useEffect(() => {
    if (!visible) {
      editing.current = null;
      return;
    }
    if (editing.current === room.id) return;
    editing.current = room.id;
    setLoading(false);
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
    const result = await signIn(target, submittedPassword);
    if (!result) return;

    if (!result.data) {
      setLoading(false);
      setError(result.error || 'The admin password was not accepted.');

      return;
    }

    setLoading(false);
    setActiveRoom(result.data.room);
    setSettings(result.data.room.settings);
    setMode(result.data.room.mode);
    setPassword('');
    setError(result.data.warning);
    onAdminChange?.(room.id, true);
    await onUpdated();
  };

  const save = async (
    nextMode: RoomV2['mode'],
    nextSettings: RoomSettingsV2,
  ) => {
    setLoading(true);
    setError('');
    const result = await submitRoomSettings(target, {
      mode: nextMode,
      settings: nextSettings,
    });
    if (!result) return;
    setLoading(false);
    const updatedRoom = result.data;

    if (!updatedRoom) {
      setMode(activeRoom.mode);
      setSettings(activeRoom.settings);
      setError(result.error || 'Could not update room settings.');

      return;
    }

    setActiveRoom(updatedRoom);
    setMode(updatedRoom.mode);
    setSettings(updatedRoom.settings);
    await onUpdated();
  };

  const logOut = async () => {
    setLoading(true);
    setError('');
    const result = await signOut(target);
    if (!result) return;

    if (!result.data) {
      setLoading(false);
      setError(result.error || 'Could not sign out as room admin.');

      return;
    }

    onAdminChange?.(room.id, false);

    const guestRoom = {
      ...activeRoom,
      isAdmin: false,
    };
    setActiveRoom(guestRoom);
    setSettings(guestRoom.settings);
    setMode(guestRoom.mode);
    setError(result.data.warning);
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
        <SafeAreaView pageSheet edges={['top', 'bottom']} className="flex-1">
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

const sheetItems = ['room-settings'];
