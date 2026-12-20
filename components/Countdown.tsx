import { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { countdown, zoneShort } from '@/lib/appointment';
import { makeStyles, useTheme } from '@/lib/theme';

const useS = makeStyles((pal) => ({
  wrap: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  text: { fontSize: 12, fontWeight: '700' },
  clock: { color: pal.textMuted, fontSize: 11, marginLeft: 8 },
}));

export default function Countdown({ date, time, timezone, kind, timeType, timeEnd, showKind = true }) {
  const { t } = useTranslation();
  const s = useS();
  const { c: pal } = useTheme();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  // On a first-come-first-served stop there is no appointment to miss: the
  // driver is only late once the window has closed, so count to timeEnd.
  const fcfs = timeType === 'fcfs' && !!timeEnd;
  const c = countdown(date, fcfs ? timeEnd : time, timezone, now);
  if (!c) return null;

  const start = fcfs ? countdown(date, time, timezone, now) : null;
  const inWindow = fcfs && start && start.diffMin <= 0 && c.diffMin > 0;

  const color = inWindow
    ? pal.success
    : c.late
    ? pal.danger
    : c.due || c.soon
    ? pal.warning
    : pal.success;

  const label = inWindow
    ? t('home.apptWindow', { time: timeEnd })
    : c.due
    ? t('home.apptNow')
    : c.late
    ? t('home.apptLate', { time: c.span })
    : t('home.apptIn', { time: c.span });

  const zone = zoneShort(timezone, now);

  return (
    <View style={s.wrap}>
      <View style={[s.pill, { backgroundColor: color + '22' }]}>
        <Text style={[s.text, { color }]}>
          {showKind && kind ? `${kind === 'pickup' ? t('home.pickupShort') : t('home.deliveryShort')} ` : ''}
          {label}
        </Text>
      </View>
      {time ? <Text style={s.clock}>{fcfs ? `${time}–${timeEnd}` : time}{zone ? ` ${zone}` : ''}</Text> : null}
    </View>
  );
}
