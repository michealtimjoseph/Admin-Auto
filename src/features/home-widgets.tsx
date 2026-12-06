import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { addDays, currency, formatDate, totals, type Transaction } from './model';
import { colors, Icon, type Interaction, Type, ui } from './ui';

const chartHeight = 40;
const dayCount = 7;

export function HomeWidgets({ today, transactions }: { today: string; transactions: Transaction[] }) {
  const dates = Array.from({ length: dayCount }, (_, index) => addDays(today, index - dayCount + 1));
  const dailyTransactions = new Map(dates.map(date => [date, [] as Transaction[]]));
  for (const transaction of transactions) dailyTransactions.get(transaction.date)?.push(transaction);

  const points = dates.map(date => ({ date, profit: totals(dailyTransactions.get(date) ?? []).profit }));
  const profit = currency(points[dayCount - 1].profit);
  const weekday = formatDate(today, { weekday: 'long' });
  const monthAndYear = formatDate(today, { month: 'long', year: 'numeric' });
  const day = Number(today.slice(-2));

  return <View style={styles.widgets}>
    <View accessible accessibilityLabel={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      style={[ui.panel, styles.calendar]}>
      <View style={styles.dateTop}>
        <Type weight="bold" style={styles.weekday}>{weekday.toUpperCase()}</Type>
        <Type weight="medium" style={styles.day}>{day}</Type>
      </View>
      <Type weight="medium" style={styles.month}>{monthAndYear}</Type>
    </View>

    <Link href={{ pathname: '/financials', params: { period: 'daily', date: today } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Today's net profit, ${profit}. Open daily financials`}
        accessibilityHint={`Last 7 days. ${points.map(point => `${formatDate(point.date, { month: 'short', day: 'numeric' })}: ${currency(point.profit)}`).join('. ')}`}
        style={styles.earningsLink}>
        {({ pressed, hovered }: Interaction) => <View style={[styles.earnings, (pressed || hovered) && styles.earningsActive]}>
          <View style={styles.earningsTop}>
            <View style={styles.amountGroup}>
              <Type weight="bold" style={styles.earningsLabel}>Today&apos;s net profit</Type>
              <Type weight="bold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={styles.amount}>{profit}</Type>
            </View>
            <Icon name="right" size={18} color="#E9DFFF" />
          </View>
          <View style={styles.trend}>
            <Type style={styles.trendLabel}>Last 7 days</Type>
            <ProfitBars points={points} today={today} />
          </View>
        </View>}
      </Pressable>
    </Link>
  </View>;
}

function ProfitBars({ points, today }: { points: { date: string; profit: number }[]; today: string }) {
  const max = Math.max(0, ...points.map(point => point.profit));
  const min = Math.min(0, ...points.map(point => point.profit));
  const scale = max === min ? 0 : chartHeight / (max - min);
  const zero = scale ? max * scale : chartHeight;
  const baseline = Math.min(chartHeight - 1, zero);

  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.chart}>
    <View style={[styles.baseline, { top: baseline }]} />
    {points.map(({ date, profit }) => {
      const height = Math.abs(profit) * scale;
      const top = profit > 0 ? zero - height : profit < 0 ? zero : baseline;
      const current = date === today;
      return <View key={date} style={styles.column}>
        <View style={styles.barTrack}>
          <View style={[styles.bar, {
            top, height: height || 1,
            backgroundColor: profit < 0 ? '#F4A2B8' : current ? '#E6D1FF' : '#9F80CE',
          }]} />
        </View>
        <Type weight={current ? 'bold' : 'medium'} style={[styles.tick, current && styles.currentTick]}>{Number(date.slice(-2))}</Type>
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  widgets: { flexDirection: 'row', alignItems: 'stretch', gap: 10, maxWidth: 630 },
  calendar: { flex: 0.8, minWidth: 0, minHeight: 151, padding: 13, borderRadius: 22, justifyContent: 'space-between', gap: 9 },
  dateTop: { gap: 1 },
  weekday: { color: colors.purple, fontSize: 11, letterSpacing: 0.8 },
  day: { fontSize: 55, lineHeight: 59, letterSpacing: -2.7 },
  month: { color: colors.muted, fontSize: 13 },
  earningsLink: { flex: 1.25, minWidth: 0, borderRadius: 22 },
  earnings: { flex: 1, minHeight: 151, borderRadius: 22, padding: 13, backgroundColor: '#32224E', justifyContent: 'space-between', gap: 5 },
  earningsActive: { backgroundColor: '#412C62' },
  earningsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 4 },
  amountGroup: { flex: 1, minWidth: 0, gap: 1 },
  earningsLabel: { color: '#E3D5F7', fontSize: 12 },
  amount: { color: colors.white, fontSize: 23, lineHeight: 26, letterSpacing: -0.65 },
  trend: { gap: 4 },
  trendLabel: { color: '#E3D5F7', fontSize: 10 },
  chart: { flexDirection: 'row', gap: 4, position: 'relative' },
  baseline: { position: 'absolute', height: 1, left: 0, right: 0, backgroundColor: '#705A8B' },
  column: { flex: 1, alignItems: 'center', gap: 3 },
  barTrack: { width: '100%', height: chartHeight, alignItems: 'center' },
  bar: { position: 'absolute', width: '72%', maxWidth: 22, borderRadius: 3 },
  tick: { color: '#D2C0E9', fontSize: 10, lineHeight: 12 },
  currentTick: { color: colors.white },
});
