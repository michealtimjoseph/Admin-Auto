import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { DateNavigation } from './date-navigation';
import { DateEditor, TransactionEditor } from './forms';
import { addDays, addMonths, currency, dateRange, daysBetween, formatDate, isDate, monthStart, periodBounds, totals, type Period, type Transaction } from './model';
import { Screen } from './shell';
import { TransactionExport } from './transaction-export';
import { transactionsInRange, transactionTimeLabel } from './transactions';
import { Button, colors, type Interaction, Heading, Icon, Metric, Select, Type, ui } from './ui';
import { useToday } from './use-today';
import { useWorkspace } from './workspace';

const periods = ['Daily', 'Monthly', 'Yearly'] as const;
const expenseColor = '#CCAAEF';

export function Financials({ initialPeriod, initialDate }: { initialPeriod: Period; initialDate: string }) {
  const { width } = useWindowDimensions();
  const stacked = width < 760;
  const { data, activeVehicles } = useWorkspace();
  const [period, setPeriod] = useState(initialPeriod);
  const [date, setDate] = useState(initialDate);
  const [vehicle, setVehicle] = useState('all');
  const [editor, setEditor] = useState<Transaction | null>();
  const [showDate, setShowDate] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [limit, setLimit] = useState(6);
  const { start, end } = periodBounds(date, period);
  const selected = transactionsInRange(data.transactions, start, end, vehicle);
  const today = useToday();
  const chartEnd = period === 'Monthly' && start === monthStart(today)
    ? selected.reduce((latest, entry) => entry.date > latest ? entry.date : latest, today)
    : end;
  const values = totals(selected);
  const margin = values.revenue ? Math.round(values.profit / values.revenue * 1000) / 10 : undefined;
  const periodLabel = formatDate(date, period === 'Daily' ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : period === 'Monthly' ? { month: 'long', year: 'numeric' } : { year: 'numeric' });

  function setNewDate(key: string) {
    if (isDate(key)) { setDate(key); setLimit(6); }
  }

  function navigate(direction: number) {
    setNewDate(period === 'Daily' ? addDays(date, direction) : addMonths(date, direction * (period === 'Monthly' ? 1 : 12)));
  }

  return <Screen>
    <Heading title="Financials" subtitle="Track fleet revenue, operating expenses, and net profit.">
      <View style={ui.wrap}>
        <Button label="Export PDF" icon="download" onPress={() => setShowExport(true)} />
        <Button label="Add transaction" icon="plus" kind="primary" onPress={() => setEditor(null)} disabled={!activeVehicles.length} />
      </View>
    </Heading>
    <DateNavigation options={periods} value={period} onChange={value => { setPeriod(value); setLimit(6); }}
      dateLabel={periodLabel} stepLabel="reporting period" onNavigate={navigate}
      onToday={() => setNewDate(today)} onChooseDate={() => setShowDate(true)}>
      <Select title="Filter by vehicle" value={vehicle} icon="car" onSelect={value => { setVehicle(value); setLimit(6); }} options={[
        { id: 'all', label: 'All vehicles' }, ...data.vehicles.map(item => ({ id: item.id, label: item.name + ' · ' + item.plate + (item.archived ? ' · Archived' : '') })),
      ]} />
    </DateNavigation>
    <View style={{ flexDirection: width < 480 ? 'column' : 'row', gap: 12 }}>
      <Metric label="Total revenue" value={currency(values.revenue)} description={`${selected.filter(item => item.kind === 'revenue').length} income transactions`}
        compact={width < 480} icon="upRight" background="#E4F5ED" foreground="#167053" />
      <Metric label="Operating expenses" value={currency(values.expenses)} description={`${selected.filter(item => item.kind === 'expense').length} expense transactions`}
        compact={width < 480} icon="downRight" background="#FFF1DA" foreground="#8B560B" />
      <Metric label="Net profit" value={currency(values.profit)} description={margin === undefined ? 'Revenue less expenses' : `${margin}% net margin`}
        compact={width < 480} icon="wallet" background={colors.lavender} foreground={colors.purple} />
    </View>
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 12 }}>
      <View style={[ui.panel, styles.chartCard, { flex: stacked ? undefined : 2.4 }]}>
        <View style={styles.panelHeading}>
          <View style={{ gap: 3 }}>
            <Type weight="bold" accessibilityRole="header" style={ui.section}>Revenue &amp; expenses</Type>
            <Type style={ui.caption}>{period === 'Daily' ? periodLabel : dateRange(start, chartEnd)}</Type>
          </View>
          <View style={ui.wrap}>
            <Key color={colors.purple} label="Revenue" />
            <Key color={expenseColor} label="Expenses" />
          </View>
        </View>
        <Chart period={period} start={start} end={chartEnd} entries={selected} />
      </View>
      <View style={[ui.panel, styles.chartCard, { flex: stacked ? undefined : 1, minWidth: 235 }]}>
        <Type weight="bold" accessibilityRole="header" style={ui.section}>Profit breakdown</Type>
        <View style={{ gap: 6 }}>
          <Type weight="bold" style={{ fontSize: 31, letterSpacing: -0.8, color: values.profit < 0 ? colors.danger : colors.ink }}>{margin === undefined ? '—' : margin + '%'}</Type>
          <Type style={ui.caption}>Net profit margin</Type>
        </View>
        <View style={styles.marginTrack} accessibilityLabel={margin === undefined ? 'Net margin unavailable' : `Net margin ${margin} percent`}>
          <View style={{ width: `${Math.max(0, Math.min(100, margin ?? 0))}%`, backgroundColor: colors.purple, height: '100%' }} />
        </View>
        <View style={{ gap: 9 }}>
          <Breakdown label="Revenue" value={values.revenue} />
          <Breakdown label="Expenses" value={values.expenses} />
          <View style={{ height: 1, backgroundColor: colors.grid }} />
          <Breakdown label="Net profit" value={values.profit} bold />
        </View>
      </View>
    </View>
    <View style={[ui.panel, { overflow: 'hidden' }]}>
      <View style={[styles.panelHeading, { padding: 17 }]}>
        <View style={{ gap: 3 }}>
          <Type weight="bold" accessibilityRole="header" style={ui.section}>Transactions</Type>
          <Type style={ui.caption}>{selected.length} {selected.length === 1 ? 'transaction' : 'transactions'} in this period</Type>
        </View>
      </View>
      <View style={styles.transactionHead}>
        <Type weight="bold" style={[styles.columnLabel, { flex: 2 }]}>DESCRIPTION</Type>
        {!stacked && <Type weight="bold" style={[styles.columnLabel, { flex: 1.3 }]}>VEHICLE</Type>}
        {!stacked && <Type weight="bold" style={[styles.columnLabel, { flex: 1 }]}>DATE &amp; TIME</Type>}
        <Type weight="bold" style={[styles.columnLabel, { minWidth: 92, textAlign: 'right' }]}>AMOUNT</Type>
      </View>
      {selected.slice(0, limit).map(entry => {
        const car = data.vehicles.find(item => item.id === entry.vehicleId);
        const expense = entry.kind === 'expense';
        const entryTime = transactionTimeLabel(entry.time);
        const entryDate = formatDate(entry.date, { month: 'short', day: 'numeric', year: 'numeric' });
        return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`Edit ${entry.description}, ${currency(entry.cents)}, ${entryDate}, ${entryTime}`}
          onPress={() => setEditor(entry)} style={({ hovered, pressed }: Interaction) => [styles.transaction, (hovered || pressed) && { backgroundColor: colors.background }]}>
          <View style={[ui.row, { flex: 2, gap: 8, minWidth: 0 }]}>
            <View style={[styles.transactionIcon, { backgroundColor: expense ? '#FFF1DA' : '#E4F5ED' }]}>
              <Icon name={expense ? 'downRight' : 'upRight'} size={16} color={expense ? '#8B560B' : '#167053'} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Type weight="bold" numberOfLines={1}>{entry.description}</Type>
              {stacked && <>
                <Type style={ui.caption} numberOfLines={1}>{car?.name}</Type>
                <Type style={ui.caption}>{entryDate} · {entryTime}</Type>
              </>}
            </View>
          </View>
          {!stacked && <Type style={[ui.caption, { flex: 1.3 }]} numberOfLines={1}>{car?.name} · {car?.plate}</Type>}
          {!stacked && <View style={{ flex: 1 }}>
            <Type style={ui.caption}>{entryDate}</Type>
            <Type style={ui.caption}>{entryTime}</Type>
          </View>}
          <Type weight="bold" style={{ minWidth: 92, textAlign: 'right', color: expense ? '#8B560B' : '#167053' }}>{expense ? '−' : '+'}{currency(entry.cents)}</Type>
        </Pressable>;
      })}
      {!selected.length && <View style={{ padding: 22, gap: 8, alignItems: 'center' }}>
        <Icon name="receipt" size={25} color={colors.purple} />
        <Type weight="bold">No transactions in this period</Type>
        <Type style={[ui.caption, { textAlign: 'center' }]}>{activeVehicles.length ? 'Add a transaction or choose another date or vehicle.' : 'Choose another date or vehicle to view past transactions.'}</Type>
      </View>}
      {selected.length > limit && <View style={{ padding: 10, alignItems: 'center' }}><Button label="Show more transactions" compact onPress={() => setLimit(limit + 12)} /></View>}
    </View>
    {showExport && <TransactionExport date={date} vehicle={vehicle} onClose={() => setShowExport(false)} />}
    {showDate && <DateEditor value={date} onSelect={setNewDate} onClose={() => setShowDate(false)} />}
    {editor !== undefined && <TransactionEditor transaction={editor ?? undefined} vehicleId={vehicle} date={date} onClose={() => setEditor(undefined)} />}
  </Screen>;
}

