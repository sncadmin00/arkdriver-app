import type { Load } from '@/types';

// Case, dashes, spaces and punctuation do not matter: "1002", "po 1002",
// "PO1002" and "PO-1002" all find the same PO.
const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Text a driver can search a load by: PO / reference, load id, broker, cities.
function textFields(l: Load): string[] {
  return [l.reference, l.id, l.brokerName, l.origin, l.destination].map(norm);
}

// driverPay is null for company drivers, so price search only ever matches
// owner-operators and lease operators.
function payFields(pay: unknown): string {
  if (typeof pay !== 'number' || !isFinite(pay)) return '';
  return [String(pay), pay.toFixed(2), pay.toLocaleString('en-US', { minimumFractionDigits: 2 })].join('\n');
}

export function matchesLoad(l: Load, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const nq = norm(q);
  if (nq && textFields(l).some((f) => f.includes(nq))) return true;
  const money = q.replace(/[$,\s]/g, '');
  return money.length > 0 && payFields(l.driverPay).includes(money);
}

export function hasPrice(loads: Load[] | undefined): boolean {
  return (loads ?? []).some((l) => typeof l.driverPay === 'number');
}
