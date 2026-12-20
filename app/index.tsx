import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import supabase from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

export default function Index() {
  const { c: pal } = useTheme();
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
      setChecking(false);
    });
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, backgroundColor: pal.bg, justifyContent: 'center' }}>
        <ActivityIndicator color={pal.accent} />
      </View>
    );
  }

  return <Redirect href={signedIn ? '/(tabs)/home' : '/(auth)/login'} />;
}
