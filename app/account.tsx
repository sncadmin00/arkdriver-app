import { View, Text, ScrollView, TouchableOpacity, Alert, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchProfile, fetchServices, fetchAnnouncements, setOffStatus, fetchLoads } from '@/lib/api';
import supabase from '@/lib/supabase';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage } from '@/i18n';
import { setDriverLanguage } from '@/lib/api';
import { makeStyles, useTheme } from '@/lib/theme';

const useS = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bar },
  container: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: c.bar, paddingHorizontal: 20, paddingBottom: 18 },
  back: { color: c.accentText, fontSize: 15, marginBottom: 10 },
  title: { fontSize: 24, fontWeight: 'bold', color: c.text },
  body: { padding: 20, paddingBottom: 50 },
  section: { color: c.textMuted, fontSize: 11, fontWeight: '700', marginBottom: 10, letterSpacing: 0.6, marginTop: 8 },
  card: { backgroundColor: c.card, borderRadius: 12, padding: 16, marginBottom: 20, borderColor: c.border, borderWidth: 1, ...c.cardFx },
  name: { color: c.text, fontSize: 19, fontWeight: '700' },
  sub: { color: c.textSecondary, fontSize: 13, marginTop: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7 },
  label: { color: c.textSecondary, fontSize: 13 },
  value: { color: c.text, fontSize: 13, fontWeight: '500' },
  divider: { height: 1, backgroundColor: c.border, marginVertical: 12 },
  dutyBtn: { borderColor: c.accent, borderWidth: 1, borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  dutyBtnOn: { borderColor: c.success, backgroundColor: '#10B98115' },
  dutyText: { color: c.accentText, fontWeight: '600', fontSize: 14 },
  dutyTextOn: { color: c.success },
  reportLoud: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 17, alignItems: 'center' },
  reportLoudText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  callQuiet: { backgroundColor: c.card, borderColor: c.textFaint, borderWidth: 1, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  callQuietText: { color: c.text, fontSize: 14, fontWeight: '500' },
  item: { paddingVertical: 14, borderBottomColor: c.border, borderBottomWidth: 1 },
  itemLast: { borderBottomWidth: 0 },
  workCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.cardHi, borderColor: c.accent, borderWidth: 1.5, borderRadius: 12, paddingVertical: 18, paddingHorizontal: 16, marginBottom: 12 },
  workTitle: { color: c.text, fontSize: 18, fontWeight: '700' },
  workSub: { color: c.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 18 },
  workChev: { color: c.accentText, fontSize: 30, fontWeight: '700', marginLeft: 10 },
  itemTitle: { color: c.text, fontSize: 15, fontWeight: '500' },
  itemSub: { color: c.textMuted, fontSize: 12, marginTop: 3, lineHeight: 17 },
  soon: { color: c.textMuted, fontSize: 10, fontWeight: '700', marginTop: 4 },
  report: { borderColor: '#DC2626', borderWidth: 1, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginBottom: 10 },
  reportText: { color: c.danger, fontSize: 15, fontWeight: '600' },
  sos: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 17, alignItems: 'center', marginBottom: 20 },
  sosText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  sosSub: { color: '#FCA5A5', fontSize: 12, marginTop: 3 },
  ann: { paddingVertical: 12, borderBottomColor: c.border, borderBottomWidth: 1 },
  annTitle: { color: c.text, fontSize: 14, fontWeight: '600' },
  annBody: { color: c.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 19 },
  annDate: { color: c.textMuted, fontSize: 11, marginTop: 5 },
  empty: { color: c.textMuted, fontSize: 13 },
  out: { borderColor: c.danger, borderWidth: 1, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  outText: { color: c.danger, fontSize: 15, fontWeight: '600' },
}));


