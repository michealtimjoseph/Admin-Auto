import { type ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';

import { type Status } from './model';

export const colors = {
  background: '#F8F7FB', white: '#FFFFFF', ink: '#221B33', muted: '#6D657F', subtle: '#827A91',
  border: '#EAE6F1', grid: '#EEEAF4', purple: '#6944D5', lavender: '#EEE8FC',
  sidebar: '#211730', sidebarText: '#BFB5CE', danger: '#A6314E',
};
export const font = { regular: 'DMRegular', medium: 'DMMedium', bold: 'DMBold' };

const glyphs = {
  account: 0xe853, qr: 0xef6b, home: 0xe88a, car: 0xe531, photo: 0xe3f4, calendar: 0xebcc, chart: 0xe26b, plus: 0xe145, minus: 0xe15b, left: 0xe314, right: 0xe315,
  download: 0xf090, down: 0xe313, search: 0xe8b6, filter: 0xef4f, check: 0xe86c, key: 0xe73c, tools: 0xe869,
  lock: 0xe897, close: 0xe5cd, grid: 0xe8f0, cash: 0xe227, upRight: 0xe5c8, downRight: 0xe5db,
  wallet: 0xf041, clock: 0xe8b5, more: 0xe5d3, edit: 0xe3c9, receipt: 0xef6e, list: 0xe8ef,
  garage: 0xf011, shield: 0xe8e8, info: 0xe88e, logout: 0xe9ba,
};
export type Interaction = { pressed: boolean; hovered?: boolean };
export type IconName = keyof typeof glyphs;

export function Icon({ name, size = 20, color = colors.muted }: { name: IconName; size?: number; color?: string }) {
  return <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontFamily: 'IvoryIcons', fontSize: size, lineHeight: size + 2, color, includeFontPadding: false }}>{String.fromCodePoint(glyphs[name])}</Text>;
}

export function Type({ style, weight = 'regular', ...props }: TextProps & { weight?: keyof typeof font }) {
  return <Text {...props} style={[{ fontFamily: font[weight], color: colors.ink, fontSize: 14 }, style]} />;
}

export const statusInfo: Record<Status, { label: string; color: string; bg: string; dot: string; icon: IconName }> = {
  available: { label: 'Available', color: '#167053', bg: '#E4F5ED', dot: '#39AD81', icon: 'check' },
  rented: { label: 'Rented', color: '#5935B7', bg: '#EDE5FC', dot: '#8B63E3', icon: 'key' },
  maintenance: { label: 'Maintenance', color: '#8B560B', bg: '#FFF1DA', dot: '#D49839', icon: 'tools' },
  blocked: { label: 'Blocked', color: '#5C536F', bg: '#ECE9F2', dot: '#958AA8', icon: 'lock' },
};

export function StatusTag({ value }: { value: Status }) {
  const status = statusInfo[value];
  return <View style={[styles.status, { backgroundColor: status.bg }]}>
    <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
    <Type weight="bold" style={{ color: status.color, fontSize: 12 }}>{status.label}</Type>
  </View>;
}

export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  panel: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  muted: { color: colors.muted },
  section: { fontSize: 19, letterSpacing: -0.3 },
  caption: { color: colors.muted, fontSize: 12 },
  input: { minHeight: 42, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.white, paddingHorizontal: 12, color: colors.ink, fontFamily: font.medium, fontSize: 14 },
  tile: { width: 39, height: 39, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});

export function Button({ label, icon, endIcon, onPress, kind = 'outline', compact = false, disabled, style }: {
  label: string; icon?: IconName; endIcon?: IconName; onPress: () => void;
  kind?: 'primary' | 'outline' | 'ghost' | 'danger'; compact?: boolean; disabled?: boolean; style?: ViewStyle;
}) {
  const fg = kind === 'primary' ? colors.white : kind === 'danger' ? colors.danger : colors.ink;
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={({ pressed, hovered }: Interaction) => [
    styles.button,
    { minHeight: compact ? 36 : 42, backgroundColor: kind === 'primary' ? colors.purple : hovered ? colors.background : colors.white,
      borderColor: kind === 'outline' ? colors.border : 'transparent', opacity: pressed || disabled ? 0.62 : 1 },
    style,
  ]}>
    {icon && <Icon name={icon} size={17} color={fg} />}
    <Type weight="bold" style={{ fontSize: compact ? 12 : 13, color: fg }} numberOfLines={1}>{label}</Type>
    {endIcon && <Icon name={endIcon} size={17} color={fg} />}
  </Pressable>;
}

export function IconButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={4}
    style={({ pressed, hovered }: Interaction) => [styles.iconButton, { backgroundColor: pressed || hovered ? colors.lavender : colors.white }, disabled && { opacity: 0.45 }]}>
    <Icon name={icon} size={19} />
  </Pressable>;
}

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return <View style={styles.segmented}>{options.map(option => {
    const selected = option === value;
    return <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onChange(option)}
      style={[styles.segment, selected && styles.segmentSelected]}>
      <Type weight="bold" style={{ fontSize: 12, color: selected ? colors.purple : colors.muted }}>{option}</Type>
    </Pressable>;
  })}</View>;
}

