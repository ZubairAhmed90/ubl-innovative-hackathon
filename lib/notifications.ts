import { Platform } from 'react-native';
import { router } from 'expo-router';

export const DEMO_CHANNEL_ID = 'hisaabai-offers';

type NotificationsModule = typeof import('expo-notifications');

let Notifications: NotificationsModule | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
  Notifications?.setNotificationHandler?.({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowAlert: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  Notifications = null;
}

export async function ensureNotificationSetup(): Promise<boolean> {
  if (!Notifications || Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(DEMO_CHANNEL_ID, {
        name: 'Card offers & alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1a4a8a',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });
    }

    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleNearbyPurchaseDemo(): Promise<string> {
  if (!Notifications) {
    throw new Error('Notifications unavailable');
  }
  const granted = await ensureNotificationSetup();
  if (!granted) {
    throw new Error('Notifications permission not granted');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'HisaabAI UBL',
      body: "You just spent Rs 4,200 at Cafe Flo. On your UBL card that's Rs 3,570 net — and the balance stays in your account till the 15th.",
      data: { screen: 'savings' },
      sound: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
      ...(Platform.OS === 'android' ? { channelId: DEMO_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      repeats: false,
    },
  });
}

export function navigateFromNotificationData(
  data: Record<string, unknown> | undefined
) {
  if (!data) return;
  try {
    if (data.screen === 'savings') {
      router.push('/(tabs)/savings');
    } else if (data.screen === 'explore') {
      router.push('/(tabs)/explore');
    } else if (data.screen === 'offer' && typeof data.offerId === 'string') {
      router.push({ pathname: '/offer/[id]', params: { id: data.offerId } });
    } else if (data.screen === 'radar') {
      router.push('/(tabs)/radar');
    } else if (data.screen === 'notifications') {
      router.push('/notifications');
    } else if (data.screen === 'home') {
      router.push('/(tabs)');
    }
  } catch {
    // navigation may fail before router is ready
  }
}

/** Wire once at app root — tap handling + cold-start resume */
export function attachNotificationListeners(): () => void {
  if (!Notifications) return () => undefined;

  try {
    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        navigateFromNotificationData(
          response.notification.request.content.data as Record<string, unknown>
        );
      }
    );

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!response) return;
        navigateFromNotificationData(
          response.notification.request.content.data as Record<string, unknown>
        );
      })
      .catch(() => undefined);

    return () => {
      try {
        responseSub.remove();
      } catch {
        // ignore
      }
    };
  } catch {
    return () => undefined;
  }
}
