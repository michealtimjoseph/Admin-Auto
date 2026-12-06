import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ScheduleEditor, VehicleEditor } from './forms';
import { HomeWidgets } from './home-widgets';
import { addDays, dateRange, formatDate, todayKey, type ScheduleEntry, type Status } from './model';
import { vehiclePhotoUri } from './photo-files';
import { Screen } from './shell';
import { Button, colors, Heading, Icon, type Interaction, statusInfo, Type, ui } from './ui';
import { VehiclePhoto } from './vehicle-photo';
import { useWorkspace } from './workspace';

export function FleetHome() {
  const { data } = useWorkspace();
  const { width } = useWindowDimensions();
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const timer = setInterval(() => setToday(todayKey()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const statuses = new Map(data.schedule.filter(entry => entry.start <= today && entry.end >= today)
    .map(entry => [entry.vehicleId, entry.status]));

  return <Screen>
    <HomeWidgets today={today} transactions={data.transactions} />
    <Heading title="Your fleet" subtitle={`${data.vehicles.length} ${data.vehicles.length === 1 ? 'vehicle' : 'vehicles'} · ${data.vehicles.length - statuses.size} available today`} />
    {data.vehicles.length === 0 ? <View style={[ui.panel, styles.empty]}>
      <VehiclePhoto thumbnail />
      <Type weight="bold" style={ui.section}>Your fleet is empty</Type>
      <Type style={[ui.muted, { textAlign: 'center' }]}>Add your first vehicle from Account.</Type>
      <Button label="Open Account" endIcon="right" onPress={() => router.navigate('/account')} />
    </View> : <View style={styles.cards}>
      {data.vehicles.map(vehicle => {
        const status = statuses.get(vehicle.id) ?? 'available';
        return <Link key={vehicle.id} href={{ pathname: '/vehicles/[id]', params: { id: vehicle.id } }} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={`${vehicle.name}, ${vehicle.plate}, ${statusInfo[status].label}. Open vehicle details`}
            style={{ width: width >= 900 ? '49%' : '100%' }} android_ripple={{ color: colors.lavender, foreground: true }}>
            {({ pressed, hovered }: Interaction) => <View style={[ui.panel, styles.vehicleCard, (pressed || hovered) && styles.cardActive]}>
              <VehiclePhoto uri={vehiclePhotoUri(vehicle.photo)} thumbnail />
              <View style={styles.vehicleText}>
                <Type weight="bold" style={styles.vehicleName}>{vehicle.name}</Type>
                <Type style={styles.vehicleMeta}>{vehicle.plate} · {vehicle.category}</Type>
                <StatusTag value={status} />
              </View>
              <View style={styles.arrow}><Icon name="right" size={23} color={colors.purple} /></View>
            </View>}
          </Pressable>
        </Link>;
      })}
    </View>}
  </Screen>;
}

export function VehicleDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [editor, setEditor] = useState<{ date: string; entry?: ScheduleEntry }>();
  const today = todayKey();
  const vehicle = data.vehicles.find(item => item.id === id);
  const schedule = data.schedule.filter(item => item.vehicleId === id && item.end >= today)
    .sort((first, second) => first.start.localeCompare(second.start));
  const current = schedule[0] && schedule[0].start <= today ? schedule[0] : undefined;
  const upcoming = current ? schedule.slice(1) : schedule;

  function blockDates() {
    let date = today;
    for (const item of schedule) {
      if (item.start > date) break;
      date = addDays(item.end, 1);
    }
    setEditor({ date });
  }

  function editStatus() {
    setEditor({ date: today, entry: current });
  }

  return <Screen>
    <Button label="Back to fleet" icon="left" onPress={() => router.navigate('/')} style={{ alignSelf: 'flex-start' }} />
    {!vehicle ? <View style={[ui.panel, styles.empty]}>
      <Type accessibilityRole="header" weight="bold" style={ui.section}>Vehicle unavailable</Type>
      <Type style={ui.muted}>This vehicle could not be found in the fleet.</Type>
    </View> : <>
      <Heading title={vehicle.name} subtitle={`${vehicle.plate} · ${vehicle.category}`}>
        <Button label="Edit vehicle" icon="edit" onPress={() => setEditing(true)} />
      </Heading>
      {vehicle.photo && <VehiclePhoto uri={vehiclePhotoUri(vehicle.photo)} label={`Photo of ${vehicle.name}`} />}
      <View style={[ui.panel, styles.detailsPanel]}>
        <View style={[ui.row, { gap: 12 }]}>
          <VehiclePhoto thumbnail />
          <View style={{ flex: 1, gap: 5 }}>
            <Type accessibilityRole="header" weight="bold" style={ui.section}>Current status</Type>
            <Type style={ui.caption}>{formatDate(today, { weekday: 'long', month: 'short', day: 'numeric' })}</Type>
          </View>
          <StatusTag value={current?.status ?? 'available'} />
        </View>
        {current && <View style={styles.currentEntry}>
          {!!current.note && <Type weight="medium">{current.note}</Type>}
          <Type style={ui.caption}>{dateRange(current.start, current.end)}</Type>
        </View>}
        <Button label={current ? 'Edit current status' : 'Update status'} icon="edit" kind="primary"
          style={{ alignSelf: 'flex-start' }} onPress={editStatus} />
      </View>
      <View style={[ui.panel, styles.detailsPanel]}>
        <View style={[ui.wrap, { justifyContent: 'space-between' }]}>
          <Type accessibilityRole="header" weight="bold" style={ui.section}>Upcoming schedule</Type>
          <Button label="Block dates" icon="plus" onPress={blockDates} />
        </View>
        {upcoming.length === 0 ? <Type style={ui.muted}>No upcoming entries.</Type> : upcoming.map(item =>
          <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Edit ${statusInfo[item.status].label} on ${item.start}`}
            onPress={() => setEditor({ date: item.start, entry: item })} style={({ pressed, hovered }: Interaction) => [styles.scheduleRow, (pressed || hovered) && styles.cardActive]}>
            <View style={{ flex: 1, gap: 5 }}>
              <StatusTag value={item.status} />
              {item.note ? <Type weight="medium">{item.note}</Type> : null}
              <Type style={ui.caption}>{dateRange(item.start, item.end)}</Type>
            </View>
            <Icon name="right" size={21} color={colors.purple} />
          </Pressable>)}
      </View>
      {editing && <VehicleEditor vehicle={vehicle} date={today} onClose={() => setEditing(false)}
        onSchedule={() => { setEditing(false); editStatus(); }} />}
      {editor && <ScheduleEditor vehicleId={vehicle.id} {...editor} onClose={() => setEditor(undefined)} />}
    </>}
  </Screen>;
}

function StatusTag({ value }: { value: Status }) {
  const status = statusInfo[value];
  return <View style={[styles.status, { backgroundColor: status.bg }]}>
    <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
    <Type weight="bold" style={{ color: status.color, fontSize: 12 }}>{status.label}</Type>
  </View>;
}

const styles = StyleSheet.create({
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  vehicleCard: { ...ui.row, minHeight: 96, padding: 13, gap: 12 },
  cardActive: { borderColor: '#C3AFEA', backgroundColor: '#FCFAFF' },
  vehicleText: { flex: 1, gap: 4, minWidth: 0 },
  vehicleName: { fontSize: 17, lineHeight: 21, letterSpacing: -0.3 },
  vehicleMeta: { color: colors.muted, fontSize: 13 },
  arrow: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F0FC', borderRadius: 17 },
  status: { ...ui.row, alignSelf: 'flex-start', borderRadius: 20, paddingVertical: 3, paddingHorizontal: 7, gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  empty: { padding: 24, alignItems: 'center', gap: 9 },
  detailsPanel: { padding: 16, gap: 13 },
  currentEntry: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, gap: 5 },
  scheduleRow: { ...ui.row, padding: 11, gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 10 },
});
