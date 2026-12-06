import { useRef, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';

import { addDays, addMonths, availableOn, conflictingEntry, daysBetween, entryAt, formatDate, isDate, monthStart, newId, parseCents, todayKey, weekStart, type BlockStatus, type ScheduleEntry, type Transaction, type Vehicle } from './model';
import { discardVehiclePhoto, storeVehiclePhoto, vehiclePhotoUri } from './photo-files';
import { pickVehiclePhoto } from './photo-gallery';
import { VehiclePhoto } from './vehicle-photo';
import { Button, colors, type Interaction, Feedback, Field, IconButton, OptionList, Segmented, Sheet, statusInfo, Type, ui, type Option } from './ui';
import { useWorkspace } from './workspace';

function useSave(onClose: () => void) {
  const { update } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
      onClose();
    } catch (failure) {
      setError(failure instanceof InputError ? failure.message : 'Could not save the change. Please try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const save = (change: Parameters<typeof update>[0]) => run(() => update(change));
  return { busy, error, setError, save, run };
}

class InputError extends Error {}

export function DateEditor({ value, onSelect, onClose }: { value: string; onSelect: (date: string) => void; onClose: () => void }) {
  const [month, setMonth] = useState(monthStart(value));
  const [date, setDate] = useState(value);
  const [error, setError] = useState('');
  const first = weekStart(month);
  const last = addDays(addMonths(month, 1), -1);
  const numberOfWeeks = Math.ceil((daysBetween(first, last) + 1) / 7);

  function choose(key: string) { onSelect(key); onClose(); }

  return <Sheet title="Go to date" onClose={onClose} footer={<>
    <Button label="Today" kind="ghost" onPress={() => choose(todayKey())} />
    <Button label="Go to date" kind="primary" onPress={() => isDate(date.trim()) ? choose(date.trim()) : setError('Enter a valid date in YYYY-MM-DD format.')} />
  </>}>
    <View style={[ui.row, { justifyContent: 'space-between' }]}>
      <IconButton icon="left" label="Previous calendar month" onPress={() => { if (month > '1900-01-01') setMonth(addMonths(month, -1)); }} />
      <Type weight="bold">{formatDate(month, { month: 'long', year: 'numeric' })}</Type>
      <IconButton icon="right" label="Next calendar month" onPress={() => { if (month < '9998-12-01') setMonth(addMonths(month, 1)); }} />
    </View>
    <View style={{ gap: 4 }}>
      <View style={ui.row}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(label => <Type key={label} weight="bold" style={[ui.caption, { flex: 1, textAlign: 'center' }]}>{label}</Type>)}
      </View>
      {Array.from({ length: numberOfWeeks }, (_, row) => <View key={row} style={ui.row}>
        {Array.from({ length: 7 }, (_, index) => {
          const key = addDays(first, row * 7 + index);
          const selected = date === key;
          return <Pressable key={key} disabled={!isDate(key)} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={key}
            style={({ hovered }: Interaction) => ({ flex: 1, minHeight: 38, justifyContent: 'center', alignItems: 'center', borderRadius: 7,
              backgroundColor: selected ? colors.purple : hovered ? colors.lavender : colors.white })}
            onPress={() => { setDate(key); setError(''); }}>
            <Type weight="bold" style={{ color: selected ? colors.white : key.slice(0, 7) === month.slice(0, 7) ? colors.ink : colors.subtle }}>{Number(key.slice(-2))}</Type>
          </Pressable>;
        })}
      </View>)}
    </View>
    <Field label="Date" placeholder="YYYY-MM-DD" autoCorrect={false} maxLength={10} value={date} onChangeText={setDate} />
    <Feedback error={error} />
  </Sheet>;
}

function InlineSelect({ label, options, value, onSelect }: { label: string; options: Option[]; value: string; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.id === value);
  return <View style={{ gap: 6, alignItems: 'stretch' }}>
    <Type weight="bold" style={{ fontSize: 13 }}>{label}</Type>
    <Button label={selected?.label ?? 'Select ' + label.toLowerCase()} endIcon="down" onPress={() => setOpen(!open)} style={{ justifyContent: 'space-between' }} />
    {open && <OptionList options={options} value={value} onSelect={id => { onSelect(id); setOpen(false); }} />}
  </View>;
}

const optionsFor = (vehicles: Vehicle[]): Option[] => vehicles.map(item => ({ id: item.id, label: item.name + ' · ' + item.plate }));

export function VehicleEditor({ vehicle, date, onClose, onSchedule }: { vehicle: Vehicle | null; date: string; onClose: () => void; onSchedule?: (vehicle: Vehicle) => void }) {
  const { data, update } = useWorkspace();
  const [name, setName] = useState(vehicle?.name ?? '');
  const [plate, setPlate] = useState(vehicle?.plate ?? '');
  const [category, setCategory] = useState(vehicle?.category ?? 'Sedan');
  const [release, setRelease] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<string | null>();
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const pickRequest = useRef(0);
  const [photoError, setPhotoError] = useState('');
  const [showPhotoSettings, setShowPhotoSettings] = useState(false);
  const photoUri = photoDraft === undefined ? vehiclePhotoUri(vehicle?.photo) : photoDraft ?? undefined;
  const form = useSave(onClose);
  const entry = vehicle ? entryAt(data.schedule, vehicle.id, date) : undefined;

  async function choosePhoto() {
    const request = ++pickRequest.current;
    // Some browsers do not report when their file chooser is dismissed.
    setPickingPhoto(Platform.OS !== 'web');
    setPhotoError('');
    setShowPhotoSettings(false);
    try {
      const result = await pickVehiclePhoto();
      if (pickRequest.current !== request) return;
      if (result && 'denied' in result) {
        setPhotoError(result.canAskAgain ? 'Allow photo access to choose a vehicle photo.' : 'Allow photo access in Settings to choose a vehicle photo.');
        setShowPhotoSettings(!result.canAskAgain);
      } else if (result) {
        setPhotoDraft(result.uri);
      }
    } catch {
      if (pickRequest.current === request) setPhotoError('Could not open or read that photo. Try selecting another image.');
    } finally {
      if (pickRequest.current === request) setPickingPhoto(false);
    }
  }

  function submit() {
    if (!name.trim() || !plate.trim() || !category.trim()) {
      form.setError('Enter a vehicle name, plate, and category.');
      return;
    }
    const item = { id: vehicle?.id ?? newId(), name: name.trim(), plate: plate.trim().replace(/\s+/g, ' ').toUpperCase(), category: category.trim() };
    form.run(async () => {
      let previousPhoto: string | undefined;
      const storedPhoto = photoDraft ? await storeVehiclePhoto(photoDraft) : undefined;
      try {
        await update(current => {
          const normalize = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (current.vehicles.some(other => other.id !== item.id && normalize(other.plate) === normalize(item.plate))) {
            throw new InputError('A vehicle with that plate already exists.');
          }
          previousPhoto = current.vehicles.find(other => other.id === item.id)?.photo;
          const saved = { ...item, photo: photoDraft === undefined ? previousPhoto : storedPhoto };
          return { ...current, vehicles: vehicle ? current.vehicles.map(other => other.id === item.id ? saved : other) : [...current.vehicles, saved] };
        });
      } catch (error) {
        discardVehiclePhoto(storedPhoto);
        throw error;
      }

      if (photoDraft !== undefined) discardVehiclePhoto(previousPhoto);
    });
  }

  const busy = form.busy || pickingPhoto;

  return <Sheet title={vehicle ? 'Edit vehicle' : 'Add vehicle'} onClose={() => { if (!busy) onClose(); }}
    footer={<><Button label="Cancel" onPress={onClose} disabled={busy} /><Button label={form.busy ? 'Saving…' : 'Save vehicle'} kind="primary" onPress={submit} disabled={busy} /></>}>
    <View style={{ gap: 8 }}>
      <Type weight="bold" style={{ fontSize: 13 }}>Vehicle photo</Type>
      {photoUri && <VehiclePhoto uri={photoUri} label="Vehicle photo preview" />}
      <View style={ui.wrap}>
        <Button
          label={pickingPhoto ? 'Opening gallery…' : photoUri ? 'Change photo' : 'Choose from gallery'}
          icon="photo" disabled={busy} onPress={choosePhoto}
        />
        {photoUri && <Button label="Remove photo" disabled={busy} onPress={() => { setPhotoDraft(null); setPhotoError(''); setShowPhotoSettings(false); }} />}
        {showPhotoSettings && <Button label="Open Settings" disabled={busy} onPress={() => {
          Linking.openSettings().catch(() => setPhotoError('Open Settings manually and allow photo access for Ivory Fleet.'));
        }} />}
      </View>
      <Feedback error={photoError} />
    </View>
    <Field label="Vehicle name" placeholder="e.g. Toyota Vios" value={name} onChangeText={setName} maxLength={55} />
    <View style={ui.wrap}>
      <Field label="Plate number" placeholder="e.g. NCA 4821" value={plate} onChangeText={setPlate} autoCapitalize="characters" maxLength={18} />
      <Field label="Category" placeholder="e.g. Sedan" value={category} onChangeText={setCategory} maxLength={30} />
    </View>
    {vehicle && <View style={{ gap: 8 }}>
      <Type weight="bold" style={{ fontSize: 13 }}>{formatDate(date, { month: 'short', day: 'numeric' })} status</Type>
      <View style={ui.wrap}>
        <Type weight="bold" style={{ color: statusInfo[entry?.status ?? 'available'].color }}>{statusInfo[entry?.status ?? 'available'].label}</Type>
        {onSchedule && <Button label="Update status" icon="edit" compact onPress={() => onSchedule(vehicle)} disabled={busy} />}
        {entry && <Button label={release ? 'Confirm available' : 'Mark available'} kind={release ? 'danger' : 'outline'} compact disabled={busy}
          onPress={() => {
            if (!release) { setRelease(true); return; }
            form.save(current => ({ ...current, schedule: availableOn(current.schedule, vehicle.id, date) }));
          }} />}
      </View>
      {release && <Type style={ui.caption}>Release this date only. Other dates in the entry stay scheduled.</Type>}
    </View>}
    <Feedback error={form.error} />
  </Sheet>;
}

const blockLabels = ['Blocked', 'Rented', 'Maintenance'] as const;
const statusByLabel = { Blocked: 'blocked', Rented: 'rented', Maintenance: 'maintenance' } as const;

export function ScheduleEditor({ date, vehicleId, entry, onClose }: { date: string; vehicleId?: string; entry?: ScheduleEntry; onClose: () => void }) {
  const { data } = useWorkspace();
  const [vehicle, setVehicle] = useState(entry?.vehicleId ?? vehicleId ?? data.vehicles[0]?.id ?? '');
  const [status, setStatus] = useState<BlockStatus>(entry?.status ?? 'blocked');
  const [start, setStart] = useState(entry?.start ?? date);
  const [end, setEnd] = useState(entry?.end ?? date);
  const [note, setNote] = useState(entry?.note ?? '');
  const [removing, setRemoving] = useState(false);
  const form = useSave(onClose);

  function submit() {
    const candidate = { id: entry?.id ?? newId(), vehicleId: vehicle, status, start: start.trim(), end: end.trim(), note: note.trim() };
    if (!candidate.vehicleId) { form.setError('Select a vehicle.'); return; }
    if (!isDate(candidate.start) || !isDate(candidate.end)) { form.setError('Use valid dates in YYYY-MM-DD format.'); return; }
    if (candidate.end < candidate.start) { form.setError('End date must be on or after the start date.'); return; }
    form.save(current => {
      const overlap = conflictingEntry(current.schedule, candidate);
      if (overlap) throw new InputError(`This vehicle is already marked ${overlap.status} from ${overlap.start} through ${overlap.end}.`);
      return { ...current, schedule: [...current.schedule.filter(item => item.id !== candidate.id), candidate] };
    });
  }

  return <Sheet title={entry ? 'Edit schedule entry' : 'Block dates'} subtitle="Choose a status and the dates it applies to." onClose={onClose}
    footer={<>
      {entry && <Button label={removing ? 'Confirm removal' : 'Remove entry'} kind="danger" disabled={form.busy} onPress={() => {
        if (!removing) { setRemoving(true); return; }
        form.save(current => ({ ...current, schedule: current.schedule.filter(item => item.id !== entry.id) }));
      }} />}
      <Button label="Cancel" onPress={onClose} disabled={form.busy} />
      <Button label={form.busy ? 'Saving…' : 'Save schedule'} kind="primary" onPress={submit} disabled={form.busy} />
    </>}>
    <InlineSelect label="Vehicle" options={optionsFor(data.vehicles)} value={vehicle} onSelect={setVehicle} />
    <View style={{ gap: 6, alignItems: 'flex-start' }}>
      <Type weight="bold" style={{ fontSize: 13 }}>Status</Type>
      <Segmented options={blockLabels} value={statusInfo[status].label as typeof blockLabels[number]} onChange={label => setStatus(statusByLabel[label])} />
    </View>
    <View style={ui.wrap}>
      <Field label="Start date" placeholder="YYYY-MM-DD" maxLength={10} value={start} onChangeText={value => { setStart(value); if (end === start) setEnd(value); }} />
      <Field label="End date (inclusive)" placeholder="YYYY-MM-DD" maxLength={10} value={end} onChangeText={setEnd} />
    </View>
    <Field label="Reference or note" placeholder="e.g. Brake service or renter name" value={note} onChangeText={setNote} maxLength={90} />
    {removing && <Type style={ui.caption}>Removing this entry releases its full date range.</Type>}
    <Feedback error={form.error} />
  </Sheet>;
}

export function TransactionEditor({ transaction, vehicleId, date, onClose }: { transaction?: Transaction; vehicleId: string; date: string; onClose: () => void }) {
  const { data } = useWorkspace();
  const [kind, setKind] = useState<'Revenue' | 'Expense'>(transaction?.kind === 'expense' ? 'Expense' : 'Revenue');
  const [vehicle, setVehicle] = useState(transaction?.vehicleId ?? (vehicleId === 'all' ? data.vehicles[0]?.id ?? '' : vehicleId));
  const [day, setDay] = useState(transaction?.date ?? date);
  const [amount, setAmount] = useState(transaction ? (transaction.cents / 100).toFixed(2) : '');
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [removing, setRemoving] = useState(false);
  const form = useSave(onClose);

  function submit() {
    const cents = parseCents(amount);
    if (!vehicle || !isDate(day.trim()) || !cents || !description.trim()) {
      form.setError('Select a vehicle and enter a valid date, positive amount, and description.');
      return;
    }
    const candidate: Transaction = {
      id: transaction?.id ?? newId(), vehicleId: vehicle, kind: kind === 'Revenue' ? 'revenue' : 'expense',
      date: day.trim(), cents, description: description.trim(),
    };
    form.save(current => ({ ...current, transactions: [...current.transactions.filter(item => item.id !== candidate.id), candidate] }));
  }

  return <Sheet title={transaction ? 'Edit transaction' : 'Add transaction'} onClose={onClose}
    footer={<>
      {transaction && <Button label={removing ? 'Confirm removal' : 'Remove'} disabled={form.busy} kind="danger" onPress={() => {
        if (!removing) { setRemoving(true); return; }
        form.save(current => ({ ...current, transactions: current.transactions.filter(item => item.id !== transaction.id) }));
      }} />}
      <Button label="Cancel" disabled={form.busy} onPress={onClose} />
      <Button label={form.busy ? 'Saving…' : 'Save transaction'} disabled={form.busy} kind="primary" onPress={submit} />
    </>}>
    <View style={{ alignSelf: 'flex-start' }}><Segmented options={['Revenue', 'Expense']} value={kind} onChange={setKind} /></View>
    <InlineSelect label="Vehicle" options={optionsFor(data.vehicles)} value={vehicle} onSelect={setVehicle} />
    <View style={ui.wrap}>
      <Field label="Amount (PHP)" placeholder="0.00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} maxLength={12} />
      <Field label="Date" placeholder="YYYY-MM-DD" value={day} onChangeText={setDay} maxLength={10} />
    </View>
    <Field label="Description" placeholder="e.g. Rental payment or fuel" value={description} onChangeText={setDescription} maxLength={90} />
    <Feedback error={form.error} />
  </Sheet>;
}
