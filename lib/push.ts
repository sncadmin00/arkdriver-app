// Push notifications: ask permission, get the Expo push token and hand it to the
// server (POST /api/public/driver/push-tokens). The server already sends pushes
// to every active token; it just never received one from this app before.
//
// Everything is wrapped in try/catch and the native modules are required lazily:
// a missing native module (older dev build, simulator) or a refused permission
// must never crash the app or block sign-in.
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { apiClient } from '@/lib/api';
import { shouldSend } from '@/lib/pushCache';

const CACHE_KEY = 'ark_push_registered';

export async function registerForPush(userId: string): Promise<'sent' | 'unchanged' | 'skipped'> {
  try {
    // A build made before these packages were added has no native side; requiring
    // the JS would throw (and, in development, raise the red error screen).
    if (!requireOptionalNativeModule('ExpoDevice') || !requireOptionalNativeModule('ExpoPushTokenManager')) {
      return 'skipped';
    }
    const Device = require('expo-device');
    // Simulators and emulators cannot receive remote pushes.
    if (!Device.isDevice) return 'skipped';

    const Notifications = require('expo-notifications');

    // Show banners and play the sound while the app is open too.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return 'skipped';

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (!token) return 'skipped';

    const cached = await SecureStore.getItemAsync(CACHE_KEY);
    if (!shouldSend(cached, userId, token)) return 'unchanged';

    await apiClient.post('/api/public/driver/push-tokens', {
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      deviceName: Device.deviceName ?? Device.modelName ?? undefined,
    });
    await SecureStore.setItemAsync(CACHE_KEY, `${userId}:${token}`);
    return 'sent';
  } catch {
    return 'skipped';
  }
}
