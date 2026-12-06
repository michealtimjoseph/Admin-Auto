import { useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { CalendarDateButton, CalendarPicker } from './calendar-picker';
import { availableOn, conflictingEntry, entryAt, formatDate, isDate, newId, parseCents, todayKey, type BlockStatus, type ScheduleEntry, type Transaction, type Vehicle } from './model';
import { discardPhoto, storePhoto, photoUri } from './photo-files';
import { pickPhoto } from './photo-gallery';
import { currentTransactionTime, parseTransactionTime } from './transactions';
import { VehiclePhoto } from './vehicle-photo';
import { Button, Feedback, Field, OptionList, Segmented, Sheet, StatusTag, statusInfo, Type, ui, type Option } from './ui';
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
  const [date, setDate] = useState(value);
  const [error, setError] = useState('');

  function choose(key: string) { onSelect(key); onClose(); }

  return <Sheet title="Go to date" onClose={onClose} footer={<>
    <Button label="Today" kind="ghost" onPress={() => choose(todayKey())} />
    <Button label="Go to date" kind="primary" onPress={() => isDate(date.trim()) ? choose(date.trim()) : setError('Enter a valid date in YYYY-MM-DD format.')} />
  </>}>
    <CalendarPicker value={isDate(date) ? date : value} onSelect={key => { setDate(key); setError(''); }} />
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

export function RemoveVehicle({ onClose }: { onClose: () => void }) {
  const { activeVehicles } = useWorkspace();
  const [selected, setSelected] = useState('');
  const form = useSave(onClose);
  const vehicle = activeVehicles.find(item => item.id === selected);

  function confirm() {
    if (!vehicle) return;
    form.save(current => {
      if (current.schedule.some(entry => entry.vehicleId === vehicle.id && entry.status === 'rented' && entry.end >= todayKey())) {
        throw new InputError('Resolve this vehicle’s current or upcoming rentals in Schedule before removing it.');
      }
      return {
        ...current,
        vehicles: current.vehicles.map(item => item.id === vehicle.id ? { ...item, archived: true } : item),
      };
    });
  }

  return <Sheet title="Remove vehicle" onClose={() => { if (!form.busy) onClose(); }}
    subtitle="Remove a vehicle from the active fleet. Its transactions stay in Financials."
    footer={<>
      <Button label="Cancel" onPress={onClose} disabled={form.busy} />
      <Button label={form.busy ? 'Removing…' : 'Confirm removal'} kind="danger" disabled={!vehicle || form.busy} onPress={confirm} />
    </>}>
    {form.busy && vehicle
      ? <Type>{vehicle.name} · {vehicle.plate}</Type>
      : <OptionList options={optionsFor(activeVehicles)} value={selected} onSelect={id => { setSelected(id); form.setError(''); }} />}
    <Feedback error={form.error} />
  </Sheet>;
}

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
  const previewUri = photoDraft === undefined ? photoUri(vehicle?.photo) : photoDraft ?? undefined;
  const form = useSave(onClose);
  const entry = vehicle ? entryAt(data.schedule, vehicle.id, date) : undefined;

  async function choosePhoto() {
    const request = ++pickRequest.current;
    // Some browsers do not report when their file chooser is dismissed.
    setPickingPhoto(Platform.OS !== 'web');
    setPhotoError('');
    setShowPhotoSettings(false);
    try {
      const result = await pickPhoto();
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
      const storedPhoto = photoDraft ? await storePhoto(photoDraft) : undefined;
      try {
        await update(current => {
          const normalize = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (vehicle && !current.vehicles.some(other => other.id === vehicle.id && !other.archived)) {
            throw new InputError('This vehicle has been removed from the fleet.');
          }
          if (current.vehicles.some(other => !other.archived && other.id !== item.id && normalize(other.plate) === normalize(item.plate))) {
            throw new InputError('A vehicle with that plate already exists.');
          }
          previousPhoto = current.vehicles.find(other => other.id === item.id)?.photo;
          const saved = { ...item, photo: photoDraft === undefined ? previousPhoto : storedPhoto };
          return { ...current, vehicles: vehicle ? current.vehicles.map(other => other.id === item.id ? saved : other) : [...current.vehicles, saved] };
        });
      } catch (error) {
        discardPhoto(storedPhoto);
        throw error;
      }

      if (photoDraft !== undefined) discardPhoto(previousPhoto);
    });
  }

  const busy = form.busy || pickingPhoto;

  return <Sheet title={vehicle ? 'Edit vehicle' : 'Add vehicle'} onClose={() => { if (!busy) onClose(); }}
    footer={<><Button label="Cancel" onPress={onClose} disabled={busy} /><Button label={form.busy ? 'Saving…' : 'Save vehicle'} kind="primary" onPress={submit} disabled={busy} /></>}>
    <View style={{ gap: 8 }}>
      <Type weight="bold" style={{ fontSize: 13 }}>Vehicle photo</Type>
      {previewUri && <VehiclePhoto uri={previewUri} label="Vehicle photo preview" />}
      <View style={ui.wrap}>
        <Button
          label={pickingPhoto ? 'Opening gallery…' : previewUri ? 'Change photo' : 'Choose from gallery'}
          icon="photo" disabled={busy} onPress={choosePhoto}
        />
        {previewUri && <Button label="Remove photo" disabled={busy} onPress={() => { setPhotoDraft(null); setPhotoError(''); setShowPhotoSettings(false); }} />}
        {showPhotoSettings && <Button label="Open Settings" disabled={busy} onPress={() => {
          Linking.openSettings().catch(() => setPhotoError('Open Settings manually and allow photo access for Auto Fleet.'));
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
  const { data, activeVehicles } = useWorkspace();
  const [vehicle, setVehicle] = useState(entry?.vehicleId ?? vehicleId ?? activeVehicles[0]?.id ?? '');
  const [status, setStatus] = useState<BlockStatus>(entry?.status ?? 'blocked');
  const [start, setStart] = useState(entry?.start ?? date);
  const [end, setEnd] = useState(entry?.end ?? date);
  const [pickingDate, setPickingDate] = useState<'start' | 'end'>();
  const [note, setNote] = useState(entry?.note ?? '');
  const [removing, setRemoving] = useState(false);
  const form = useSave(onClose);
  const occupied = data.schedule.filter(item => item.vehicleId === vehicle && item.id !== entry?.id)
    .sort((first, second) => first.start.localeCompare(second.start));
  const nextOccupied = occupied.find(item => item.end >= start);
  const crossesOccupied = !!nextOccupied && nextOccupied.start <= end;

  function unavailableDate(value: string) {
    const booked = occupied.find(item => item.start <= value && item.end >= value);
    if (booked) return { reason: booked.status, status: booked.status };
    if (pickingDate === 'end' && nextOccupied && value >= start && value >= nextOccupied.start) {
      return { reason: 'range crosses an unavailable date' };
    }
  }

  function chooseDate(value: string) {
    if (pickingDate === 'start') {
      setStart(value);
      if (end === start || end < value || occupied.some(item => item.start <= end && item.end >= value)) setEnd(value);
    } else {
      setEnd(value);
    }
    setPickingDate(undefined);
    form.setError('');
  }

  function submit() {
    const candidate = { id: entry?.id ?? newId(), vehicleId: vehicle, status, start, end, note: note.trim() };
    if (!candidate.vehicleId) { form.setError('Select a vehicle.'); return; }
    if (!isDate(candidate.start) || !isDate(candidate.end)) { form.setError('Choose a valid start and end date.'); return; }
    if (candidate.end < candidate.start) { form.setError('End date must be on or after the start date.'); return; }
    form.save(current => {
      if (!current.vehicles.some(item => item.id === vehicle && !item.archived)) {
        throw new InputError('Choose a vehicle from the active fleet.');
      }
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
      <Button label={form.busy ? 'Saving…' : 'Save schedule'} kind="primary" onPress={submit} disabled={form.busy || crossesOccupied} />
    </>}>
    <InlineSelect label="Vehicle" options={optionsFor(activeVehicles)} value={vehicle} onSelect={id => { setVehicle(id); form.setError(''); }} />
    <View style={{ gap: 6, alignItems: 'flex-start' }}>
      <Type weight="bold" style={{ fontSize: 13 }}>Status</Type>
      <Segmented options={blockLabels} value={statusInfo[status].label as typeof blockLabels[number]} onChange={label => setStatus(statusByLabel[label])} />
    </View>
    <View style={{ gap: 9 }}>
      <View style={[ui.row, { gap: 8 }]}>
        <CalendarDateButton label="Start date" date={start} expanded={pickingDate === 'start'}
          onPress={() => setPickingDate(pickingDate === 'start' ? undefined : 'start')} />
        <CalendarDateButton label="End date" date={end} expanded={pickingDate === 'end'}
          onPress={() => setPickingDate(pickingDate === 'end' ? undefined : 'end')} />
      </View>
      {crossesOccupied && <Feedback error="This range includes unavailable dates. Choose different dates." />}
      {pickingDate && <View style={[ui.panel, { padding: 9, gap: 8 }]}>
        <Type accessibilityRole="header" weight="bold" style={{ fontSize: 13 }}>{pickingDate === 'start' ? 'Choose start date' : 'Choose end date'}</Type>
        <View style={ui.wrap}>
          {blockLabels.map(label => <StatusTag key={label} value={statusByLabel[label]} />)}
        </View>
        <CalendarPicker key={pickingDate} value={pickingDate === 'start' ? start : end}
          minimum={pickingDate === 'end' ? start : undefined} range={{ start, end }} unavailable={unavailableDate} onSelect={chooseDate} />
        {pickingDate === 'end' && nextOccupied && <Type style={ui.caption}>
          Choose an end date before the next unavailable date.
        </Type>}
      </View>}
    </View>
    <Field label="Reference or note" placeholder="e.g. Brake service or renter name" value={note} onChangeText={setNote} maxLength={90} />
    {removing && <Type style={ui.caption}>Removing this entry releases its full date range.</Type>}
    <Feedback error={form.error} />
  </Sheet>;
}

export function TransactionEditor({ transaction, vehicleId, date, onClose }: { transaction?: Transaction; vehicleId: string; date: string; onClose: () => void }) {
  const { data } = useWorkspace();
  const [kind, setKind] = useState<'Revenue' | 'Expense'>(transaction?.kind === 'expense' ? 'Expense' : 'Revenue');
  const vehicles = data.vehicles.filter(item => !item.archived || item.id === transaction?.vehicleId);
  const [vehicle, setVehicle] = useState(transaction?.vehicleId ?? vehicles.find(item => item.id === vehicleId)?.id ?? vehicles[0]?.id ?? '');
  const [day, setDay] = useState(transaction?.date ?? date);
  const [time, setTime] = useState(() => transaction ? transaction.time ?? '' : currentTransactionTime());
  const [pickingDate, setPickingDate] = useState(false);
  const [amount, setAmount] = useState(transaction ? (transaction.cents / 100).toFixed(2) : '');
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [removing, setRemoving] = useState(false);
  const form = useSave(onClose);

  function submit() {
    const cents = parseCents(amount);
    const normalizedTime = parseTransactionTime(time);
    if (!vehicle || !isDate(day) || !cents || !description.trim()) {
      form.setError('Select a vehicle and enter a valid date, positive amount, and description.');
      return;
    }
    if ((!transaction || time.trim()) && !normalizedTime) {
      form.setError('Enter a valid 24-hour time, such as 14:30.');
      return;
    }
    const candidate: Transaction = {
      id: transaction?.id ?? newId(), vehicleId: vehicle, kind: kind === 'Revenue' ? 'revenue' : 'expense',
      date: day, time: normalizedTime, cents, description: description.trim(),
    };
    form.save(current => {
      if (!current.vehicles.some(item => item.id === vehicle && (!item.archived || item.id === transaction?.vehicleId))) {
        throw new InputError('Choose a vehicle from the active fleet.');
      }
      return { ...current, transactions: [...current.transactions.filter(item => item.id !== candidate.id), candidate] };
    });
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
    <InlineSelect label="Vehicle" options={optionsFor(vehicles)} value={vehicle} onSelect={setVehicle} />
    <View style={[ui.row, { alignItems: 'flex-start', gap: 8 }]}>
      <Field label="Amount (PHP)" placeholder="0.00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} maxLength={12} />
      <CalendarDateButton label="Date" date={day} expanded={pickingDate} onPress={() => setPickingDate(!pickingDate)} />
    </View>
    {pickingDate && <View style={[ui.panel, { padding: 9, gap: 8 }]}>
      <Type accessibilityRole="header" weight="bold" style={{ fontSize: 13 }}>Choose transaction date</Type>
      <CalendarPicker value={day} onSelect={value => { setDay(value); setPickingDate(false); form.setError(''); }} />
    </View>}
    <Field label="Time (Manila, 24-hour)" placeholder="HH:MM" value={time} onChangeText={setTime} maxLength={5} autoCorrect={false} />
    <Field label="Description" placeholder="e.g. Rental payment or fuel" value={description} onChangeText={setDescription} maxLength={90} />
    <Feedback error={form.error} />
  </Sheet>;
}
