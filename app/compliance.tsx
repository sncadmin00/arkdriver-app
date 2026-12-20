import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, RefreshControl } from 'react-native';
import { WebView } from 'react-native-webview';
import { Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCompliance, fetchTruckDocuments, fetchDocumentUrl, fetchInspections } from '@/lib/api';
import { makeStyles, useTheme, type Palette } from '@/lib/theme';

const STATE = (p: Palette): Record<string, { color: string; bg: string }> => ({
  ok:      { color: p.success, bg: p.success + '18' },
  soon:    { color: p.warning, bg: p.warning + '18' },
  expired: { color: p.danger, bg: p.danger + '18' },
  missing: { color: p.textMuted, bg: p.border + '88' },
});

const useS = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bar },
  container: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: c.bar, paddingHorizontal: 20, paddingBottom: 12 },
  back: { color: c.accentText, fontSize: 15, fontWeight: '600', marginBottom: 10 },
  title: { fontSize: 24, fontWeight: 'bold', color: c.text },
  tabs: { flexDirection: 'row', marginTop: 14 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, marginRight: 8, backgroundColor: c.border },
  tabOn: { backgroundColor: c.accent },
  tabText: { color: c.textSecondary, fontSize: 13, fontWeight: '600' },
  tabOnText: { color: c.onAccent },
  body: { padding: 20, paddingBottom: 50 },
  inspCard: { backgroundColor: c.card, borderRadius: 12, marginBottom: 12, borderColor: c.border, borderWidth: 1, padding: 15 },
  inspTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  inspType: { color: c.text, fontSize: 15, fontWeight: '600' },
  inspDate: { color: c.textSecondary, fontSize: 12, marginTop: 2 },
  inspMeta: { color: c.textMuted, fontSize: 12, marginTop: 6 },
  inspDefect: { color: c.danger, fontSize: 12, marginTop: 6 },
  inspEmpty: { color: c.textMuted, fontSize: 13, textAlign: 'center', marginTop: 30 },
  banner: { borderRadius: 10, padding: 14, marginBottom: 18, borderWidth: 1 },
  bannerText: { fontSize: 13, fontWeight: '600', lineHeight: 19 },
  unit: { color: c.textMuted, fontSize: 12, marginBottom: 14 },
  card: { backgroundColor: c.card, borderRadius: 12, marginBottom: 12, borderColor: c.border, borderWidth: 1, padding: 15 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  label: { color: c.text, fontSize: 15, fontWeight: '600', flex: 1, paddingRight: 10 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  pillText: { fontSize: 10, fontWeight: '700' },
  rule: { color: c.textMuted, fontSize: 11, marginTop: 4 },
  hint: { color: c.textSecondary, fontSize: 12, marginTop: 8, lineHeight: 17 },
  meta: { color: c.textSecondary, fontSize: 12, marginTop: 8 },
  days: { fontWeight: '600' },
  view: { borderColor: c.accent, borderWidth: 1, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  viewText: { color: c.accentText, fontWeight: '600', fontSize: 13 },
  note: { color: c.textMuted, fontSize: 12, marginTop: 16, lineHeight: 18, textAlign: 'center' },
  err: { color: c.danger, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  share: { paddingHorizontal: 22, marginTop: 0 },
  modal: { flex: 1, backgroundColor: c.bg },
  modalBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 58, paddingBottom: 14, paddingHorizontal: 20, backgroundColor: c.card },
  modalTitle: { color: c.text, fontSize: 16, fontWeight: '600', flex: 1, paddingRight: 16 },
  modalClose: { color: c.accentText, fontSize: 16, fontWeight: '600' },
  modalLoad: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: c.bg },
}));


function Pill({ state, label }: { state: string; label?: string }) {
  const s = useS();
  const { c: pal } = useTheme();
  const c = STATE(pal)[state] ?? STATE(pal).missing;
  return (
    <View style={[s.pill, { backgroundColor: c.bg }]}>
      <Text style={[s.pillText, { color: c.color }]}>
        {(label ?? state).toUpperCase()}
      </Text>
    </View>
  );
}

