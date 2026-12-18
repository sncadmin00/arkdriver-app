// "My stats": loads, miles and (owner/lease only) pay for a chosen period, from
// the driver's finished-load history. Cancelled/voided loads are not counted.
// A load belongs to the day it was delivered (deliveredAt, else the appointment date).
import type { Load } from '@/types';

export type Totals = { loads: number; miles: number; pay: number | null };
export type Preset = 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'ytd' | 'custom';
export type Range = { from: string; to: string }; // inclusive, YYYY-MM-DD
export type Row = Totals & { key: string };

const DEAD = /void|cancel/i;
const pad = (n: number) => String(n).padStart(2, '0');

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Monday of the week containing `iso`.
export function weekStart(iso: string): string {
  const day = (parse(iso).getUTCDay() + 6) % 7;
  return addDays(iso, -day);
}

export function loadDay(l: Load): string | null {
  const s = String(l.deliveredAt ?? l.deliverAt ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

export function rangeFor(
  preset: Preset,
  now: Date,
  custom?: { fromWeek: string; toWeek: string },
): Range {
  const today = isoDay(now);
  const y = now.getFullYear();
  const m = now.getMonth();
  const monthRange = (offset: number): Range => {
    const first = new Date(y, m + offset, 1);
    const last = new Date(y, m + offset + 1, 0);
    return { from: isoDay(first), to: isoDay(last) };
  };
  switch (preset) {
    case 'thisWeek': {
      const from = weekStart(today);
      return { from, to: addDays(from, 6) };
    }
    case 'lastWeek': {
      const from = addDays(weekStart(today), -7);
      return { from, to: addDays(from, 6) };
    }
    case 'thisMonth':
      return monthRange(0);
    case 'lastMonth':
      return monthRange(-1);
    case 'ytd':
      return { from: `${y}-01-01`, to: today };
    default: {
      const a = weekStart(custom?.fromWeek ?? today);
      const b = weekStart(custom?.toWeek ?? today);
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      return { from: lo, to: addDays(hi, 6) };
    }
  }
}

function counted(loads: Load[], r: Range): { l: Load; day: string }[] {
  const out: { l: Load; day: string }[] = [];
  for (const l of loads) {
    if (DEAD.test(String(l.status ?? ''))) continue;
    const day = loadDay(l);
    if (day && day >= r.from && day <= r.to) out.push({ l, day });
  }
  return out;
}

function sum(items: { l: Load }[]): Totals {
  let miles = 0;
  let pay = 0;
  let hasPay = false;
  for (const { l } of items) {
    miles += typeof l.miles === 'number' ? l.miles : 0;
    if (typeof l.driverPay === 'number') {
      hasPay = true;
      pay += l.driverPay;
    }
  }
  return { loads: items.length, miles, pay: hasPay ? pay : null };
}

export function statsInRange(loads: Load[], r: Range): Totals {
  return sum(counted(loads, r));
}

// Per-week (key = Monday) or per-month (key = YYYY-MM) rows, newest first,
// only periods that have at least one load.
export function breakdown(loads: Load[], r: Range, by: 'week' | 'month'): Row[] {
  const groups = new Map<string, { l: Load }[]>();
  for (const it of counted(loads, r)) {
    const key = by === 'week' ? weekStart(it.day) : it.day.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(it);
  }
  return [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
    .map(([key, items]) => ({ key, ...sum(items) }));
}
