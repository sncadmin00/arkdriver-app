import { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchChatMessages, sendChatMessage, markChatRead, fetchLoads } from '@/lib/api';
import supabase from '@/lib/supabase';
import { makeStyles, useTheme } from '@/lib/theme';

const useS = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.bar },
  container: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: c.bar, paddingHorizontal: 20, paddingBottom: 12 },
  back: { color: c.accentText, fontSize: 15, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: c.text },
  chips: { flexDirection: 'row', marginTop: 12 },
  chip: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 14, marginRight: 8, backgroundColor: c.border },
  chipOn: { backgroundColor: c.accent },
  chipText: { color: c.textSecondary, fontSize: 12, fontWeight: '600' },
  chipOnText: { color: c.onAccent },
  list: { padding: 16, paddingBottom: 8 },
  row: { marginBottom: 12, maxWidth: '82%' },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  bMine: { backgroundColor: c.accent, borderBottomRightRadius: 4 },
  bTheirs: { backgroundColor: c.card, borderBottomLeftRadius: 4, borderColor: c.border, borderWidth: 1 },
  tMine: { color: c.onAccent, fontSize: 15, lineHeight: 21 },
  tTheirs: { color: c.text, fontSize: 15, lineHeight: 21 },
  sender: { color: c.textMuted, fontSize: 11, marginBottom: 4, marginLeft: 4, fontWeight: '600' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginHorizontal: 4 },
  time: { color: c.textMuted, fontSize: 10 },
  tag: { backgroundColor: c.border, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 6 },
  tagText: { color: c.textSecondary, fontSize: 9, fontWeight: '700' },
  system: { color: c.textMuted, fontSize: 12, textAlign: 'center', marginVertical: 10, fontStyle: 'italic' },
  empty: { color: c.textMuted, textAlign: 'center', marginTop: 60 },
  bar: { flexDirection: 'row', padding: 12, backgroundColor: c.bar, borderTopColor: c.border, borderTopWidth: 1, alignItems: 'flex-end' },
  input: { flex: 1, backgroundColor: c.field, borderColor: c.border, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: c.text, fontSize: 15, maxHeight: 110 },
  send: { backgroundColor: c.accent, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 11, marginLeft: 8 },
  sendOff: { backgroundColor: c.border },
  sendText: { color: c.onAccent, fontWeight: '700', fontSize: 14 },
  err: { color: c.danger, fontSize: 12, textAlign: 'center', marginBottom: 6 },
}));


function clock(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen() {
  const s = useS();
  const { c: pal } = useTheme();
  const qc = useQueryClient();
  const router = useRouter();
  const { t } = useTranslation();
  const { draft } = useLocalSearchParams();
  const [text, setText] = useState(typeof draft === 'string' ? draft : '');
  const [loadRef, setLoadRef] = useState<string | undefined>();
  const scroller = useRef<ScrollView>(null);

  const { data: loads } = useQuery({ queryKey: ['loads'], queryFn: () => fetchLoads() });
  const { data, isLoading, error } = useQuery({
    queryKey: ['chat', loadRef ?? 'all'],
    queryFn: () => fetchChatMessages(loadRef ? { loadRef } : undefined),
  });

  const threadId = data?.threadId;
  const messages = [...(data?.messages ?? [])].reverse();

  useEffect(() => {
    if (!threadId) return;
    const ch = supabase
      .channel(`driver_messages:${threadId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'driver_messages', filter: `thread_id=eq.${threadId}` },
        () => qc.invalidateQueries({ queryKey: ['chat'] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [threadId]);

  useEffect(() => {
    const newest = data?.messages?.[0];
    if (newest?.created_at) markChatRead(newest.created_at).catch(() => {});
  }, [data?.messages?.[0]?.id]);

  const send = useMutation({
    mutationFn: () => sendChatMessage({
      body: text.trim(),
      loadRef,
      clientKey: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    }),
    onSuccess: () => {
      setText('');
      qc.invalidateQueries({ queryKey: ['chat'] });
    },
  });

  const ready = text.trim().length > 0 && !send.isPending;

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={s.back}>← {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={s.title}>{t('chat.title')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips}>
            <TouchableOpacity style={[s.chip, !loadRef && s.chipOn]} onPress={() => setLoadRef(undefined)}>
              <Text style={[s.chipText, !loadRef && s.chipOnText]}>{t('chat.all')}</Text>
            </TouchableOpacity>
            {(loads ?? []).map((l: any) => (
              <TouchableOpacity
                key={l.id}
                style={[s.chip, loadRef === l.id && s.chipOn]}
                onPress={() => setLoadRef(l.id)}
              >
                <Text style={[s.chipText, loadRef === l.id && s.chipOnText]}>{l.id}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView
          ref={scroller}
          style={s.container}
          contentContainerStyle={s.list}
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        >
          {isLoading && <ActivityIndicator color={pal.accent} style={{ marginTop: 40 }} />}
          {error && <Text style={s.err}>{(error as Error).message}</Text>}
          {!isLoading && !messages.length && (
            <Text style={s.empty}>{t('chat.empty')}</Text>
          )}

          {messages.map((m: any) => {
            if (m.sender === 'system') {
              return <Text key={m.id} style={s.system}>{m.body}</Text>;
            }
            const mine = m.sender === 'driver';
            return (
              <View key={m.id} style={[s.row, mine ? s.mine : s.theirs]}>
                {!mine && <Text style={s.sender}>{m.sender_name ?? t('chat.dispatch')}</Text>}
                <View style={[s.bubble, mine ? s.bMine : s.bTheirs]}>
                  <Text style={mine ? s.tMine : s.tTheirs}>
                    {m.deleted_at ? t('chat.deleted') : m.body}
                  </Text>
                </View>
                <View style={[s.meta, mine && { justifyContent: 'flex-end' }]}>
                  <Text style={s.time}>{clock(m.created_at)}</Text>
                  {m.load_ref && (
                    <View style={s.tag}><Text style={s.tagText}>{m.load_ref}</Text></View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>

        {send.error && <Text style={s.err}>{(send.error as Error).message}</Text>}

        <View style={s.bar}>
          <TextInput
            style={s.input}
            placeholder={loadRef ? t('chat.placeholderLoad', { load: loadRef }) : t('chat.placeholder')}
            placeholderTextColor={pal.textMuted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <TouchableOpacity style={[s.send, !ready && s.sendOff]} disabled={!ready} onPress={() => send.mutate()}>
            <Text style={s.sendText}>{send.isPending ? '...' : t('chat.send')}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
