import { useContext, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isPreview } from './access';
import { VehicleEditor } from './forms';
import { todayKey } from './model';
import { LockWorkspaceContext, Screen } from './shell';
import { Button, colors, Icon, type Interaction, Type, ui } from './ui';
import { useWorkspace } from './workspace';

export function AccountScreen() {
  const [addingVehicle, setAddingVehicle] = useState(false);
  const { data } = useWorkspace();
  const lock = useContext(LockWorkspaceContext);
  const count = data.vehicles.length;

  return <Screen>
    <Type accessibilityRole="header" weight="bold" style={styles.title}>Account</Type>
    <View style={[ui.panel, styles.panel]}>
      <View style={styles.row}>
        <View style={[ui.tile, styles.icon]}><Icon name="account" color={colors.purple} size={24} /></View>
        <View style={styles.label}>
          <Type weight="bold" style={ui.section}>Administrator</Type>
          <Type style={ui.caption}>{isPreview ? 'Demo workspace' : 'Local workspace'}</Type>
        </View>
      </View>
      <Type style={ui.muted}>{isPreview ? 'This browser preview uses sample data. Changes reset when you reload.' : 'Records are stored on this device. Device authentication is required to unlock the workspace.'}</Type>
    </View>

    <Pressable accessibilityRole="button" accessibilityLabel="Add vehicle" onPress={() => setAddingVehicle(true)}
      style={({ pressed, hovered }: Interaction) => [ui.panel, styles.panel, styles.row, (pressed || hovered) && styles.active]}>
      <View style={[ui.tile, styles.icon]}><Icon name="plus" color={colors.purple} size={23} /></View>
      <View style={styles.label}>
        <Type weight="bold" style={ui.section}>Add vehicle</Type>
        <Type style={ui.caption}>{count} {count === 1 ? 'vehicle' : 'vehicles'} in your fleet</Type>
      </View>
      <Icon name="right" color={colors.purple} size={23} />
    </Pressable>

    {!isPreview && lock && <Button label="Lock workspace" icon="lock" onPress={lock} style={{ alignSelf: 'flex-start' }} />}
    {addingVehicle && <VehicleEditor vehicle={null} date={todayKey()} onClose={() => setAddingVehicle(false)} />}
  </Screen>;
}

const styles = StyleSheet.create({
  title: { fontSize: 33, lineHeight: 40, letterSpacing: -1.15 },
  panel: { width: '100%', maxWidth: 570, gap: 12, padding: 16 },
  row: { ...ui.row, gap: 11 },
  label: { flex: 1, gap: 3 },
  icon: { backgroundColor: colors.lavender },
  active: { borderColor: '#C3AFEA', backgroundColor: '#FCFAFF' },
});
