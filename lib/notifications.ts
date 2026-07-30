import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

export const DEMO_CHANNEL_ID = 'hisaabai-offers';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowAlert: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationSetup(): Promise<boolean> {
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
}

export async function scheduleNearbyPurchaseDemo(): Promise<string> {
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

export function navigateFromNotificationData(data: Record<string, unknown> | undefined) {
  if (!data) return;
  if (data.screen === 'savings') {
    router.push('/(tabs)/savings');
  } else if (data.screen === 'offer' && typeof data.offerId === 'string') {
    router.push({ pathname: '/offer/[id]', params: { id: data.offerId } });
  } else if (data.screen === 'home') {
    router.push('/(tabs)');
  }
}

/** Wire once at app root — tap handling + cold-start resume */
export function attachNotificationListeners() {
  const responseSub = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      navigateFromNotificationData(
        response.notification.request.content.data as Record<string, unknown>
      );
    }
  );

  Notifications.getLastNotificationResponseAsync().then((response) => {
    if (!response) return;
    navigateFromNotificationData(
      response.notification.request.content.data as Record<string, unknown>
    );
  });

  return () => {
    responseSub.remove();
  };
}
