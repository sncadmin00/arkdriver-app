import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import supabase from '@/lib/supabase';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/lib/theme';

const useS = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.bg, paddingHorizontal: 24, justifyContent: 'center' },
  logoText: { fontSize: 32, fontWeight: 'bold', color: c.text, marginBottom: 48, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, marginBottom: 16, color: c.text, backgroundColor: c.card },
  button: { backgroundColor: c.accent, borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: c.onAccent, fontSize: 16, fontWeight: '600' },
  errorText: { color: c.danger, marginTop: 8 },
}));


export default function LoginScreen() {
  const styles = useS();
  const { c: pal } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.message);
      } else {
        router.replace('/(tabs)/home');
      }
    } catch (err) {
      setError(t('auth.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logoText}>{t('auth.title')}</Text>
      <TextInput style={styles.input} placeholder={t("auth.email")} placeholderTextColor={pal.textMuted} value={email} onChangeText={setEmail} keyboardType="email-address" editable={!loading} />
      <TextInput style={styles.input} placeholder={t("auth.password")} placeholderTextColor={pal.textMuted} value={password} onChangeText={setPassword} secureTextEntry editable={!loading} />
      {error && <Text style={styles.errorText}>{error}</Text>}
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color={pal.onAccent} /> : <Text style={styles.buttonText}>{t('auth.login')}</Text>}
      </TouchableOpacity>
    </View>
  );
}
