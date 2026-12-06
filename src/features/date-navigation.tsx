import { type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Button, colors, Icon, IconButton, type Interaction, Segmented, Type, ui } from './ui';

export function DateNavigation<T extends string>({
  options, value, onChange, dateLabel, stepLabel, onNavigate, onToday, onChooseDate, children,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  dateLabel: string;
  stepLabel: string;
  onNavigate: (direction: -1 | 1) => void;
  onToday: () => void;
  onChooseDate: () => void;
  children?: ReactNode;
}) {
  const { width } = useWindowDimensions();

  return <View style={[ui.panel, styles.controls]}>
    <View style={styles.controlTop}>
      <Segmented options={options} value={value} onChange={onChange} />
      <Button label="Today" compact onPress={onToday} />
    </View>
    <View style={styles.dateRow}>
      <IconButton icon="left" label={`Previous ${stepLabel}`} onPress={() => onNavigate(-1)} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Choose date, ${dateLabel}`} onPress={onChooseDate}
        style={({ pressed, hovered }: Interaction) => [styles.datePicker, (pressed || hovered) && styles.active]}>
        {width >= 650 && <Icon name="calendar" size={17} color={colors.purple} />}
        <Type weight="bold" numberOfLines={1} adjustsFontSizeToFit style={styles.dateText}>{dateLabel}</Type>
        <Icon name="down" size={16} color={colors.purple} />
      </Pressable>
      <IconButton icon="right" label={`Next ${stepLabel}`} onPress={() => onNavigate(1)} />
    </View>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  controls: { ...ui.row, justifyContent: 'space-between', flexWrap: 'wrap', padding: 10, gap: 8 },
  controlTop: { ...ui.row, flexGrow: 1, justifyContent: 'space-between', gap: 8 },
  dateRow: { ...ui.row, flexGrow: 1, flexBasis: 246, gap: 6 },
  datePicker: { ...ui.row, flex: 1, minWidth: 0, minHeight: 36, justifyContent: 'center', gap: 5, borderRadius: 9, backgroundColor: colors.background, paddingHorizontal: 6 },
  dateText: { fontSize: 13, flexShrink: 1 },
  active: { backgroundColor: colors.lavender },
});
