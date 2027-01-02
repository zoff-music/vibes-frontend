import { displayNameMaxLength, type SessionProfile } from '@vibes/models';
import { useRequestSignal } from '@vibes/shared/use-request';
import { useEffect, useState } from 'react';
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
import { updateProfile } from '@/requests/profile';

interface ProfileSettingsSheetProps {
  profile: SessionProfile | null;
  readError: string;
  onClose: () => void;
  onSaved: (profile: SessionProfile) => void;
  visible: boolean;
}

export function ProfileSettingsSheet({
  profile,
  readError,
  onClose,
  onSaved,
  visible,
}: ProfileSettingsSheetProps) {
  const theme = useAppTheme();
  const [cancel, start] = useRequestSignal();
  const [draft, setDraft] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const name = draft ?? profile?.name ?? '';
  const error = saveError || readError;
  const loading = !profile && !readError;
  useEffect(() => {
    if (visible) return;
    cancel();
    setDraft(null);
    setSaveError('');
    setSaving(false);
  }, [visible, cancel]);

  const save = async () => {
    if (loading || saving) return;
    const trimmedName = name.trim();

    if (!trimmedName) {
      setSaveError('Enter a name.');

      return;
    }

    setSaving(true);
    setSaveError('');
    const signal = start();
    const result = await updateProfile({ name: trimmedName }, signal);
    if (signal.aborted) return;
    setSaving(false);

    if (!result.data) {
      setSaveError(result.error || 'Could not save your name.');

      return;
    }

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
        <SafeAreaView pageSheet edges={['top', 'bottom']} className="flex-1">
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
                editable={!loading && !saving}
                maxLength={displayNameMaxLength}
                onChangeText={setDraft}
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
                disabled={loading || saving || !name.trim()}
                label={saving ? 'Saving…' : 'Save profile'}
                onPress={() => void save()}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Screen>
    </Modal>
  );
}