export function Heading({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  const { width } = useWindowDimensions();
  return <View style={[styles.heading, width < 590 && { alignItems: 'flex-start', flexDirection: 'column', gap: 15 }]}>
    <View style={{ flexShrink: 1, gap: 5 }}>
      <Type accessibilityRole="header" weight="bold" style={[styles.title, width < 590 && { fontSize: 30 }]}>{title}</Type>
      <Type style={{ color: colors.muted, fontSize: 14 }}>{subtitle}</Type>
    </View>
    {children}
  </View>;
}

export function Metric({ label, value, description, icon, background, foreground, onPress, selected, compact = false }: {
  label: string; value: string | number; description: string; icon: IconName; background: string; foreground: string;
  onPress?: () => void; selected?: boolean; compact?: boolean;
}) {
  const content = <>
    <View style={[ui.tile, compact && styles.metricIconCompact, { backgroundColor: background }]}><Icon name={icon} color={foreground} size={compact ? 18 : 20} /></View>
    <View style={{ gap: 3, flexShrink: 1 }}>
      <Type weight="bold" style={[styles.metricValue, compact && { fontSize: 22, lineHeight: 23 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Type>
      <Type weight="bold" style={styles.metricLabel}>{label}</Type>
    </View>
    {!compact && <Type style={styles.metricDescription}>{description}</Type>}
  </>;
  if (onPress) return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed, hovered }: Interaction) => [ui.panel, styles.metric, compact && styles.metricCompact, (selected || hovered) && { borderColor: '#BDA9EF' }, pressed && { opacity: 0.75 }]}>{content}</Pressable>;
  return <View style={[ui.panel, styles.metric, compact && styles.metricCompact]}>{content}</View>;
}

export function Sheet({ title, subtitle, children, footer, onClose }: {
  title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; onClose: () => void;
}) {
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <Pressable onPress={onClose} style={StyleSheet.absoluteFill} accessible={false} />
      <View accessibilityViewIsModal role="dialog" style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <View style={{ flex: 1, gap: 4 }}>
            <Type accessibilityRole="header" weight="bold" style={{ fontSize: 23 }}>{title}</Type>
            {subtitle && <Type style={ui.caption}>{subtitle}</Type>}
          </View>
          <IconButton icon="close" label="Close dialog" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
        {footer && <View style={styles.sheetFooter}>{footer}</View>}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={{ gap: 6, flexGrow: 1, minWidth: 128 }}>
    <Type weight="bold" style={{ fontSize: 13 }}>{label}</Type>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.subtle} style={[ui.input, props.style]} />
  </View>;
}

export type Option = { id: string; label: string; detail?: string };

export function Select({ title, options, value, onSelect, icon, compact = true }: {
  title: string; options: Option[]; value: string; onSelect: (value: string) => void; icon?: IconName; compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const label = options.find(option => option.id === value)?.label || title;
  return <>
    <Button label={label} icon={icon} endIcon="down" compact={compact} onPress={() => setOpen(true)} />
    {open && <Sheet title={title} onClose={() => setOpen(false)}>
      <OptionList options={options} value={value} onSelect={id => { onSelect(id); setOpen(false); }} />
    </Sheet>}
  </>;
}

export function OptionList({ options, value, onSelect }: { options: Option[]; value: string; onSelect: (id: string) => void }) {
  return <View style={{ gap: 5 }}>{options.map(option => {
    const selected = value === option.id;
    return <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onSelect(option.id)}
      style={({ pressed, hovered }: Interaction) => [styles.option, (selected || pressed || hovered) && { backgroundColor: colors.lavender }]}>
      <View style={{ flex: 1 }}>
        <Type weight="bold">{option.label}</Type>
        {option.detail && <Type style={ui.caption}>{option.detail}</Type>}
      </View>
      {selected && <Icon name="check" color={colors.purple} />}
    </Pressable>;
  })}</View>;
}

export function Feedback({ error }: { error: string }) {
  return error ? <Type accessibilityRole="alert" style={{ color: colors.danger, fontSize: 13 }}>{error}</Type> : null;
}

const styles = StyleSheet.create({
  status: { ...ui.row, alignSelf: 'flex-start', borderRadius: 20, paddingVertical: 3, paddingHorizontal: 7, gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 12, borderWidth: 1, borderRadius: 9 },
  iconButton: { width: 36, height: 36, borderWidth: 1, borderColor: colors.border, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segmented: { flexDirection: 'row', alignItems: 'center', padding: 3, borderRadius: 9, backgroundColor: '#F2EFF7', gap: 2 },
  segment: { minHeight: 29, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  segmentSelected: { backgroundColor: colors.white, boxShadow: '0px 1px 3px #2315341A' },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 },
  title: { fontSize: 39, lineHeight: 45, letterSpacing: -1.65 },
  metric: { paddingHorizontal: 16, paddingVertical: 12, flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 9 },
  metricCompact: { paddingHorizontal: 10, paddingVertical: 9, columnGap: 7, flexWrap: 'nowrap' },
  metricIconCompact: { width: 32, height: 32 },
  metricValue: { fontSize: 26, lineHeight: 28, letterSpacing: -0.9 },
  metricLabel: { fontSize: 13, color: '#564D68' },
  metricDescription: { width: '100%', fontSize: 11, color: colors.muted },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#1F143C66' },
  sheet: { width: '100%', maxWidth: 490, maxHeight: '90%', overflow: 'hidden', backgroundColor: colors.white, borderRadius: 18, borderColor: colors.border, borderWidth: 1, boxShadow: '0px 18px 70px #21173040' },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 20, borderBottomWidth: 1, borderColor: colors.border },
  sheetBody: { padding: 20, gap: 15 },
  sheetFooter: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 16, borderTopWidth: 1, borderColor: colors.border },
  option: { minHeight: 42, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
});
