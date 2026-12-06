import { useLocalSearchParams } from 'expo-router';

import { Financials } from '@/features/financials';
import { isDate, todayKey } from '@/features/model';

export default function FinancialsRoute() {
  const { period, date } = useLocalSearchParams<{ period?: string; date?: string }>();
  const initialPeriod = period === 'daily' ? 'Daily' : 'Monthly';
  const initialDate = typeof date === 'string' && isDate(date) ? date : todayKey();
  return <Financials key={`${initialPeriod}:${initialDate}`} initialPeriod={initialPeriod} initialDate={initialDate} />;
}
