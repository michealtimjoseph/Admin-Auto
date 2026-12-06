import { currency, dateRange, formatDate, totals, type Transaction, type Vehicle } from './model';
import { transactionTimeLabel } from './transactions';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function transactionReport({ start, end, scope, entries, vehicles }: {
  start: string;
  end: string;
  scope: string;
  entries: Transaction[];
  vehicles: Vehicle[];
}) {
  const fileName = `auto-fleet-transactions-${start}-to-${end}`;
  const values = totals(entries);
  const vehicleById = new Map(vehicles.map(vehicle => [vehicle.id, vehicle]));
  const rows = entries.map(entry => {
    const vehicle = vehicleById.get(entry.vehicleId);
    const date = formatDate(entry.date, { month: 'short', day: 'numeric', year: 'numeric' });
    const expense = entry.kind === 'expense';
    return `<tr>
      <td>${escapeHtml(date)}<span>${escapeHtml(transactionTimeLabel(entry.time))}</span></td>
      <td>${escapeHtml(vehicle?.name ?? 'Vehicle unavailable')}<span>${escapeHtml(vehicle?.plate ?? '')}</span></td>
      <td>${escapeHtml(entry.description)}<span>${expense ? 'Expense' : 'Revenue'}</span></td>
      <td class="amount">${expense ? '−' : '+'}${currency(entry.cents)}</td>
    </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${fileName}</title>
  <style>
    @page { size: A4; margin: 13mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #221b33; font: 10pt system-ui, sans-serif; }
    @media screen { body { max-width: 800px; margin: 30px auto; padding: 0 18px; } }
    header { padding-bottom: 16px; border-bottom: 2px solid #6944d5; }
    h1 { margin: 6px 0; font-size: 24pt; }
    p { margin: 4px 0; }
    .brand { color: #6944d5; font-weight: 700; font-size: 13pt; }
    .meta, td span { color: #5e556c; }
    .totals { display: table; width: 100%; margin: 18px 0; table-layout: fixed; }
    .totals div { display: table-cell; padding: 10px; border: 1px solid #ded5ee; }
    .totals strong { display: block; margin-top: 4px; font-size: 14pt; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th, td { padding: 8px 5px; border-bottom: 1px solid #e4ddec; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
    th { color: #4c3477; font-size: 9pt; }
    th:nth-child(1) { width: 22%; }
    th:nth-child(2) { width: 24%; }
    th:nth-child(4) { width: 19%; }
    td span { display: block; margin-top: 3px; font-size: 9pt; }
    .amount { text-align: right; }
    td.amount { white-space: nowrap; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <header>
    <div class="brand">Auto Fleet</div>
    <h1>Transaction report</h1>
    <p>${escapeHtml(dateRange(start, end))} · ${escapeHtml(scope)}</p>
    <p class="meta">${entries.length} ${entries.length === 1 ? 'transaction' : 'transactions'} · Manila time · PHP</p>
  </header>
  <div class="totals">
    <div>Revenue<strong>${currency(values.revenue)}</strong></div>
    <div>Expenses<strong>${currency(values.expenses)}</strong></div>
    <div>Net profit<strong>${currency(values.profit)}</strong></div>
  </div>
  <table>
    <thead><tr><th>Date and time</th><th>Vehicle</th><th>Description</th><th class="amount">Amount</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="4">No transactions in this period.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

  return { html, fileName };
}
