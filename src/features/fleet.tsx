import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { addDays, addMonths, dateRange, daysBetween, entryAt, formatDate, monthStart, todayKey, weekStart, type ScheduleEntry, type Status, type Vehicle } from './model';
import { ScheduleEditor, VehicleEditor, DateEditor } from './forms';
import { Screen } from './shell';
import { Button, colors, type Interaction, font, Heading, Icon, IconButton, Metric, Segmented, Select, statusInfo, Type, ui } from './ui';
import { useWorkspace } from './workspace';

const statuses: Status[] = ['available', 'rented', 'maintenance', 'blocked'];
const statusOptions = [{ id: 'all', label: 'All statuses' }, ...statuses.map(id => ({ id, label: statusInfo[id].label }))];
type Mode = 'Week' | 'Month';
type Editor = { vehicleId?: string; date: string; entry?: ScheduleEntry };

export function FleetSchedule() {
  const { width } = useWindowDimensions();
  const mobile = width < 650;
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<Mode>('Week');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editor, setEditor] = useState<Editor>();
  const [vehicle, setVehicle] = useState<Vehicle | null>();
  const [dateOpen, setDateOpen] = useState(false);
  const { data } = useWorkspace();

  const start = mode === 'Week' ? weekStart(date) : monthStart(date);
  const days = mode === 'Week' ? 7 : daysBetween(start, addMonths(start, 1));
  const end = addDays(start, days - 1);
  const dateLabel = mode === 'Week' ? dateRange(start, end) : formatDate(start, { month: 'long', year: 'numeric' });
  const dayStatuses = Object.fromEntries<Status>(data.vehicles.map(item => [item.id, entryAt(data.schedule, item.id, date)?.status ?? 'available']));
  const query = search.toLowerCase().trim();
  const visible = data.vehicles.filter(item => (status === 'all' || dayStatuses[item.id] === status)
    && [item.name, item.plate, item.category].some(value => value.toLowerCase().includes(query)));
  const stats = statuses.map(key => Object.values(dayStatuses).filter(value => value === key).length);
  const ending = (key: Status) => data.schedule.filter(item => item.status === key && item.end === date).length;
  const descriptions = [`of ${data.vehicles.length} fleet vehicles`, `${ending('rented')} due back this day`, `${ending('maintenance')} ending this day`, `${ending('blocked')} ending this day`];

  function navigate(direction: number) {
    const next = mode === 'Week' ? addDays(date, direction * 7) : addMonths(date, direction);
    if (next >= '1900-01-01' && next <= '9998-12-31') setDate(next);
  }

  return <Screen>
    <Heading title="Fleet Schedule" subtitle="Manage rentals, maintenance, and vehicle availability.">
      <View style={ui.wrap}>
        <Button label="Add vehicle" icon="car" onPress={() => setVehicle(null)} />
        <Button label="Block dates" icon="plus" kind="primary" disabled={!data.vehicles.length} onPress={() => setEditor({ date })} />
      </View>
    </Heading>
    <View style={{ gap: 10 }}>
      <View style={styles.overview}>
        <Type weight="bold" style={styles.overviewTitle}>Availability overview</Type>
        <Type style={ui.caption}>{date === today ? 'Today, ' : ''}{formatDate(date, { month: 'short', day: 'numeric' })}</Type>
      </View>
      <View style={[styles.metrics, mobile && { flexDirection: 'column', gap: 9 }]}>
        {[statuses.slice(0, 2), statuses.slice(2)].map((group, groupIndex) => <View key={group[0]} style={styles.metricPair}>
          {group.map((key, index) => <Metric key={key} {...statusInfo[key]} label={statusInfo[key].label} value={stats[groupIndex * 2 + index]}
            description={descriptions[groupIndex * 2 + index]} background={statusInfo[key].bg} foreground={statusInfo[key].color}
            selected={key === status} compact={mobile} onPress={() => setStatus(key === status ? 'all' : key)} />)}
        </View>)}
      </View>
    </View>
    <View style={[ui.panel, { overflow: 'hidden' }]}>
      <View style={styles.cardHeader}>
        <View style={[ui.row, { flexGrow: 1, justifyContent: 'space-between', gap: 5 }, mobile && { width: '100%' }]}>
          <View style={{ gap: 3 }}>
            <Type weight="bold" accessibilityRole="header" style={ui.section}>Fleet calendar</Type>
            <Type style={ui.caption}>{visible.length} {visible.length === 1 ? 'vehicle' : 'vehicles'} · {mode === 'Week' ? 'Weekly' : 'Monthly'} timeline</Type>
          </View>
          {mobile && <Segmented options={['Week', 'Month']} value={mode} onChange={setMode} />}
        </View>
        <View style={ui.wrap}>
          <View style={[styles.search, mobile && { width: 163 }]}>
            <Icon name="search" size={17} />
            <TextInput accessibilityLabel="Search vehicles" value={search} onChangeText={setSearch} placeholder="Search vehicles…" placeholderTextColor={colors.subtle} style={styles.searchInput} />
            {!!search && <Pressable onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear vehicle search"><Icon name="close" size={16} /></Pressable>}
          </View>
          <Select title="Vehicle status on selected date" options={statusOptions} value={status} onSelect={setStatus} icon="filter" />
        </View>
      </View>
      <View style={styles.toolbar}>
        <View style={ui.wrap}>
          <View style={[ui.row, { gap: 4 }]}>
            <IconButton icon="left" label={`Previous ${mode.toLowerCase()}`} onPress={() => navigate(-1)} />
            <IconButton icon="right" label={`Next ${mode.toLowerCase()}`} onPress={() => navigate(1)} />
          </View>
          <Button icon={mobile ? undefined : "calendar"} label={dateLabel} onPress={() => setDateOpen(true)} compact kind="ghost" />
          <Button label="Today" compact onPress={() => setDate(today)} />
        </View>
        {!mobile && <Segmented options={['Week', 'Month']} value={mode} onChange={setMode} />}
      </View>
      {visible.length > 0 ? <Timeline vehicles={visible} dayStatuses={dayStatuses} date={date} today={today} start={start} end={end} days={days}
        schedule={data.schedule} setDate={setDate} onVehicle={setVehicle} onEntry={setEditor} /> :
        <View style={styles.empty}>
          <View style={[ui.tile, { backgroundColor: colors.lavender }]}><Icon name="car" color={colors.purple} /></View>
          <Type weight="bold">{data.vehicles.length ? 'No vehicles match your filters' : 'Add your first vehicle'}</Type>
          <Button label={data.vehicles.length ? 'Clear filters' : 'Add vehicle'} compact onPress={() => {
            if (data.vehicles.length) { setStatus('all'); setSearch(''); }
            else setVehicle(null);
          }} />
        </View>}
      <View style={styles.legend}>
        <View style={[ui.wrap, { columnGap: 16 }]}>
          {statuses.map(key => <View key={key} style={[ui.row, { gap: 6 }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusInfo[key].dot }} />
            <Type style={ui.caption}>{statusInfo[key].label}</Type>
          </View>)}
        </View>
        {!mobile && <View style={[ui.row, { gap: 6 }]}><Icon name="info" size={15} /><Type style={ui.caption}>Select a date or booking to edit</Type></View>}
      </View>
    </View>
    {editor && <ScheduleEditor {...editor} onClose={() => setEditor(undefined)} />}
    {vehicle !== undefined && <VehicleEditor vehicle={vehicle} date={date} onClose={() => setVehicle(undefined)}
      onSchedule={item => { setEditor({ vehicleId: item.id, date, entry: entryAt(data.schedule, item.id, date) }); setVehicle(undefined); }} />}
    {dateOpen && <DateEditor value={date} onSelect={setDate} onClose={() => setDateOpen(false)} />}
  </Screen>;
}

