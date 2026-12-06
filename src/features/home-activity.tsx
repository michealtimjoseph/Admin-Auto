import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate, type ScheduleEntry, type Vehicle, type Workspace } from './model';
import { photoUri } from './photo-files';
import { Screen } from './shell';
import { Button, colors, Heading, Icon, type Interaction, Type, ui } from './ui';
import { useToday } from './use-today';
import { VehiclePhoto } from './vehicle-photo';
import { useWorkspace } from './workspace';

type Stop = { entry: ScheduleEntry; vehicle: Vehicle };

function getActivity(data: Pick<Workspace, 'vehicles' | 'schedule'>, date: string) {
  const vehicles = new Map(data.vehicles.filter(vehicle => !vehicle.archived).map(vehicle => [vehicle.id, vehicle]));
  const pickups: Stop[] = [];
  const returns: Stop[] = [];

  for (const entry of data.schedule) {
    if (entry.status !== 'rented' || (entry.start !== date && entry.end !== date)) continue;
    const vehicle = vehicles.get(entry.vehicleId);
    if (!vehicle) continue;

    const stop = { entry, vehicle };
    if (entry.start === date) pickups.push(stop);
    if (entry.end === date) returns.push(stop);
  }

  return { pickups, returns };
}

export function HomeActivityCard({ today }: { today: string }) {
  const { data } = useWorkspace();
  const { pickups, returns } = getActivity(data, today);
  const summary = `${pickups.length} ${pickups.length === 1 ? 'pickup' : 'pickups'} · ${returns.length} ${returns.length === 1 ? 'return' : 'returns'}`;

  return <Link href="/activity" asChild>
    <Pressable accessibilityRole="link" accessibilityLabel={`Today's pickups and returns. ${summary}`}>
      {({ pressed, hovered }: Interaction) => <View style={[ui.panel, styles.summaryCard, (pressed || hovered) && styles.active]}>
        <View style={[ui.tile, styles.iconTile]}><Icon name="calendar" size={20} color={colors.purple} /></View>
        <View style={styles.text}>
          <Type weight="bold" style={styles.name}>Today&apos;s pickups and returns</Type>
          <Type style={ui.caption}>{summary}</Type>
        </View>
        <Icon name="right" size={23} color={colors.purple} />
      </View>}
    </Pressable>
  </Link>;
}

export function ActivityScreen() {
  const { data } = useWorkspace();
  const today = useToday();
  const { pickups, returns } = getActivity(data, today);

  return <Screen>
    <Button label="Back to fleet" icon="left" onPress={() => router.navigate('/')} style={{ alignSelf: 'flex-start' }} />
    <Heading title="Pickups and returns" subtitle={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })} />
    {pickups.length || returns.length ? <>
      <ActivityList title="Pickups" kind="Pickup" stops={pickups} />
      <ActivityList title="Returns" kind="Return" stops={returns} />
    </> : <View style={[ui.panel, styles.empty]}>
      <View style={[ui.tile, styles.iconTile]}><Icon name="calendar" color={colors.purple} /></View>
      <Type weight="bold" style={styles.name}>No pickups or returns scheduled today.</Type>
      <Button label="Open schedule" onPress={() => router.navigate('/schedule')} />
    </View>}
  </Screen>;
}

function ActivityList({ title, kind, stops }: { title: string; kind: 'Pickup' | 'Return'; stops: Stop[] }) {
  return <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <Type accessibilityRole="header" weight="bold" style={ui.section}>{title}</Type>
      <Type weight="bold" style={styles.count}>{stops.length}</Type>
    </View>
    <View style={styles.rows}>
      {stops.length === 0 ? <View style={[ui.panel, styles.emptyRow]}><Type style={ui.muted}>No {title.toLowerCase()} scheduled.</Type></View> :
        stops.map(({ entry, vehicle }) => (
          <Link key={entry.id} href={{ pathname: '/vehicles/[id]', params: { id: vehicle.id, from: 'activity' } }} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={`${kind}: ${vehicle.name}, ${vehicle.plate}. Open vehicle details`}>
              {({ pressed, hovered }: Interaction) => <View style={[ui.panel, styles.vehicleRow, (pressed || hovered) && styles.active]}>
                <VehiclePhoto uri={photoUri(vehicle.photo)} thumbnail />
                <View style={styles.text}>
                  <Type weight="bold" style={styles.name}>{vehicle.name}</Type>
                  <Type style={ui.caption}>{vehicle.plate} · {vehicle.category}</Type>
                  {!!entry.note && <Type style={ui.caption} numberOfLines={2}>{entry.note}</Type>}
                </View>
                <Icon name="right" size={23} color={colors.purple} />
              </View>}
            </Pressable>
          </Link>
        ))}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  summaryCard: { ...ui.row, minHeight: 64, paddingHorizontal: 13, paddingVertical: 10, gap: 10 },
  iconTile: { backgroundColor: colors.lavender },
  active: { borderColor: '#C3AFEA', backgroundColor: '#FCFAFF' },
  text: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, lineHeight: 19 },
  section: { gap: 9 },
  sectionHeader: { ...ui.row, gap: 7 },
  count: { color: colors.purple, fontSize: 12, borderRadius: 20, paddingVertical: 3, paddingHorizontal: 8, backgroundColor: colors.lavender },
  rows: { gap: 8 },
  vehicleRow: { ...ui.row, minHeight: 72, gap: 10, padding: 10 },
  emptyRow: { padding: 13 },
  empty: { padding: 20, gap: 10, alignItems: 'center' },
});
