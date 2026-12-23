import { displayNameMaxLength, type SessionProfile } from '@vibes/models';
import { useMutation, useRequest } from '@vibes/shared/use-request';
import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView } from 'react-native';
import {
  Button,
  Card,
  Copy,
  Field,
  Screen,
  SheetHeader,
} from '@/components/native';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import { useAppTheme } from '@/hooks/use-app-theme';
import { loadProfile } from '@/requests/load-profile';
import { updateProfile } from '@/requests/update-profile';

interface ProfileSettingsSheetProps {
  initialProfile: SessionProfile | null;
  onClose: () => void;
  onSaved: (profile: SessionProfile) => void;
  visible: boolean;
}

export function ProfileSettingsSheet({
  initialProfile,
  onClose,
  onSaved,
  visible,
}: ProfileSettingsSheetProps) {
  const theme = useAppTheme();
  const [, profileFetcherLoad] = useRequest(loadProfile);
  const [, profileFetcherSubmit] = useMutation(updateProfile);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const wasVisible = useRef(false);

  useEffect(() => {
    const opened = visible && !wasVisible.current;
    wasVisible.current = visible;

    if (!opened) return;

    if (initialProfile) {
      setName(initialProfile.name);
      setError('');

      return;
    }

    const loadProfile = async () => {
      setLoading(true);
      setError('');
      const result = await profileFetcherLoad();
      setLoading(false);

      if (!result.data) {
        setError(result.error || 'Could not load your name.');

        return;
      }

      setName(result.data.name);
    };
    void loadProfile();
  }, [initialProfile, profileFetcherLoad, visible]);

  const save = async () => {
    if (loading) return;
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Enter a name.');

      return;
    }

    setLoading(true);
    setError('');
    const result = await profileFetcherSubmit({ name: trimmedName });
    setLoading(false);

    if (!result.data) {
      setError(result.error || 'Could not save your name.');

      return;
    }

    setName(result.data.name);
    onSaved(result.data);
    onClose();
  };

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
            title="Profile"
            closeLabel="Close profile settings"
            onClose={onClose}
          />
          <ScrollView
            automaticallyAdjustKeyboardInsets
            contentContainerClassName="px-5 pb-10"
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          >
            <Card>
              <Copy>
                Your display name appears beside items you add and follows this
                device across every room. It does not need to be unique.
              </Copy>
              <Field
                accessibilityLabel="Display name"
                returnKeyType="done"
                autoCapitalize="words"
                editable={!loading}
                maxLength={displayNameMaxLength}
                onChangeText={setName}
                onSubmitEditing={() => void save()}
                placeholder={
                  loading && !name ? 'Loading your profile…' : 'Display name'
                }
                value={name}
              />
              {Boolean(error) && <Copy muted>{error}</Copy>}
              {Boolean(name) && (
                <Copy muted>New items will show “Added by {name}”.</Copy>
              )}
              <Button
                disabled={loading || !name.trim()}
                label={loading ? 'Saving…' : 'Save profile'}
                onPress={() => void save()}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Screen>
    </Modal>
  );
}

const safeAreaStyle = { flex: 1 };
