import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { theme } from '../constants/theme';
import {
  attachNotificationListeners,
  ensureNotificationSetup,
} from '../lib/notifications';
import { checkAndApplyOtaUpdate } from '../lib/ota';
import { bootstrapAppSession } from '../lib/session';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let detach: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        // Hydrate first — never reload OTA while store is still loading
        await bootstrapAppSession();
        if (Platform.OS !== 'web') {
          ensureNotificationSetup().catch(() => undefined);
        }
        detach = attachNotificationListeners();
      } catch {
        // Never block launch on bootstrap errors
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
      try {
        detach?.();
      } catch {
        // ignore
      }
    };
  }, []);

  // After UI is up, check for OTA in the background (safe reload)
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      checkAndApplyOtaUpdate({ delayMs: 800 }).catch(() => undefined);
    }, 2500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready]);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.background,
        }}
      >
        <StatusBar style="dark" />
        <ActivityIndicator color={theme.colors.navy} size="large" />
      </View>
    );
  }

  return (
    <AppErrorBoundary>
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
        <Stack.Screen name="notifications" options={{ presentation: 'card' }} />
        <Stack.Screen
          name="notification-settings"
          options={{ presentation: 'card' }}
        />
        <Stack.Screen name="filters" options={{ presentation: 'card' }} />
        <Stack.Screen name="missed-savings" options={{ presentation: 'card' }} />
        <Stack.Screen name="better-card" options={{ presentation: 'card' }} />
        <Stack.Screen
          name="redemption-confirm"
          options={{ presentation: 'card' }}
        />
        <Stack.Screen name="offer/[id]" options={{ presentation: 'card' }} />
      </Stack>
    </AppErrorBoundary>
  );
}