function Key({ label, color }: { label: string; color: string }) {
  return <View style={[ui.row, { gap: 5 }]}><View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: color }} /><Type style={ui.caption}>{label}</Type></View>;
}

function Breakdown({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return <View style={[ui.row, { justifyContent: 'space-between', gap: 5 }]}><Type style={bold ? undefined : ui.caption} weight={bold ? 'bold' : 'regular'}>{label}</Type>
    <Type weight="bold" style={{ color: bold && value < 0 ? colors.danger : colors.ink }}>{currency(value)}</Type></View>;
}

function Chart({ period, start, end, entries }: { period: Period; start: string; end: string; entries: Transaction[] }) {
  const { width } = useWindowDimensions();
  const dayCount = daysBetween(start, end) + 1;
  const stride = Math.ceil(dayCount / 7);
  const groups = period === 'Yearly'
    ? Array.from({ length: 12 }, (_, index) => {
      const from = addMonths(start, index);
      return { from, to: addDays(addMonths(from, 1), -1), label: formatDate(from, { month: 'short' }) };
    })
    : period === 'Monthly'
      ? Array.from({ length: Math.ceil(dayCount / stride) }, (_, index) => {
        const from = addDays(start, index * stride);
        const to = addDays(start, Math.min(index * stride + stride - 1, dayCount - 1));
        return { from, to, label: stride === 1 ? from.slice(-2) : Number(from.slice(-2)) + '–' + Number(to.slice(-2)) };
      })
      : [{ from: start, to: end, label: formatDate(start, { month: 'short', day: 'numeric' }) }];
  const data = groups.map(group => ({ ...group, ...totals(entries.filter(entry => entry.date >= group.from && entry.date <= group.to)) }));
  const max = Math.max(0, ...data.map(group => Math.max(group.revenue, group.expenses)));
  const stepBase = max ? 10 ** Math.floor(Math.log10(max / 4)) : 100;
  const top = max ? Math.ceil(max / (stepBase * 4)) * stepBase * 4 : 400;
  const height = 136;
  return <View accessibilityLabel="Revenue and expenses by period" style={{ flexDirection: 'row', gap: 8 }}>
    <View style={{ width: 57, height: height + 9, justifyContent: 'space-between' }}>
      {[1, 0.75, 0.5, 0.25, 0].map(ratio => <Type key={ratio} style={[ui.caption, { fontSize: 10, textAlign: 'right' }]}>
        {ratio ? Intl.NumberFormat('en-PH', { notation: 'compact', style: 'currency', currency: 'PHP', maximumFractionDigits: 1 }).format(top * ratio / 100) : '₱0'}
      </Type>)}
    </View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 6, height, left: 0, right: 0, justifyContent: 'space-between' }}>
        {[0, 1, 2, 3, 4].map(index => <View key={index} style={{ height: 1, backgroundColor: colors.grid }} />)}
      </View>
      <View style={{ flexDirection: 'row', minHeight: height + 25, paddingTop: 6 }}>
        {data.map(({ label, revenue, expenses }, index) => <View accessible key={label}
          accessibilityLabel={`${label}: revenue ${currency(revenue)}, expenses ${currency(expenses)}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View style={{ height, width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: period === 'Yearly' ? 2 : 4 }}>
            <View style={[styles.bar, { width: '24%', maxWidth: 27, height: revenue / top * height, backgroundColor: colors.purple }]} />
            <View style={[styles.bar, { width: '24%', maxWidth: 27, height: expenses / top * height, backgroundColor: expenseColor }]} />
          </View>
          <Type numberOfLines={1} style={[ui.caption, { fontSize: 10 }]}>{period !== 'Yearly' || width >= 840 || index % 2 === 0 ? label : ''}</Type>
        </View>)}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  chartCard: { padding: 17, gap: 15 },
  panelHeading: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  marginTrack: { height: 8, borderRadius: 5, backgroundColor: '#EEE8F8', overflow: 'hidden' },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  transactionHead: { minHeight: 37, backgroundColor: '#FAF8FD', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.grid, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 12 },
  columnLabel: { fontSize: 10, color: colors.muted, letterSpacing: 0.7 },
  transaction: { minHeight: 52, borderBottomWidth: 1, borderColor: colors.grid, paddingHorizontal: 17, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
  transactionIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
