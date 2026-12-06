import { useRef, useState } from 'react';
import { View } from 'react-native';

import { addDays, dateRange, periodBounds } from './model';
import { saveReport } from './save-report';
import { transactionReport } from './transaction-report';
import { transactionsInRange } from './transactions';
import { Button, Feedback, Segmented, Sheet, Type, ui } from './ui';
import { useWorkspace } from './workspace';

const ranges = ['7 days', 'Month'] as const;

export function TransactionExport({ date, vehicle, onClose }: { date: string; vehicle: string; onClose: () => void }) {
  const { data } = useWorkspace();
  const [range, setRange] = useState<(typeof ranges)[number]>('7 days');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const { start, end } = range === 'Month'
    ? periodBounds(date, 'Monthly')
    : { start: addDays(date, -6), end: date };
  const entries = transactionsInRange(data.transactions, start, end, vehicle);
  const car = data.vehicles.find(item => item.id === vehicle);
  const scope = car ? `${car.name} · ${car.plate}` : 'All vehicles';

  async function exportReport() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await saveReport(transactionReport({ start, end, scope, entries, vehicles: data.vehicles }));
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not open the PDF export. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function close() {
    if (!pending.current) onClose();
  }

  return <Sheet title="Export transactions" subtitle="The report uses the date selected in Financials." onClose={close}
    footer={<>
      <Button label="Cancel" onPress={close} disabled={busy} />
      <Button label={busy ? 'Preparing PDF…' : 'Download PDF'} icon="download" kind="primary" onPress={exportReport} disabled={busy} />
    </>}>
    <View style={{ alignSelf: 'flex-start' }}><Segmented options={ranges} value={range} onChange={setRange} /></View>
    <View style={{ gap: 5 }}>
      <Type weight="bold" style={ui.section}>{dateRange(start, end)}</Type>
      <Type style={ui.muted}>{scope}</Type>
      <Type style={ui.caption}>{entries.length} {entries.length === 1 ? 'transaction' : 'transactions'}</Type>
    </View>
    <Feedback error={error} />
  </Sheet>;
}
