import {
  type Providers,
  type RoomNameReservation,
  type RoomSettingsV2,
  type RoomType,
  roomNameMaxLength,
} from '@vibes/models';
import { DEFAULT_ROOM_SETTINGS } from '@vibes/shared';
import { useMutation } from '@vibes/shared/use-request';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, type TextInput, View } from 'react-native';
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
import { updateRoomCreation } from '@/requests/update-room-creation';

interface CreateRoomSheetProps {
  initialName: string;
  onClose: () => void;
  onCreated: (roomId: string, password: string) => Promise<boolean>;
  providers: Providers;
  visible: boolean;
  roomType?: RoomType;
}

export function CreateRoomSheet({
  initialName,
  onClose,
  onCreated,
  providers,
  visible,
  roomType = 'MUSIC',
}: CreateRoomSheetProps) {
  const theme = useAppTheme();
  const [, submit] = useMutation(updateRoomCreation);
  const [name, setName] = useState(initialName);
  const passwordField = useRef<TextInput>(null);
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'host' | 'server'>('server');
  const [settings, setSettings] = useState<RoomSettingsV2>({
    ...DEFAULT_ROOM_SETTINGS,
    enabledSources: providers,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reservation, setReservation] = useState<RoomNameReservation | null>(
    null,
  );

  useEffect(() => {
    if (!visible) return;

    setName(initialName);
    setPassword('');
    setMode('server');
    setSettings({
      ...DEFAULT_ROOM_SETTINGS,
      enabledSources: providers,
    });
    setError('');
    setReservation(null);

    if (initialName.trim()) return;

    const generateName = async () => {
      const result = await submit({ intent: 'reserve' });

      if (result.data?.intent !== 'reserved') {
        setError(result.error || 'Could not generate a room name.');

        return;
      }

      setName(result.data.reservation.name);
      setReservation(result.data.reservation);
    };
    void generateName();
  }, [initialName, providers, submit, visible]);

  const generateName = async () => {
    const result = await submit({ intent: 'reserve' });

    if (result.data?.intent !== 'reserved') {
      setError(result.error || 'Could not generate a room name.');

      return;
    }

    setName(result.data.reservation.name);
    setReservation(result.data.reservation);
    setError('');
  };

  const createRoom = async () => {
    const displayName = name.trim();

    if (!displayName) {
      setError('Room name is required.');

      return;
    }

    if (settings.public && !password) {
      setError('Add an admin password before making this room public.');

      return;
    }

    if (providers.length === 0) {
      setError('Providers are still loading. Try again in a moment.');

      return;
    }

    if (settings.enabledSources.length === 0) {
      setError('Enable at least one provider.');

      return;
    }

    setLoading(true);
    let roomReservation = reservation;

    if (!roomReservation || roomReservation.name !== displayName) {
      const result = await submit({
        intent: 'reserve',
        name: displayName,
      });

      if (result.data?.intent !== 'reserved') {
        setLoading(false);
        setError(result.error || 'Could not reserve this room name.');

        return;
      }

      roomReservation = result.data.reservation;
    }

    if (!roomReservation) {
      setLoading(false);
      setError('Could not reserve this room name.');

      return;
    }

    const result = await submit({
      intent: 'create',
      request: {
        name: displayName,
        mode,
        roomType,
        reservationToken: roomReservation.token,
        settings,
        ...(password ? { password } : {}),
      },
    });
    setLoading(false);

    if (result.data?.intent !== 'created') {
      setError(result.error || 'Could not create this room.');

      return;
    }

    const joined = await onCreated(result.data.roomId, password);

    if (joined) onClose();
  };

  const renderSettings = () => (
    <View className="gap-5">
      <Card>
        <Copy muted>ROOM DETAILS</Copy>
        <Field
          autoCapitalize="none"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setReservation(null);
          }}
          placeholder="Room name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordField.current?.focus()}
          maxLength={roomNameMaxLength}
        />
        <Button
          icon="reset"
          label="Generate another name"
          tone="secondary"
          onPress={() => void generateName()}
        />
        <Field
          autoCapitalize="none"
          ref={passwordField}
          autoComplete="new-password"
          secureTextEntry
          value={password}
          onChangeText={(value) => {
            setPassword(value);

            if (!value) {
              setSettings((current) => ({
                ...current,
                public: false,
              }));
            }
          }}
          placeholder="Admin password (optional)"
        />
        <Copy muted>
          The admin password protects room controls and can also be added later
          from room settings.
        </Copy>
      </Card>
      <RoomConfiguration
        roomType={roomType}
        hasPassword={Boolean(password)}
        mode={mode}
        providers={providers}
        settings={settings}
        onModeChange={setMode}
        onSettingsChange={setSettings}
      />
      <Toast message={error} />
      <Button
        disabled={
          loading ||
          !name.trim() ||
          providers.length === 0 ||
          settings.enabledSources.length === 0
        }
        label={loading ? 'Creating…' : 'Create room'}
        onPress={() => void createRoom()}
      />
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
            title={
              roomType === 'WATCH'
                ? 'Create a Watch room'
                : 'Create a Music room'
            }
            closeLabel="Close create room"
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

const sheetItems = ['create-room'];
