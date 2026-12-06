import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { addDays, addMonths, daysBetween, formatDate, isDate, monthStart, todayKey, weekStart, type BlockStatus } from './model';
import { colors, Icon, IconButton, type Interaction, statusInfo, Type, ui } from './ui';

type DateRange = { start: string; end: string };
const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function CalendarPicker({ value, onSelect, minimum, range, unavailable }: {
  value: string;
  onSelect: (date: string) => void;
  minimum?: string;
  range?: DateRange;
  unavailable?: (date: string) => { reason: string; status?: BlockStatus } | undefined;
}) {
  const [month, setMonth] = useState(() => monthStart(value));
  const today = todayKey();
  const monthLabel = formatDate(month, { month: 'long', year: 'numeric' });
  const first = weekStart(month);
  const nextMonth = addMonths(month, 1);
  const weeks = Math.ceil(daysBetween(first, nextMonth) / 7);
  const earliestMonth = minimum ? monthStart(minimum) : '1900-01-01';

  return <View style={styles.calendar}>
    <View style={styles.monthHeader}>
      <IconButton icon="left" label="Previous calendar month" disabled={month <= earliestMonth} onPress={() => setMonth(addMonths(month, -1))} />
      <Type accessibilityLiveRegion="polite" weight="bold">{monthLabel}</Type>
      <IconButton icon="right" label="Next calendar month" disabled={month >= '9998-12-01'} onPress={() => setMonth(nextMonth)} />
    </View>
    <View style={ui.row}>
      {weekdays.map(label => <Type key={label} weight="bold" style={styles.weekday}>{label}</Type>)}
    </View>
    {Array.from({ length: weeks }, (_, row) => <View key={row} style={ui.row}>
      {weekdays.map((_, index) => {
        const date = addDays(first, row * 7 + index);
        const restriction = unavailable?.(date);
        const appearance = restriction?.status ? statusInfo[restriction.status] : undefined;
        const disabled = !!restriction || !isDate(date) || (minimum !== undefined && date < minimum);
        const selected = !disabled && (date === value || date === range?.start || date === range?.end);
        const insideRange = !disabled && !!range && date > range.start && date < range.end;
        const dateLabel = formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        const currentMonth = date.slice(0, 7) === month.slice(0, 7);

        return <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
          accessibilityLabel={restriction ? dateLabel + ', ' + restriction.reason : dateLabel}
          onPress={() => { setMonth(monthStart(date)); onSelect(date); }}
          style={({ pressed, hovered }: Interaction) => [
            styles.day,
            (insideRange || (!disabled && (pressed || hovered))) && styles.inRange,
            today === date && styles.today,
            appearance && { backgroundColor: appearance.bg },
            selected && styles.selected,
          ]}>
          <Type weight={selected || today === date ? 'bold' : 'medium'}
            style={[
              selected && styles.selectedText,
              !currentMonth && !selected && styles.outsideMonth,
              disabled && styles.disabledText,
              appearance && styles.unavailableText,
              appearance && { color: appearance.color },
            ]}>
            {Number(date.slice(-2))}
          </Type>
        </Pressable>;
      })}
    </View>)}
  </View>;
}

export function CalendarDateButton({ label, date, expanded, onPress }: {
  label: string;
  date: string;
  expanded: boolean;
  onPress: () => void;
}) {
  const formatted = formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' });
  return <View style={styles.field}>
    <Type weight="bold" style={styles.fieldLabel}>{label}</Type>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${formatted}`} accessibilityState={{ expanded }}
      onPress={onPress} style={({ pressed, hovered }: Interaction) => [styles.fieldButton, (expanded || pressed || hovered) && styles.fieldActive]}>
      <Icon name="calendar" color={colors.purple} size={16} />
      <Type weight="bold" numberOfLines={1} adjustsFontSizeToFit style={styles.fieldDate}>{formatted}</Type>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  calendar: { gap: 3 },
  monthHeader: { ...ui.row, justifyContent: 'space-between', marginBottom: 5 },
  weekday: { ...ui.caption, flex: 1, textAlign: 'center', paddingVertical: 3 },
  day: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  inRange: { backgroundColor: colors.lavender },
  today: { borderColor: '#D1C1F4' },
  selected: { backgroundColor: colors.purple, borderColor: colors.purple },
  selectedText: { color: colors.white },
  disabledText: { color: '#A59DB0' },
  unavailableText: { textDecorationLine: 'line-through' },
  outsideMonth: { color: colors.subtle },
  field: { flex: 1, minWidth: 0, gap: 6 },
  fieldLabel: { fontSize: 13 },
  fieldButton: { ...ui.row, minHeight: 44, paddingHorizontal: 8, gap: 6, borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  fieldActive: { backgroundColor: colors.lavender, borderColor: '#D1C1F4' },
  fieldDate: { flexShrink: 1, fontSize: 13 },
});