function Slot({ slot, shareable }: { slot: any; shareable?: boolean }) {
  const s = useS();
  const { c: pal } = useTheme();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);

  async function open() {
    if (!slot.documentId) return;
    setBusy(true);
    try {
      const res = await fetchDocumentUrl(slot.documentId);
      if (res?.url) setViewer(res.url);
      else Alert.alert('Unavailable', 'No file link returned.');
    } catch (e: any) {
      Alert.alert('Could not open', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!slot.documentId) return;
    setBusy(true);
    try {
      const res = await fetchDocumentUrl(slot.documentId);
      if (!res?.url) return Alert.alert('Unavailable', 'No file link returned.');
      await Share.share({
        message: `${slot.label}${res.fileName ? ` (${res.fileName})` : ''}\n${res.url}\n\n${t('compliance.shareNote')}`,
      });
    } catch (e: any) {
      Alert.alert('Could not share', e.message);
    } finally {
      setBusy(false);
    }
  }

  const c = STATE(pal)[slot.state] ?? STATE(pal).missing;

  return (
    <View style={[s.card, slot.state !== 'ok' && slot.state !== 'missing' && { borderColor: c.color }]}>
      <View style={s.top}>
        <Text style={s.label}>{slot.label}</Text>
        <Pill state={slot.state} label={slot.stateLabel} />
      </View>

      {slot.rule ? <Text style={s.rule}>{slot.rule}</Text> : null}
      {slot.hint ? <Text style={s.hint}>{slot.hint}</Text> : null}

      {slot.expiresAt ? (
        <Text style={s.meta}>
          {t('compliance.expires', { date: new Date(slot.expiresAt).toLocaleDateString() })}
          {typeof slot.daysUntilExpiry === 'number' && slot.daysUntilExpiry >= 0 ? (
            <Text style={[s.days, { color: c.color }]}> · {t('compliance.daysLeft', { count: slot.daysUntilExpiry })}</Text>
          ) : null}
        </Text>
      ) : null}

      {slot.uploadedAt && !slot.expiresAt ? (
        <Text style={s.meta}>{t('compliance.uploaded', { date: new Date(slot.uploadedAt).toLocaleDateString() })}</Text>
      ) : null}

      {slot.documentId ? (
        <View style={s.actions}>
          <TouchableOpacity style={[s.view, { flex: 1 }]} onPress={open} disabled={busy}>
            {busy ? <ActivityIndicator color={pal.accent} /> : <Text style={s.viewText}>{t('compliance.view')}</Text>}
          </TouchableOpacity>
          {shareable ? (
            <TouchableOpacity style={[s.view, s.share]} onPress={share} disabled={busy}>
              <Text style={s.viewText}>{t('compliance.share')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <Modal visible={!!viewer} animationType="slide" onRequestClose={() => setViewer(null)}>
        <View style={s.modal}>
          <View style={s.modalBar}>
            <Text style={s.modalTitle} numberOfLines={1}>{slot.label}</Text>
            <TouchableOpacity onPress={() => setViewer(null)} hitSlop={12}>
              <Text style={s.modalClose}>Done</Text>
            </TouchableOpacity>
          </View>
          {viewer ? (
            <WebView
              source={{ uri: viewer }}
              style={{ flex: 1, backgroundColor: '#FFFFFF' }}
              startInLoadingState
              renderLoading={() => (
                <View style={s.modalLoad}>
                  <ActivityIndicator color={pal.accent} size="large" />
                </View>
              )}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function Banner({ summary }: { summary: any }) {
  const s = useS();
  const { c: pal } = useTheme();
  const { t } = useTranslation();
  const gaps = summary?.gaps ?? 0;
  const soon = summary?.expiringSoon ?? 0;
  if (!gaps && !soon) {
    return (
      <View style={[s.banner, { borderColor: pal.success, backgroundColor: pal.success + '12' }]}>
        <Text style={[s.bannerText, { color: pal.success }]}>{t('compliance.allGood')}</Text>
      </View>
    );
  }
  const bad = gaps > 0;
  const color = bad ? pal.danger : pal.warning;
  const parts = [];
  if (gaps) parts.push(t('compliance.gaps', { count: gaps }));
  if (soon) parts.push(t('compliance.expiring', { count: soon }));
  return (
    <View style={[s.banner, { borderColor: color, backgroundColor: color + '12' }]}>
      <Text style={[s.bannerText, { color }]}>{parts.join(' · ')}</Text>
    </View>
  );
}

export default function ComplianceScreen() {
  const s = useS();
  const { c: pal } = useTheme();
  const qc = useQueryClient();
  const { t } = useTranslation();
  const router = useRouter();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'dq' | 'truck' | 'insp'>(
    tabParam === 'truck' || tabParam === 'insp' ? tabParam : 'dq'
  );

  const dq = useQuery({ queryKey: ['compliance'], queryFn: fetchCompliance });
  const truck = useQuery({ queryKey: ['truck-documents'], queryFn: fetchTruckDocuments });

  const insp = useQuery({ queryKey: ['inspections'], queryFn: () => fetchInspections(20) });
  const active = tab === 'dq' ? dq : tab === 'truck' ? truck : insp;
  const inspList = Array.isArray(insp.data) ? insp.data : insp.data?.inspections ?? [];
  const slots: any[] = active.data?.slots ?? [];
  const shown = slots.filter((x: any) => x.required !== false || x.documentId);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={s.back}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={s.title}>{t('compliance.title')}</Text>
        <View style={s.tabs}>
          <TouchableOpacity style={[s.tab, tab === 'dq' && s.tabOn]} onPress={() => setTab('dq')}>
            <Text style={[s.tabText, tab === 'dq' && s.tabOnText]}>{t('compliance.myDocs')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.tab, tab === 'truck' && s.tabOn]} onPress={() => setTab('truck')}>
            <Text style={[s.tabText, tab === 'truck' && s.tabOnText]}>{t('compliance.truckFolder')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.tab, tab === 'insp' && s.tabOn]} onPress={() => setTab('insp')}>
            <Text style={[s.tabText, tab === 'insp' && s.tabOnText]}>{t('compliance.inspections')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={s.container}
        contentContainerStyle={s.body}
        refreshControl={
          <RefreshControl
            refreshing={active.isFetching}
            tintColor={pal.accent}
            onRefresh={() => {
              qc.invalidateQueries({ queryKey: ['compliance'] });
              qc.invalidateQueries({ queryKey: ['truck-documents'] });
            }}
          />
        }
      >
        {active.isLoading && <ActivityIndicator color={pal.accent} style={{ marginTop: 30 }} />}
        {active.error && <Text style={s.err}>{(active.error as Error).message}</Text>}

        {active.data?.summary && <Banner summary={active.data.summary} />}

        {tab === 'truck' && truck.data?.truck ? (
          <Text style={s.unit}>
            Unit {truck.data.truck.unit}
            {truck.data.truck.vin ? ` · VIN ${truck.data.truck.vin}` : ''}
          </Text>
        ) : null}

        {tab === 'insp' && !insp.isLoading && inspList.length === 0 ? (
          <Text style={s.inspEmpty}>{t('compliance.noInspections')}</Text>
        ) : null}

        {tab === 'insp' && inspList.map((r: any) => (
          <View key={r.id} style={s.inspCard}>
            <View style={s.inspTop}>
              <View style={{ flex: 1 }}>
                <Text style={s.inspType}>
                  {r.inspectionType === 'post_trip' ? t('compliance.postTrip') : t('compliance.preTrip')}
                </Text>
                <Text style={s.inspDate}>
                  {r.submittedAt ? new Date(r.submittedAt).toLocaleString() : '—'}
                </Text>
              </View>
              <View style={[s.pill, { backgroundColor: (r.hasDefects ? pal.danger : pal.success) + '18' }]}>
                <Text style={[s.pillText, { color: r.hasDefects ? pal.danger : pal.success }]}>
                  {r.hasDefects ? t('compliance.defects', { count: r.defectCount ?? 0 }) : t('compliance.clean')}
                </Text>
              </View>
            </View>
            <Text style={s.inspMeta}>
              {r.truckUnit ? `Unit ${r.truckUnit}` : '—'}
              {r.trailerUnit ? ` · ${r.trailerUnit}` : ''}
              {typeof r.odometer === 'number' ? ` · ${r.odometer.toLocaleString()} mi` : ''}
            </Text>
            {(r.defects ?? []).map((d: any) => (
              <Text key={d.id} style={s.inspDefect}>⚠️ {d.itemLabel}{d.note ? ` — ${d.note}` : ''}</Text>
            ))}
          </View>
        ))}

        {shown.map((slot: any) => (
          <Slot key={slot.key} slot={slot} shareable={tab === 'truck'} />
        ))}

        <Text style={s.note}>
          {t('compliance.managedByOffice')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
