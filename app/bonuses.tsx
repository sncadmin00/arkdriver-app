import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAccounting } from '@/lib/api';
import { filterAdjustments, groupByWeek, totals } from '@/lib/bonusesFines';
import type { Adjustment, KindFilter } from '@/lib/bonusesFines';

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#1F2937' },
  container: { flex: 1, backgroundColor: '#0B0F14' },
  header: { backgroundColor: '#1F2937', paddingHorizontal: 20, paddingBottom: 14 },
  back: { color: '#F59E0B', fontSize: 15, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF' },
  tabs: { flexDirection: 'row', marginTop: 14 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, marginRight: 8, backgroundColor: '#374151' },
  tabOn: { backgroundColor: '#F59E0B' },
  tabText: { color: '#9CA3AF', fontSize: 13, fontWeight: '600' },
  tabOnText: { color: '#0B0F14' },
  body: { padding: 20, paddingBottom: 40 },
  sumRow: { flexDirection: 'row', marginBottom: 4 },
  sumBox: { flex: 1, backgroundColor: '#1F2937', borderRadius: 12, borderColor: '#374151', borderWidth: 1, padding: 14, marginRight: 10 },
  sumLast: { marginRight: 0 },
  sumLabel: { color: '#9CA3AF', fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 6 },
  sumValue: { fontSize: 18, fontWeight: '700' },
  note: { color: '#EAB308', fontSize: 12, marginTop: 10 },
  week: { color: '#6B7280', fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 10, marginTop: 20 },
  card: { backgroundColor: '#1F2937', borderRadius: 12, borderColor: '#374151', borderWidth: 1, overflow: 'hidden' },
  row: { padding: 15, borderBottomColor: '#374151', borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  last: { borderBottomWidth: 0 },
  label: { color: '#E5E7EB', fontSize: 14, fontWeight: '600' },
  badge: { alignSelf: 'flex-start', marginTop: 5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  amount: { fontSize: 16, fontWeight: '700', marginLeft: 12 },
  empty: { color: '#6B7280', textAlign: 'center', marginTop: 50, fontSize: 14 },
  err: { color: '#EF4444', textAlign: 'center', marginTop: 50, fontSize: 14 },
});

const POS = '#10B981';
const NEG = '#EF4444';
const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// "2026-12-14" -> "Dec 14, 2026" (local date, no timezone shift)
function weekLabel(iso: string) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function BonusesFines() {
  const router = useRouter();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<KindFilter>('all');
  const acc = useQuery({ queryKey: ['accounting'], queryFn: fetchAccounting });

  const all: Adjustment[] = (acc.data?.adjustments ?? []) as Adjustment[];
  const sum = totals(all);
  const groups = groupByWeek(filterAdjustments(all, filter));

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={s.back}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={s.title}>{t('bonusesFines.title')}</Text>
        <View style={s.tabs}>
          {(['all', 'bonus', 'fine'] as KindFilter[]).map((k) => (
            <TouchableOpacity key={k} style={[s.tab, filter === k && s.tabOn]} onPress={() => setFilter(k)}>
              <Text style={[s.tabText, filter === k && s.tabOnText]}>
                {t(k === 'all' ? 'bonusesFines.all' : k === 'bonus' ? 'bonusesFines.bonuses' : 'bonusesFines.fines')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        style={s.container}
        contentContainerStyle={s.body}
        refreshControl={<RefreshControl refreshing={acc.isFetching} tintColor="#F59E0B" onRefresh={() => acc.refetch()} />}
      >
        {acc.error ? (
          <Text style={s.err}>{(acc.error as Error).message}</Text>
        ) : !all.length && !acc.isLoading ? (
          <Text style={s.empty}>{t('bonusesFines.empty')}</Text>
        ) : (
          <>
            <View style={s.sumRow}>
              <View style={s.sumBox}>
                <Text style={s.sumLabel}>{t('bonusesFines.bonuses').toUpperCase()}</Text>
                <Text style={[s.sumValue, { color: POS }]}>+{money(sum.bonus)}</Text>
              </View>
              <View style={s.sumBox}>
                <Text style={s.sumLabel}>{t('bonusesFines.fines').toUpperCase()}</Text>
                <Text style={[s.sumValue, { color: NEG }]}>-{money(sum.fine)}</Text>
              </View>
              <View style={[s.sumBox, s.sumLast]}>
                <Text style={s.sumLabel}>{t('bonusesFines.net').toUpperCase()}</Text>
                <Text style={[s.sumValue, { color: sum.net < 0 ? NEG : '#FFFFFF' }]}>
                  {sum.net < 0 ? '-' : ''}{money(Math.abs(sum.net))}
                </Text>
              </View>
            </View>
            {sum.pending > 0 ? <Text style={s.note}>{t('bonusesFines.pendingNote', { count: sum.pending })}</Text> : null}

            {!groups.length ? <Text style={s.empty}>{t('bonusesFines.empty')}</Text> : null}
            {groups.map((g) => (
              <View key={g.week}>
                <Text style={s.week}>{t('bonusesFines.weekOf', { date: weekLabel(g.week) }).toUpperCase()}</Text>
                <View style={s.card}>
                  {g.items.map((a, i) => {
                    const isBonus = a.kind === 'bonus';
                    const pending = a.status !== 'applied';
                    return (
                      <View key={a.id} style={[s.row, i === g.items.length - 1 && s.last]}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.label}>{a.label}</Text>
                          <View style={[s.badge, { backgroundColor: pending ? 'rgba(234,179,8,0.18)' : 'rgba(16,185,129,0.15)' }]}>
                            <Text style={[s.badgeText, { color: pending ? '#EAB308' : POS }]}>
                              {t(pending ? 'bonusesFines.pending' : 'bonusesFines.applied').toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={[s.amount, { color: isBonus ? POS : NEG }]}>
                          {isBonus ? '+' : '-'}{money((a.amount_cents ?? 0) / 100)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