function Timeline({ vehicles, schedule, dayStatuses, date, today, start, end, days, setDate, onVehicle, onEntry }: {
  vehicles: Vehicle[]; schedule: ScheduleEntry[]; dayStatuses: Record<string, Status>; date: string; today: string; start: string; end: string; days: number;
  setDate: (key: string) => void; onVehicle: (vehicle: Vehicle) => void; onEntry: (editor: Editor) => void;
}) {
  const { width } = useWindowDimensions();
  const mobile = width < 650;
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const vehicleWidth = mobile ? 129 : 216;
  const cell = Math.max(days === 7 ? (mobile ? 72 : 67) : 55, (measuredWidth - vehicleWidth) / days);
  const timeline = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  useEffect(() => {
    const viewport = measuredWidth - vehicleWidth;
    if (viewport <= 0) return;
    const left = daysBetween(start, date) * cell;
    if (left >= offset.current && left + cell <= offset.current + viewport + 1) return;
    const target = Math.max(0, Math.min(left, cell * days - viewport));
    timeline.current?.scrollTo({ x: target, animated: false });
    offset.current = target;
  }, [cell, date, days, measuredWidth, start, vehicleWidth]);

  const dates = Array.from({ length: days }, (_, index) => addDays(start, index));

  return <View style={styles.timeline} onLayout={event => setMeasuredWidth(event.nativeEvent.layout.width)}>
    <View style={{ width: vehicleWidth }}>
      <View style={[styles.vehicleHeader, styles.timelineHeader]}><Type weight="bold" style={styles.columnLabel}>VEHICLE</Type></View>
      {vehicles.map(item => <Pressable key={item.id} onPress={() => onVehicle(item)} accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.plate}, ${statusInfo[dayStatuses[item.id]].label}. Edit vehicle`}
        style={({ hovered, pressed }: Interaction) => [styles.vehicleRow, mobile && { paddingHorizontal: 8, gap: 6 }, (hovered || pressed) && { backgroundColor: colors.background }]}>
        {!mobile && <View style={styles.vehicleIcon}><Icon name="car" size={19} color="#685781" /></View>}
        <View style={{ flex: 1, gap: 3 }}>
          <Type weight="bold" numberOfLines={1} style={{ fontSize: mobile ? 12 : 13 }}>{item.name}</Type>
          <Type numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>{item.plate}{!mobile ? ' · ' + item.category : ''}</Type>
        </View>
      </Pressable>)}
    </View>
    <ScrollView ref={timeline} horizontal nestedScrollEnabled scrollEventThrottle={16}
      onScroll={event => { offset.current = event.nativeEvent.contentOffset.x; }} showsHorizontalScrollIndicator={mobile || days !== 7} style={{ flex: 1 }}>
      <View>
        <View style={[styles.daysRow, styles.timelineHeader]}>
          {dates.map(key => <Pressable key={key} onPress={() => setDate(key)} accessibilityRole="button"
            accessibilityState={{ selected: key === date }} accessibilityLabel={formatDate(key, { weekday: 'long', month: 'long', day: 'numeric' })}
            style={[styles.dayCell, { width: cell }, key === date && styles.selectedDay]}>
            <Type weight="bold" style={[styles.columnLabel, key === date && { color: colors.purple }]}>{formatDate(key, { weekday: 'short' }).toUpperCase()}</Type>
            <View style={[styles.dayNumber, key === date && { backgroundColor: colors.purple }]}>
              <Type weight="bold" style={{ color: key === date ? colors.white : colors.ink, fontSize: 14 }}>{Number(key.slice(-2))}</Type>
            </View>
            {today === key && key !== date && <View style={styles.todayDot} />}
          </Pressable>)}
        </View>
        {vehicles.map(item => {
          const blocks = schedule.filter(entry => entry.vehicleId === item.id && entry.start <= end && entry.end >= start);
          return <View key={item.id} style={styles.daysRow}>
            {dates.map(key => {
              const occupied = blocks.some(entry => entry.start <= key && entry.end >= key);
              return <Pressable key={key} disabled={occupied} accessibilityRole="button" accessibilityLabel={`Block ${item.name} on ${key}`}
                onPress={() => onEntry({ vehicleId: item.id, date: key })}
                style={({ hovered, pressed }: Interaction) => [styles.gridCell, { width: cell }, key === date && styles.selectedDay, (hovered || pressed) && !occupied && { backgroundColor: '#EEE8FC' }]}>
                {!occupied && <View style={styles.availableMark} />}
              </Pressable>;
            })}
            {blocks.map(entry => {
              const info = statusInfo[entry.status];
              const offset = Math.max(0, daysBetween(start, entry.start));
              const duration = Math.min(days - 1, daysBetween(start, entry.end)) - offset + 1;
              return <Pressable key={entry.id} onPress={() => onEntry({ date, entry })} accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${info.label}, ${entry.note}, ${entry.start} to ${entry.end}`}
                style={({ hovered, pressed }: Interaction) => [styles.block, { left: offset * cell + 4, width: duration * cell - 8, backgroundColor: info.bg, borderLeftColor: info.dot }, (hovered || pressed) && { opacity: 0.74 }]}>
                <Icon name={info.icon} size={15} color={info.color} />
                {duration * cell >= 66 && <Type weight="bold" numberOfLines={1} style={{ color: info.color, fontSize: 12, flexShrink: 1 }}>{entry.note || info.label}</Type>}
              </Pressable>;
            })}
          </View>;
        })}
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  overview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  overviewTitle: { fontSize: 13, color: '#4E445F' },
  metrics: { flexDirection: 'row', gap: 12 },
  metricPair: { flex: 1, flexDirection: 'row', gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingHorizontal: 17, paddingVertical: 12 },
  search: { width: 186, flexDirection: 'row', alignItems: 'center', minHeight: 36, borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, gap: 6 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 32, fontFamily: font.regular, color: colors.ink, fontSize: 12 },
  toolbar: { borderTopWidth: 1, borderColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 9, paddingHorizontal: 17, paddingVertical: 8 },
  timeline: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.grid },
  timelineHeader: { backgroundColor: '#FAF8FD' },
  vehicleHeader: { height: 55, justifyContent: 'center', paddingHorizontal: 17, borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.grid },
  columnLabel: { color: '#716781', fontSize: 10, letterSpacing: 0.75 },
  vehicleRow: { height: 46, borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.grid, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 9 },
  vehicleIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#F1EDF7', alignItems: 'center', justifyContent: 'center' },
  daysRow: { flexDirection: 'row' },
  dayCell: { height: 55, justifyContent: 'center', alignItems: 'center', gap: 2, borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.grid },
  dayNumber: { width: 25, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  selectedDay: { backgroundColor: '#F6F1FD', borderRightColor: '#E7DCF8' },
  todayDot: { width: 4, height: 4, position: 'absolute', right: 8, top: 8, borderRadius: 2, backgroundColor: colors.purple },
  gridCell: { height: 46, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.grid },
  availableMark: { width: 9, height: 2, borderRadius: 2, backgroundColor: '#CBE5DA' },
  block: { position: 'absolute', height: 30, top: 8, borderRadius: 6, borderLeftWidth: 3, flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 7, overflow: 'hidden' },
  legend: { paddingHorizontal: 17, paddingVertical: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  empty: { padding: 25, gap: 11, justifyContent: 'center', alignItems: 'center', borderTopWidth: 1, borderColor: colors.grid },
});
