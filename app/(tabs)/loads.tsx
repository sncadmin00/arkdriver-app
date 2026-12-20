import { View, Text, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { fetchLoads } from '@/lib/api';
import Countdown from '@/components/Countdown';
import type { Load } from '@/types';
import { matchesLoad, hasPrice } from '@/lib/loadSearch';
import { makeStyles, useTheme } from '@/lib/theme';
import { chipFor } from '@/lib/statusChips';

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bar },
  container: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: c.bar, paddingHorizontal: 24, paddingBottom: 20, borderBottomColor: c.border, borderBottomWidth: 1 },
  title: { fontSize: 26, fontWeight: 'bold', color: c.text },
  list: { padding: 24 },
  card: { backgroundColor: c.card, borderRadius: 12, padding: 16, marginBottom: 14, borderColor: c.border, borderWidth: 1, ...c.cardFx },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  loadId: { color: c.text, fontWeight: '700', fontSize: 16 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  ref: { color: c.textMuted, fontSize: 11, marginBottom: 12 },
  leg: { marginBottom: 10 },
  legLabel: { color: c.textMuted, fontSize: 10, fontWeight: '600', marginBottom: 2 },
  legText: { color: c.text, fontSize: 13, lineHeight: 18 },
  legTime: { color: c.textSecondary, fontSize: 11, marginTop: 2 },
  footer: { borderTopColor: c.border, borderTopWidth: 1, marginTop: 6, paddingTop: 10 },
  miles: { color: c.accentText, fontWeight: '600', fontSize: 13 },
  empty: { color: c.textMuted, textAlign: 'center', marginTop: 40 },
  search: { backgroundColor: c.field, color: c.text, borderRadius: 12, borderColor: c.border, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginTop: 14 },
  tabs: { flexDirection: 'row', marginTop: 14 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, marginRight: 8, backgroundColor: c.border },
  tabOn: { backgroundColor: c.accent },
  tabText: { color: c.textSecondary, fontSize: 13, fontWeight: '600' },
  tabOnText: { color: c.onAccent },
}));

function StatusBadge({ status }: { status?: string }) {
  const styles = useStyles();
  const { mode } = useTheme();
  if (!status) return null;
  const chip = chipFor(mode, status);
  return (
    <View style={[styles.badge, { backgroundColor: chip.bg }]}>
      <Text style={[styles.badgeText, { color: chip.fg }]}>{status.replace('_', ' ').toUpperCase()}</Text>
    </View>
  );
}

export default function LoadsScreen() {
  const styles = useStyles();
  const { c } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [scope, setScope] = useState('active');
  const [query, setQuery] = useState('');
  const { data: loads, isLoading, error } = useQuery({
    queryKey: ['loads', scope],
    queryFn: () => fetchLoads(scope === 'history' ? 'history' : undefined),
  });

  const shown = query.trim() ? (loads ?? []).filter((l: Load) => matchesLoad(l, query)) : loads;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('loads.title')}</Text>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder={hasPrice(loads) ? t('loads.searchPlaceholderPrice') : t('loads.searchPlaceholder')}
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, scope === 'active' && styles.tabOn]}
              onPress={() => setScope('active')}
            >
              <Text style={[styles.tabText, scope === 'active' && styles.tabOnText]}>{t('loads.active')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, scope === 'history' && styles.tabOn]}
              onPress={() => setScope('history')}
            >
              <Text style={[styles.tabText, scope === 'history' && styles.tabOnText]}>{t('loads.history')}</Text>
            </TouchableOpacity>
          </View>
        </View>
        {isLoading ? (
          <Text style={styles.empty}>Loading…</Text>
        ) : error ? (
          <Text style={[styles.empty, { color: c.danger }]}>{error.message}</Text>
        ) : !loads?.length ? (
          <Text style={styles.empty}>{scope === 'history' ? t('loads.noHistory') : t('loads.noActive')}</Text>
        ) : !shown?.length ? (
          <Text style={styles.empty}>{t('loads.noResults')}</Text>
        ) : (
          <FlatList
            data={shown}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item: Load) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }: { item: Load }) => (
              <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => router.push(`/load/${item.id}`)}>
                <View style={styles.topRow}>
                  <Text style={styles.loadId}>{item.id}</Text>
                  <StatusBadge status={item.status} />
                </View>
                {item.reference && <Text style={styles.ref}>{item.reference}</Text>}
                <View style={styles.leg}>
                  <Text style={styles.legLabel}>{t('loads.pickup')}</Text>
                  <Text style={styles.legText}>{item.origin}</Text>
                  {item.pickupAt && <Text style={styles.legTime}>{item.pickupAt} · {item.pickupTime}</Text>}
                </View>
                <View style={styles.leg}>
                  <Text style={styles.legLabel}>{t('loads.delivery')}</Text>
                  <Text style={styles.legText}>{item.destination}</Text>
                  {item.deliverAt && <Text style={styles.legTime}>{item.deliverAt} · {item.deliverTime}</Text>}
                </View>
                <View style={styles.footer}>
                  <Text style={styles.miles}>{t('loads.miles', { count: item.miles })}</Text>
                  {(() => {
                    // A finished load has no appointment left to count down to —
                    // showing "8d late" on a delivered, paid load is just noise.
                    const ACTIVE = ['booked', 'dispatched', 'at_pickup', 'in_transit', 'at_delivery'];
                    if (!ACTIVE.includes(item.status)) return null;
                    const beforeTransit = ['booked', 'dispatched', 'at_pickup'].includes(item.status);
                    return (
                      <Countdown
                        date={beforeTransit ? item.pickupAt : item.deliverAt}
                        time={beforeTransit ? item.pickupTime : item.deliverTime}
                        timezone={beforeTransit ? item.pickupTimezone : item.deliverTimezone}
                        timeType={beforeTransit ? item.pickupTimeType : item.deliverTimeType}
                        timeEnd={beforeTransit ? item.pickupTimeEnd : item.deliverTimeEnd}
                        kind={beforeTransit ? 'pickup' : 'delivery'}
                      />
                    );
                  })()}
                </View>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
