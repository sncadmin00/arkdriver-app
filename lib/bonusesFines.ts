// Bonuses & fines list: rows come from GET /api/public/driver/accounting
// (voided rows are never sent). Amounts are in cents.
export type Adjustment = {
  id: string;
  kind: 'bonus' | 'fine';
  label: string;
  amount_cents: number;
  week_of: string; // Monday, YYYY-MM-DD
  status: 'pending' | 'applied';
};

export type KindFilter = 'all' | 'bonus' | 'fine';

export function filterAdjustments(list: Adjustment[], filter: KindFilter): Adjustment[] {
  return filter === 'all' ? list : list.filter((a) => a.kind === filter);
}

// Newest week first; inside a week keep the server order.
export function groupByWeek(list: Adjustment[]): { week: string; items: Adjustment[] }[] {
  const weeks = new Map<string, Adjustment[]>();
  for (const a of list) {
    const key = a.week_of ?? '';
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key)!.push(a);
  }
  return [...weeks.entries()]
    .sort((x, y) => (x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : 0))
    .map(([week, items]) => ({ week, items }));
}

// Totals count only applied rows (that is what reaches the settlement);
// pending rows are reported separately so the driver is not misled.
export function totals(list: Adjustment[]) {
  let bonus = 0;
  let fine = 0;
  let pending = 0;
  for (const a of list) {
    const cents = typeof a.amount_cents === 'number' ? a.amount_cents : 0;
    if (a.status !== 'applied') {
      pending += 1;
      continue;
    }
    if (a.kind === 'bonus') bonus += cents;
    else fine += cents;
  }
  return { bonus: bonus / 100, fine: fine / 100, net: (bonus - fine) / 100, pending };
}
