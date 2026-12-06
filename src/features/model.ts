export type Vehicle = { id: string; name: string; plate: string; category: string; photo?: string; archived?: boolean };
export type BlockStatus = 'rented' | 'maintenance' | 'blocked';
export type Status = 'available' | BlockStatus;
export type ScheduleEntry = { id: string; vehicleId: string; status: BlockStatus; start: string; end: string; note: string };
export type Transaction = { id: string; vehicleId: string; kind: 'revenue' | 'expense'; date: string; time?: string; cents: number; description: string };
export type AdminProfile = { name: string; photo?: string };
export type Workspace = {
  vehicles: Vehicle[];
  schedule: ScheduleEntry[];
  transactions: Transaction[];
  profile?: AdminProfile;
  bpiQr?: string;
};
export type Period = 'Daily' | 'Monthly' | 'Yearly';

export const emptyWorkspace: Workspace = { vehicles: [], schedule: [], transactions: [] };
export const zone = 'Asia/Manila';
const dayMs = 86_400_000;

export function todayKey() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return [values.year, values.month, values.day].join('-');
}

export const dateValue = (key: string) => new Date(key + 'T00:00:00Z');
const keyOf = (date: Date) => date.toISOString().slice(0, 10);

export function isDate(key: string) {
  const date = dateValue(key);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && key >= '1900-01-01' && key <= '9998-12-31'
    && Number.isFinite(date.getTime()) && keyOf(date) === key;
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(dateValue(key));
}

export const addDays = (key: string, amount: number) => keyOf(new Date(dateValue(key).getTime() + amount * dayMs));
export const daysBetween = (start: string, end: string) => Math.round((dateValue(end).getTime() - dateValue(start).getTime()) / dayMs);
export const weekStart = (key: string) => addDays(key, -((dateValue(key).getUTCDay() + 6) % 7));
export const monthStart = (key: string) => key.slice(0, 7) + '-01';

export function addMonths(key: string, amount: number) {
  const date = dateValue(monthStart(key));
  date.setUTCMonth(date.getUTCMonth() + amount);
  return keyOf(date);
}

export function dateRange(start: string, end: string) {
  if (start === end) return formatDate(start, { month: 'short', day: 'numeric', year: 'numeric' });
  const first = formatDate(start, { month: 'short', day: 'numeric', year: start.slice(0, 4) !== end.slice(0, 4) ? 'numeric' : undefined });
  const last = formatDate(end, { month: start.slice(0, 7) === end.slice(0, 7) ? undefined : 'short', day: 'numeric' });
  return first + ' – ' + last + ', ' + end.slice(0, 4);
}

export function periodBounds(key: string, period: Period) {
  if (period === 'Daily') return { start: key, end: key };
  if (period === 'Monthly') return { start: monthStart(key), end: addDays(addMonths(key, 1), -1) };
  return { start: key.slice(0, 4) + '-01-01', end: key.slice(0, 4) + '-12-31' };
}

export function entryAt(schedule: ScheduleEntry[], vehicleId: string, day: string) {
  return schedule.find(entry => entry.vehicleId === vehicleId && entry.start <= day && entry.end >= day);
}

export function conflictingEntry(schedule: ScheduleEntry[], candidate: ScheduleEntry) {
  return schedule.find(entry => entry.id !== candidate.id && entry.vehicleId === candidate.vehicleId
    && entry.start <= candidate.end && entry.end >= candidate.start);
}

export function availableOn(schedule: ScheduleEntry[], vehicleId: string, date: string) {
  return schedule.flatMap(entry => {
    if (entry.vehicleId !== vehicleId || entry.start > date || entry.end < date) return [entry];

    const remaining: ScheduleEntry[] = [];
    if (entry.start < date) remaining.push({ ...entry, end: addDays(date, -1) });
    if (entry.end > date) remaining.push({ ...entry, id: newId(), start: addDays(date, 1) });
    return remaining;
  });
}

export function totals(transactions: Transaction[]) {
  let revenue = 0;
  let expenses = 0;
  for (const entry of transactions) {
    if (entry.kind === 'revenue') revenue += entry.cents;
    else expenses += entry.cents;
  }
  return { revenue, expenses, profit: revenue - expenses };
}

export function parseCents(amount: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) return 0;
  const [whole, fraction = ''] = amount.trim().split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents <= 99_999_999_999 ? cents : 0;
}

export const currency = (cents: number) => new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
}).format(cents / 100);

export const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 11);

export function demoWorkspace(): Workspace {
  const today = todayKey();
  const week = weekStart(today);
  const vehicles = [
    { id: 'v1', name: 'Toyota Vios', plate: 'NCA 4821', category: 'Sedan' },
    { id: 'v2', name: 'Mitsubishi Mirage', plate: 'NBD 7392', category: 'Hatchback' },
    { id: 'v3', name: 'Toyota Innova', plate: 'NCE 5618', category: 'MPV' },
    { id: 'v4', name: 'Suzuki Ertiga', plate: 'NDA 2047', category: 'MPV' },
    { id: 'v5', name: 'Honda City', plate: 'NCB 9183', category: 'Sedan' },
    { id: 'v6', name: 'Toyota Fortuner', plate: 'NDF 6720', category: 'SUV' },
    { id: 'v7', name: 'Hyundai Accent', plate: 'NCH 3156', category: 'Sedan' },
    { id: 'v8', name: 'Toyota Wigo', plate: 'NDC 7504', category: 'Hatchback' },
  ];

  const blocks: [string, BlockStatus, number, number, string][] = [
    ['v1', 'rented', 0, 2, 'Rented · Santos'],
    ['v1', 'rented', 5, 7, 'Rented · Reyes'],
    ['v2', 'maintenance', 1, 3, 'Preventive maintenance'],
    ['v3', 'rented', 2, 6, 'Rented · Garcia'],
    ['v4', 'blocked', 4, 6, 'Reserved for operations'],
    ['v5', 'rented', 0, 1, 'Rented · Lim'],
    ['v5', 'rented', 3, 4, 'Rented · Cruz'],
    ['v6', 'maintenance', 4, 7, 'Brake service'],
    ['v7', 'rented', 1, 3, 'Rented · Mendoza'],
    ['v8', 'blocked', 0, 1, 'Registration renewal'],
  ];
  const schedule = blocks.map(([vehicleId, status, start, end, note], index) => ({
    id: 'block-' + index, vehicleId, status, note, start: addDays(week, start), end: addDays(week, end),
  }));
  const transactions: Transaction[] = Array.from({ length: 120 }, (_, index) => {
    const day = Math.floor(index / 2);
    const date = addDays(today, day < 7 ? -day : -6 - (day - 6) * 3);
    const expense = index % 3 === 1;
    const descriptions = expense ? ['Fuel and tolls', 'Preventive maintenance', 'Vehicle cleaning'] : ['Rental payment', 'Rental extension', 'Rental payment'];
    return {
      id: 'tx-' + index, vehicleId: vehicles[(index * 5) % vehicles.length].id, date,
      time: index % 5 ? `${String(8 + index % 10).padStart(2, '0')}:${String(index % 4 * 15).padStart(2, '0')}` : undefined,
      kind: expense ? 'expense' : 'revenue',
      cents: (expense ? 450 + ((index * 352) % 1950) : 2600 + ((index * 1278) % 6100)) * 100,
      description: descriptions[Math.floor(index / 3) % descriptions.length],
    };
  });
  return { vehicles, schedule, transactions };
}
