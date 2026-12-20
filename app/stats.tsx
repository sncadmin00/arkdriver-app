import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchLoads } from '@/lib/api';
import { rangeFor, statsInRange, breakdown, weekStart, addDays, isoDay } from '@/lib/driverStats';
import type { Preset, Totals } from '@/lib/driverStats';
import { makeStyles, useTheme } from '@/lib/theme';

const useS = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bar },
  container: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: c.bar, paddingHorizontal: 20, paddingBottom: 12 },
  back: { color: c.accentText, fontSize: 15, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: c.text },
  chips: { paddingVertical: 12, paddingHorizontal: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, marginRight: 8, backgroundColor: c.cardHi },
  chipOn: { backgroundColor: c.accent },
  chipText: { color: c.textSecondary, fontSize: 13, fontWeight: '600' },
  chipOnText: { color: c.onAccent },
  body: { paddingHorizontal: 20, paddingBottom: 40 },
  section: { color: c.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 10, marginTop: 8 },
  card: { backgroundColor: c.card, borderRadius: 12, borderColor: c.border, borderWidth: 1, padding: 16, marginBottom: 16 },
  range: { color: c.textSecondary, fontSize: 13, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  label: { color: c.textSecondary, fontSize: 14 },
  value: { color: c.text, fontSize: 18, fontWeight: '700' },
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  stepBtn: { color: c.accentText, fontSize: 28, fontWeight: '700', paddingHorizontal: 14 },
  stepVal: { color: c.text, fontSize: 15, fontWeight: '600' },
  toggle: { flexDirection: 'row', marginBottom: 10 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, marginRight: 8, backgroundColor: c.border },
  line: { paddingVertical: 12, borderBottomColor: c.border, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  lineLast: { borderBottomWidth: 0 },
  lineTitle: { color: c.text, fontSize: 14, fontWeight: '600' },
  lineSub: { color: c.textSecondary, fontSize: 12, marginTop: 2 },
  linePay: { color: c.success, fontSize: 15, fontWeight: '700' },
  empty: { color: c.textMuted, textAlign: 'center', marginTop: 30, fontSize: 14 },
  note: { color: c.textMuted, fontSize: 12, lineHeight: 17, marginTop: 6 },
}));


const PRESETS: Preset[] = ['thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'ytd', 'custom'];

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function day(iso: string, withYear = true) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

function month(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function WeekStepper({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const s = useS();
  const { c: pal } = useTheme();
  return (
    <View>
      <Text style={s.range}>{label}</Text>
      <View style={s.step}>
        <TouchableOpacity hitSlop={8} onPress={() => onChange(addDays(value, -7))}>
          <Text style={s.stepBtn}>‹</Text>
        </TouchableOpacity>
        <Text style={s.stepVal}>{day(value)}</Text>
        <TouchableOpacity hitSlop={8} onPress={() => onChange(addDays(value, 7))}>
          <Text style={s.stepBtn}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Line({ title, st, last }: { title: string; st: Totals; last: boolean }) {
  const s = useS();
  const { c: pal } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[s.line, last && s.lineLast]}>
      <View style={{ flex: 1 }}>
        <Text style={s.lineTitle}>{title}</Text>
        <Text style={s.lineSub}>
          {t('stats.loads')}: {st.loads} · {fmt(st.miles)} {t('stats.milesShort')}
        </Text>
      </View>
      {st.pay !== null ? <Text style={s.linePay}>{money(st.pay)}</Text> : null}
    </View>
  );
}

export default function Stats() {
  const s = useS();
  const { c: pal } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['loads', 'history'], queryFn: () => fetchLoads('history') });
  const loads = q.data ?? [];

  const now = new Date();
  const thisMonday = weekStart(isoDay(now));
  const [preset, setPreset] = useState<Preset>('thisMonth');
  const [fromWeek, setFromWeek] = useState(addDays(thisMonday, -28));
  const [toWeek, setToWeek] = useState(thisMonday);
  const [by, setBy] = useState<'week' | 'month'>('week');

  const r = rangeFor(preset, now, { fromWeek, toWeek });
  const tot = statsInRange(loads, r);
  const rows = breakdown(loads, r, by);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={s.back}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={s.title}>{t('stats.title')}</Text>
      </View>

      <View style={{ backgroundColor: pal.bg }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          {PRESETS.map((p) => (
            <TouchableOpacity key={p} style={[s.chip, preset === p && s.chipOn]} onPress={() => setPreset(p)}>
              <Text style={[s.chipText, preset === p && s.chipOnText]}>{t(`stats.p.${p}`)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={s.container}
        contentContainerStyle={s.body}
        refreshControl={<RefreshControl refreshing={q.isFetching} tintColor={pal.accent} onRefresh={() => q.refetch()} />}
      >
        {preset === 'custom' ? (
          <View style={s.card}>
            <WeekStepper label={t('stats.fromWeek')} value={fromWeek} onChange={setFromWeek} />
            <WeekStepper label={t('stats.toWeek')} value={toWeek} onChange={setToWeek} />
          </View>
        ) : null}

        <View style={s.card}>
          <Text style={s.range}>
            {day(r.from)} – {day(r.to)}
          </Text>
          <View style={s.row}>
            <Text style={s.label}>{t('stats.loads')}</Text>
            <Text style={s.value}>{tot.loads}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>{t('stats.miles')}</Text>
            <Text style={s.value}>{fmt(tot.miles)}</Text>
          </View>
          {tot.pay !== null ? (
            <View style={s.row}>
              <Text style={s.label}>{t('stats.pay')}</Text>
              <Text style={[s.value, { color: pal.success }]}>{money(tot.pay)}</Text>
            </View>
          ) : null}
        </View>

        {rows.length ? (
          <>
            <View style={s.toggle}>
              {(['week', 'month'] as const).map((k) => (
                <TouchableOpacity key={k} style={[s.tab, by === k && s.chipOn]} onPress={() => setBy(k)}>
                  <Text style={[s.chipText, by === k && s.chipOnText]}>{t(k === 'week' ? 'stats.byWeek' : 'stats.byMonth')}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={s.card}>
              {rows.map((row, i) => (
                <Line
                  key={row.key}
                  st={row}
                  last={i === rows.length - 1}
                  title={
                    by === 'week'
                      ? `${day(row.key, false)} – ${day(addDays(row.key, 6))}`
                      : month(row.key)
                  }
                />
              ))}
            </View>
          </>
        ) : !q.isLoading ? (
          <Text style={s.empty}>{t('stats.empty')}</Text>
        ) : null}

        <Text style={s.note}>{t('stats.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
