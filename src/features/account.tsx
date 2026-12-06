import { Image } from 'expo-image';
import { useContext, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { isPreview } from './access';
import { AdminAvatar } from './admin-avatar';
import { RemoveVehicle, VehicleEditor } from './forms';
import { todayKey } from './model';
import { discardPhoto, photoUri, storePhoto } from './photo-files';
import { pickPhoto } from './photo-gallery';
import { LockWorkspaceContext, Screen } from './shell';
import { Button, colors, Feedback, Field, Icon, Sheet, Type, ui } from './ui';
import { useWorkspace } from './workspace';

type AccountEdit = 'profile' | 'payment';
const accountPhotos = 'account-photos';
const bpiGuide = 'https://www.bpi.com.ph/personal/bank/digital-banking/mobile';

export function AccountScreen() {
  const [fleetAction, setFleetAction] = useState<'add' | 'remove'>();
  const [editing, setEditing] = useState<AccountEdit>();
  const [showQr, setShowQr] = useState(false);
  const { data, activeVehicles } = useWorkspace();
  const lock = useContext(LockWorkspaceContext);
  const count = activeVehicles.length;
  const name = data.profile?.name ?? 'Administrator';
  const qr = photoUri(data.bpiQr, accountPhotos);

  return <Screen>
    <Type accessibilityRole="header" weight="bold" style={styles.title}>Account</Type>
    <View style={[ui.panel, styles.panel, styles.profileCard]}>
      <View style={styles.row}>
        <AdminAvatar name={name} uri={photoUri(data.profile?.photo, accountPhotos)} />
        <View style={styles.label}>
          <Type weight="bold" style={styles.profileName}>{name}</Type>
          <Type style={ui.muted}>{data.profile ? 'Administrator · ' : ''}{isPreview ? 'Admin workspace' : 'Local workspace'}</Type>
        </View>
      </View>
      <Button label="Edit profile" icon="edit" onPress={() => setEditing('profile')} style={styles.action} />
    </View>

    <View style={[ui.panel, styles.panel]}>
      <View style={styles.row}>
        <View style={[ui.tile, styles.icon]}><Icon name="qr" color={colors.purple} size={23} /></View>
        <View style={styles.label}>
          <Type weight="bold" style={ui.section}>Receive payments</Type>
          <Type style={ui.caption}>{qr ? 'BPI receiving QR saved' : 'Add a receiving QR from BPI.'}</Type>
        </View>
      </View>
      <View style={ui.wrap}>
        {qr && <Button label="Show BPI QR" icon="qr" kind="primary" onPress={() => setShowQr(true)} />}
        <Button label={qr ? 'Manage QR' : 'Add BPI QR'} icon={qr ? 'edit' : 'plus'} onPress={() => setEditing('payment')} />
      </View>
    </View>

    <View style={[ui.panel, styles.panel]}>
      <View style={styles.row}>
        <View style={[ui.tile, styles.icon]}><Icon name="car" color={colors.purple} size={23} /></View>
        <View style={styles.label}>
          <Type weight="bold" style={ui.section}>Manage fleet</Type>
          <Type style={ui.caption}>{count} {count === 1 ? 'vehicle' : 'vehicles'} in your fleet</Type>
        </View>
      </View>
      <View style={ui.wrap}>
        <Button label="Add vehicle" icon="plus" onPress={() => setFleetAction('add')} />
        <Button label="Remove vehicle" icon="minus" disabled={count === 0} onPress={() => setFleetAction('remove')} />
      </View>
    </View>

    {!isPreview && lock && <Button label="Lock workspace" icon="lock" onPress={lock} style={styles.action} />}
    {fleetAction === 'add' && <VehicleEditor vehicle={null} date={todayKey()} onClose={() => setFleetAction(undefined)} />}
    {fleetAction === 'remove' && <RemoveVehicle onClose={() => setFleetAction(undefined)} />}
    {editing && <AccountEditor mode={editing} onClose={() => setEditing(undefined)} />}
    {showQr && qr && <Sheet title="BPI receiving QR" subtitle="Ask the payer to check the recipient name in their payment app." onClose={() => setShowQr(false)}
      footer={<Button label="Done" onPress={() => setShowQr(false)} />}>
      <ReceivingQr uri={qr} />
    </Sheet>}
  </Screen>;
}

function AccountEditor({ mode, onClose }: { mode: AccountEdit; onClose: () => void }) {
  const { data, update } = useWorkspace();
  const profile = mode === 'profile';
  const [name, setName] = useState(data.profile?.name ?? '');
  const [draft, setDraft] = useState<string | null>();
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const saving = useRef(false);
  const request = useRef(0);
  const stored = profile ? data.profile?.photo : data.bpiQr;
  const preview = draft === undefined ? photoUri(stored, accountPhotos) : draft ?? undefined;
  const disabled = busy || picking;

  async function choosePhoto() {
    const currentRequest = ++request.current;
    setError('');
    setShowSettings(false);
    setPicking(Platform.OS !== 'web');
    try {
      const result = await pickPhoto(profile ? 0.8 : 1);
      if (request.current !== currentRequest) return;
      if (result && 'denied' in result) {
        setShowSettings(!result.canAskAgain);
        setError(result.canAskAgain ? 'Allow photo access to choose an image.' : 'Allow photo access in Settings to choose an image.');
      } else if (result) {
        setDraft(result.uri);
      }
    } catch {
      if (request.current === currentRequest) setError('Could not open the selected image. Try another.');
    } finally {
      if (request.current === currentRequest) setPicking(false);
    }
  }

  async function save() {
    if (saving.current || picking) return;
    const cleanName = name.trim();
    if (profile && !cleanName) {
      setError('Enter a name for your profile.');
      return;
    }
    saving.current = true;
    request.current++;
    setBusy(true);
    setError('');
    let uploaded: string | undefined;
    let previous: string | undefined;

    try {
      if (draft) uploaded = await storePhoto(draft, accountPhotos);
      await update(current => {
        previous = profile ? current.profile?.photo : current.bpiQr;
        const selected = draft === undefined ? previous : uploaded;
        return profile
          ? { ...current, profile: { name: cleanName, photo: selected } }
          : { ...current, bpiQr: selected };
      });
    } catch {
      discardPhoto(uploaded, accountPhotos);
      setError(profile ? 'Could not save your profile. Try again.' : 'Could not save the receiving QR. Try again.');
      return;
    } finally {
      saving.current = false;
      setBusy(false);
    }

    if (draft !== undefined) discardPhoto(previous, accountPhotos);
    onClose();
  }

  function close() {
    if (saving.current || picking) return;
    request.current++;
    onClose();
  }

  return <Sheet title={profile ? 'Edit profile' : 'BPI receiving QR'} onClose={close}
    subtitle={profile ? undefined : 'Upload the original reusable receiving QR issued by BPI or BPI OneQR.'}
    footer={<>
      <Button label="Cancel" onPress={close} disabled={disabled} />
      <Button label={busy ? 'Saving…' : profile ? 'Save profile' : 'Save QR'} kind="primary"
        onPress={save} disabled={disabled || (!profile && draft === undefined)} />
    </>}>
    {profile ? <>
      <AdminAvatar name={name || 'Administrator'} uri={preview} size={82} />
      <Field label="Name" placeholder="Your name" value={name} onChangeText={setName} maxLength={60} autoCapitalize="words" />
    </> : preview ? <ReceivingQr uri={preview} /> : null}
    <View style={ui.wrap}>
      <Button label={picking ? 'Opening gallery…' : preview ? (profile ? 'Change photo' : 'Replace QR') : (profile ? 'Choose photo' : 'Choose QR image')}
        icon="photo" disabled={disabled} onPress={choosePhoto} />
      {preview && <Button label={profile ? 'Remove photo' : 'Remove QR'} disabled={disabled} onPress={() => { setDraft(null); setError(''); }} />}
      {showSettings && <Button label="Open Settings" disabled={disabled} onPress={() => {
        Linking.openSettings().catch(() => setError('Open Settings manually and allow photo access for Auto Fleet.'));
      }} />}
      {!profile && <Button label="BPI QR guide" kind="ghost" disabled={disabled} onPress={() => {
        Linking.openURL(bpiGuide).catch(() => setError('Could not open the BPI QR guide.'));
      }} />}
    </View>
    <Feedback error={error} />
  </Sheet>;
}

function ReceivingQr({ uri }: { uri: string }) {
  const [failedUri, setFailedUri] = useState<string>();
  if (failedUri === uri) return <Feedback error="Could not display this QR image. Choose the original from BPI again." />;

  return <View style={styles.qrFrame}>
    <Image source={{ uri }} accessibilityLabel="BPI receiving QR image" accessible
      contentFit="contain" cachePolicy="memory" style={styles.qrImage} onError={() => setFailedUri(uri)} />
  </View>;
}

const styles = StyleSheet.create({
  title: { fontSize: 33, lineHeight: 40, letterSpacing: -1.15 },
  panel: { width: '100%', maxWidth: 570, gap: 12, padding: 16 },
  row: { ...ui.row, gap: 12 },
  label: { flex: 1, minWidth: 0, gap: 3 },
  profileCard: { backgroundColor: '#F4EFFC', borderColor: '#E8DFF5' },
  profileName: { fontSize: 23, lineHeight: 28, letterSpacing: -0.45 },
  icon: { backgroundColor: colors.lavender },
  action: { alignSelf: 'flex-start' },
  qrFrame: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  qrImage: { width: '100%', maxWidth: 300, aspectRatio: 1 },
});
