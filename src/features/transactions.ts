import { type Transaction, zone } from './model';

export function currentTransactionTime() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date());
}

export function parseTransactionTime(value: string) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value.trim());
  if (!match || Number(match[1]) > 23) return undefined;
  return match[1].padStart(2, '0') + ':' + match[2];
}

export function transactionTimeLabel(time?: string) {
  if (!time) return 'Time not recorded';
  const [hour, minute] = time.split(':');
  const hours = Number(hour);
  return `${hours % 12 || 12}:${minute} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function transactionsInRange(transactions: Transaction[], start: string, end: string, vehicle: string) {
  return transactions
    .filter(item => item.date >= start && item.date <= end && (vehicle === 'all' || item.vehicleId === vehicle))
    .sort((first, second) => second.date.localeCompare(first.date) || (second.time ?? '').localeCompare(first.time ?? ''));
}
