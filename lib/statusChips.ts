import type { ThemeMode } from './theme';

// Night: a bright fill with white text. Day: a pale chip with dark text of the same hue.
const NIGHT: Record<string, string> = {
  booked: '#3B82F6', dispatched: '#8B5CF6', at_pickup: '#EAB308',
  in_transit: '#F59E0B', at_delivery: '#EAB308', delivered: '#10B981',
};

const DAY: Record<string, [string, string]> = {
  booked: ['#DBEAFE', '#1E40AF'], dispatched: ['#EDE9FE', '#5B21B6'], at_pickup: ['#FEF3C7', '#92400E'],
  in_transit: ['#FFEDD5', '#9A3412'], at_delivery: ['#FEF3C7', '#92400E'], delivered: ['#D1FAE5', '#065F46'],
};

export function chipFor(mode: ThemeMode, status?: string): { bg: string; fg: string } {
  const key = status ?? '';
  if (mode === 'day') {
    const d = DAY[key];
    return d ? { bg: d[0], fg: d[1] } : { bg: '#E5E7EB', fg: '#374151' };
  }
  return { bg: NIGHT[key] ?? '#4B5563', fg: '#FFFFFF' };
}
