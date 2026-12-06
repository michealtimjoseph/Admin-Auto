import { Image } from 'expo-image';
import { Link, router, Slot, usePathname } from 'expo-router';
import { createContext, type ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authenticate, isPreview } from './access';
import { AdminAvatar } from './admin-avatar';
import { formatDate, todayKey } from './model';
import { photoUri } from './photo-files';
import { isPhotoGalleryOpen } from './photo-gallery';
import { Button, colors, type Interaction, Feedback, Icon, IconButton, Type, ui } from './ui';
import { useWorkspace, WorkspaceProvider } from './workspace';

export const LockWorkspaceContext = createContext<(() => void) | null>(null);

const routes = [
  { href: '/', label: 'Home', short: 'Home', icon: 'home' },
  { href: '/schedule', label: 'Fleet Schedule', short: 'Schedule', icon: 'calendar' },
  { href: '/financials', label: 'Financials', short: 'Financials', icon: 'chart' },
] as const;

function Brand({ dark = true }: { dark?: boolean }) {
  return <View style={styles.brand}>
    <Image source={require('@/assets/images/auto-fleet-mark.png')} style={styles.mark} contentFit="contain" />
    <View style={{ gap: 1 }}>
      <Type weight="bold" style={{ color: dark ? '#FFFFFF' : colors.ink, fontSize: 22, letterSpacing: -0.7, lineHeight: 24 }}>Auto Fleet</Type>
      <Type style={{ color: dark ? '#B8ACCA' : colors.muted, fontSize: 11 }}>Car Rental Operations</Type>
    </View>
  </View>;
}

export function AccessGate() {
  const [access, setAccess] = useState<'initial' | 'locked' | 'unlocked'>(isPreview ? 'unlocked' : 'initial');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const verifying = useRef(false);

  useEffect(() => {
    if (isPreview) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background' && !verifying.current && !isPhotoGalleryOpen()) setAccess(current => current === 'unlocked' ? 'locked' : current);
    });
    return () => subscription.remove();
  }, []);

  async function unlock() {
    if (verifying.current) return;
    verifying.current = true;
    setError('');
    setBusy(true);
    try {
      const message = await authenticate();
      if (message) setError(message);
      else setAccess('unlocked');
    } catch {
      setError('Device verification is unavailable. Try again.');
    } finally {
      verifying.current = false;
      setBusy(false);
    }
  }

  const lockScreen = <SafeAreaView style={styles.lockScreen}>
    <View style={[ui.panel, styles.lockCard]}>
      <Brand dark={false} />
      <View style={{ gap: 7 }}>
        <Type accessibilityRole="header" weight="bold" style={{ fontSize: 27 }}>Admin workspace</Type>
        <Type style={ui.muted}>Use device authentication to access your fleet and financial records.</Type>
      </View>
      <Feedback error={error} />
      <Button label={busy ? 'Verifying…' : 'Unlock workspace'} icon="lock" kind="primary" disabled={busy} onPress={unlock} />
    </View>
  </SafeAreaView>;

  if (access === 'initial') return lockScreen;
  return <WorkspaceProvider>{access === 'unlocked' ? <Shell onLock={() => setAccess('locked')} /> : lockScreen}</WorkspaceProvider>;
}