export default function MoreScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { t, i18n } = useTranslation();
  const s = useS();
  const { c: pal, mode, setMode } = useTheme();

  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: fetchProfile });
  const { data: loadsData } = useQuery({ queryKey: ['loads', 'active'], queryFn: () => fetchLoads() });
  // Same rule as the home screen: a driver hauling freight is not "ready".
  const onLoad = (loadsData ?? []).find((l) =>
    ['dispatched', 'at_pickup', 'in_transit', 'at_delivery'].includes(l?.status)
  )?.status ?? null;
  const { data: services } = useQuery({ queryKey: ['services'], queryFn: fetchServices });
  const { data: announcements } = useQuery({ queryKey: ['announcements'], queryFn: fetchAnnouncements });

  const profileData = profile;
  const driver = profile?.driver;
  const truck = profile?.truck;
  const carrier = profileData?.carrier;
  const emergency = profile?.support?.emergencyPhone;
  const isOff = driver?.status === 'off';

  const list = (v: any) => (Array.isArray(v) ? v : v?.services ?? v?.announcements ?? v?.items ?? []);
  const svc = list(services);
  const anns = list(announcements);


  function callSupport() {
    if (!emergency) return;
    const digits = String(emergency).replace(/[^\d+]/g, '');
    Alert.alert(t('more.callDispatch'), t('more.callConfirm', { phone: emergency }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('more.call'), style: 'destructive', onPress: () => Linking.openURL(`tel:${digits}`) },
    ]);
  }

  async function openService(item: any) {
    const deep = item.deepLink;
    const web = item.webLink;
    if (deep) {
      const ok = await Linking.canOpenURL(deep).catch(() => false);
      if (ok) return Linking.openURL(deep);
    }
    if (web) return Linking.openURL(web);
    Alert.alert('Unavailable', 'No link for this service yet.');
  }

  function signOut() {
    Alert.alert(t('more.signOut'), t('more.signOutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('more.signOut'),
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          qc.clear();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <ScrollView style={s.container}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={s.back}>← {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={s.title}>{t('home.account')}</Text>
        </View>

        <View style={s.body}>
          <Text style={s.section}>{t('more.profile')}</Text>
          <View style={s.card}>
            <Text style={s.name}>{driver?.driverName ?? '—'}</Text>
            <Text style={s.sub}>{driver?.email}</Text>
            <View style={s.divider} />

            <View style={s.row}>
              <Text style={s.label}>{t('more.truck')}</Text>
              <Text style={s.value}>{truck?.unit ? `Unit ${truck.unit}` : '—'}</Text>
            </View>
            {truck?.vin ? (
              <View style={s.row}>
                <Text style={s.label}>{t('more.vin')}</Text>
                <Text style={s.value}>{truck.vin}</Text>
              </View>
            ) : null}
            <View style={s.row}>
              <Text style={s.label}>{t('more.status')}</Text>
              <Text style={[s.value, { color: isOff ? pal.textSecondary : onLoad ? pal.accentText : pal.success }]}>
                {!isOff && onLoad ? onLoad.replace('_', ' ') : driver?.status ?? '—'}
              </Text>
            </View>
            <TouchableOpacity
              style={[s.dutyBtn, isOff && s.dutyBtnOn]}
              onPress={() => router.push('/(tabs)/home')}
            >
              <Text style={[s.dutyText, isOff && s.dutyTextOn]}>
                {isOff ? t('home.backOn') : t('home.setOff')}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={s.section}>{t('home.work')}</Text>
          {[
            { route: '/bonuses', title: t('bonusesFines.title'), sub: t('bonusesFines.sub') },
            { route: '/stats', title: t('stats.title'), sub: t('stats.sub') },
            { route: '/compliance', title: t('more.compliance'), sub: t('more.complianceSub') },
          ].map((c) => (
            <TouchableOpacity key={c.route} style={s.workCard} onPress={() => router.push(c.route as any)}>
              <View style={{ flex: 1 }}>
                <Text style={s.workTitle}>{c.title}</Text>
                <Text style={s.workSub}>{c.sub}</Text>
              </View>
              <Text style={s.workChev}>›</Text>
            </TouchableOpacity>
          ))}
          <View style={{ height: 10 }} />

          {emergency ? (
            <>
              <Text style={s.section}>{t('more.emergency')}</Text>
              <TouchableOpacity style={s.reportLoud} onPress={() => router.push('/report')}>
                <Text style={s.reportLoudText}>{t('home.reportIncident')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.callQuiet} onPress={callSupport}>
                <Text style={s.callQuietText}>{t('more.callDispatch')} · {emergency}</Text>
              </TouchableOpacity>
            </>
          ) : null}

          <Text style={s.section}>{t('more.appearance')}</Text>
          <View style={s.card}>
            {(['night', 'day'] as const).map((m, i) => {
              const on = mode === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[s.item, i === 1 && s.itemLast]}
                  onPress={() => setMode(m)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={[s.itemTitle, on && { color: pal.accentText, fontWeight: '700' }]}>
                      {t(m === 'night' ? 'more.themeNight' : 'more.themeDay')}
                    </Text>
                    {on ? <Text style={{ color: pal.accentText, fontSize: 16 }}>✓</Text> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={s.section}>{t('more.language')}</Text>
          <View style={s.card}>
            {LANGUAGES.map((lang, i) => {
              const on = i18n.language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[s.item, i === LANGUAGES.length - 1 && s.itemLast]}
                  onPress={async () => {
                    await setLanguage(lang.code);
                    setDriverLanguage(lang.code).catch(() => {});
                    qc.invalidateQueries();
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={[s.itemTitle, on && { color: pal.accentText, fontWeight: '700' }]}>
                      {lang.label}
                    </Text>
                    {on ? <Text style={{ color: pal.accentText, fontSize: 16 }}>✓</Text> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {carrier ? (
            <>
              <Text style={s.section}>CARRIER</Text>
              <View style={s.card}>
                {carrier.legalName ? <Text style={s.itemTitle}>{carrier.legalName}</Text> : null}
                {(carrier.mc || carrier.dot) ? (
                  <Text style={[s.itemSub, { marginTop: 6 }]}>
                    {[carrier.mc ? `MC ${carrier.mc}` : null, carrier.dot ? `DOT ${carrier.dot}` : null]
                      .filter(Boolean).join('  ·  ')}
                  </Text>
                ) : null}
                {carrier.address ? <Text style={s.itemSub}>{carrier.address}</Text> : null}
                {carrier.phone ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${String(carrier.phone).replace(/[^\d+]/g, '')}`)}>
                    <Text style={[s.itemSub, { color: pal.accentText, marginTop: 6 }]}>{carrier.phone}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          ) : null}

          <TouchableOpacity
            style={{ paddingVertical: 14, alignItems: 'center', marginBottom: 4 }}
            onPress={() => router.push('/account-delete')}
          >
            <Text style={{ color: pal.danger, fontSize: 14, fontWeight: '600' }}>
              {t('deleteAccount.entry')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.out} onPress={signOut}>
            <Text style={s.outText}>{t('more.signOut')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
