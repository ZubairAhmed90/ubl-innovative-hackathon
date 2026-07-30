import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { theme } from '../constants/theme';
import {
  attachNotificationListeners,
  ensureNotificationSetup,
} from '../lib/notifications';

async function checkForOtaUpdate() {
  if (__DEV__) return;

  try {
    const update = await Updates.checkForUpdateAsync();
    if (update.isAvailable) {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    }
  } catch {
    // OTA is best-effort; don't block app launch if the check fails.
  }
}

export default function RootLayout() {
  useEffect(() => {
    checkForOtaUpdate();
    if (Platform.OS !== 'web') {
      ensureNotificationSetup().catch(() => undefined);
    }
    const detach = attachNotificationListeners();
    return detach;
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="upload-card" options={{ presentation: 'card' }} />
        <Stack.Screen name="offer/[id]" options={{ presentation: 'card' }} />
      </Stack>
    </>
  );
}