function Shell({ onLock }: { onLock: () => void }) {
  const { data } = useWorkspace();
  const profileName = data.profile?.name ?? 'Administrator';
  const profilePhoto = photoUri(data.profile?.photo, 'account-photos');
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const path = usePathname();
  const today = formatDate(todayKey(), { weekday: 'short', month: 'short', day: 'numeric' });
  const vehicleDetails = path.startsWith('/vehicles/');
  const activity = path === '/activity';
  const current = routes.find(route => route.href === (vehicleDetails || activity ? '/' : path));
  const pageLabel = vehicleDetails ? 'Vehicle details' : activity ? 'Pickups and returns' : current?.label ?? 'Account';

  function navigation() {
    return routes.map(route => {
      const selected = route.href === current?.href;
      const tint = desktop ? (selected ? '#F5EEFF' : colors.sidebarText) : (selected ? colors.purple : colors.muted);
      return <Link key={route.href} href={route.href} replace asChild>
        <Pressable accessibilityRole="link" accessibilityState={{ selected }} style={StyleSheet.flatten([
          desktop ? styles.desktopNav : styles.mobileNav,
          selected && { backgroundColor: desktop ? '#3D2A59' : '#F0E9FC' },
        ])}>
          <Icon name={route.icon} color={tint} size={20} />
          <Type weight={selected ? 'bold' : 'medium'} style={{ color: tint, fontSize: desktop ? 14 : 12 }}>{desktop ? route.label : route.short}</Type>
          {desktop && selected && <View style={styles.navDot} />}
        </Pressable>
      </Link>;
    });
  }

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <View style={styles.shell}>
      {desktop && <View style={styles.sidebar}>
        <Brand />
        <View style={styles.navGroup}>
          <Type weight="bold" style={styles.navCaption}>WORKSPACE</Type>
          {navigation()}
        </View>
        <Pressable onPress={() => router.navigate('/account')} accessibilityRole="button" accessibilityLabel="Open Account"
          style={({ hovered }: Interaction) => [styles.profile, hovered && { backgroundColor: '#302142' }]}>
          <AdminAvatar name={profileName} uri={profilePhoto} size={34} />
          <View style={{ flex: 1, gap: 2 }}>
            <Type weight="bold" numberOfLines={2} style={{ color: '#FFFFFF', fontSize: 13 }}>{profileName}</Type>
            <Type style={{ color: colors.sidebarText, fontSize: 11 }}>{isPreview ? 'Demo workspace' : 'Local workspace'}</Type>
          </View>
          <Icon name="right" size={19} color={colors.sidebarText} />
        </Pressable>
      </View>}
      <View style={styles.main}>
        <View style={[styles.topbar, !desktop && styles.mobileTop]}>
          {desktop ? <View style={[ui.row, { gap: 9 }]}>
            <Type style={{ color: colors.muted, fontSize: 13 }}>Operations</Type>
            <Icon name="right" size={15} color={colors.subtle} />
            <Type weight="bold" style={{ fontSize: 13 }}>{pageLabel}</Type>
          </View> : <Brand dark={false} />}
          {desktop ? <View style={[ui.row, { gap: 16 }]}>
            <View style={[ui.row, { gap: 7 }]}>
              <Icon name="clock" size={16} /><Type style={{ color: colors.muted, fontSize: 13 }}>{today}</Type>
            </View>
            <View style={styles.adminBadge}>
              <Icon name="shield" size={15} color={colors.purple} />
              <Type weight="bold" style={{ color: '#5635A5', fontSize: 11 }}>Admin workspace</Type>
            </View>
          </View> : data.profile ? <Pressable accessibilityRole="button" accessibilityLabel="Open Account"
            hitSlop={4} onPress={() => router.navigate('/account')}>
            <AdminAvatar name={profileName} uri={profilePhoto} size={36} />
          </Pressable> : <IconButton icon="account" label="Open Account" onPress={() => router.navigate('/account')} />}
        </View>
        <LockWorkspaceContext.Provider value={onLock}><Slot /></LockWorkspaceContext.Provider>
        {!desktop && <SafeAreaView edges={['bottom']} style={styles.mobileNavSafe}><View style={styles.mobileNavigation}>{navigation()}</View></SafeAreaView>}
      </View>
    </View>
  </SafeAreaView>;
}

export function Screen({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  return <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: 'center' }}>
    <View style={[styles.content, width < 900 && { paddingHorizontal: 16, paddingTop: 22, gap: 18 }]}>
      {children}
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 226, backgroundColor: colors.sidebar, paddingHorizontal: 16, paddingTop: 26, paddingBottom: 17, gap: 43 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mark: { width: 41, height: 41, borderRadius: 13, backgroundColor: colors.lavender },
  navGroup: { gap: 6 },
  navCaption: { paddingLeft: 11, paddingBottom: 6, fontSize: 10, letterSpacing: 1.4, color: '#9A8AAF' },
  desktopNav: { minHeight: 43, borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11 },
  navDot: { width: 6, height: 6, marginLeft: 'auto', borderRadius: 3, backgroundColor: '#B695FF' },
  profile: { marginTop: 'auto', borderTopWidth: 1, borderColor: '#3F3053', minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 7 },
  main: { flex: 1, minWidth: 0, backgroundColor: colors.background },
  topbar: { minHeight: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border, paddingHorizontal: 32 },
  mobileTop: { paddingHorizontal: 16 },
  adminBadge: { backgroundColor: '#F1EBFC', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 5 },
  mobileNavSafe: { backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  mobileNavigation: { paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', gap: 6 },
  mobileNav: { flex: 1, paddingVertical: 8, minHeight: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, borderRadius: 8 },
  content: { width: '100%', maxWidth: 1410, paddingHorizontal: 32, paddingTop: 26, paddingBottom: 26, gap: 18 },
  lockScreen: { flex: 1, padding: 20, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  lockCard: { width: '100%', maxWidth: 400, padding: 23, gap: 21 },
});
