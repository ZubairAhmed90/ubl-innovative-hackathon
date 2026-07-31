import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { theme } from '../../constants/theme';
import { ensureNotificationSetup } from '../../lib/notifications';
import { useAppStore } from '../../store/useAppStore';

export default function ConsentScreen() {
  const setConsent = useAppStore((s) => s.setConsent);

  const finish = (opts: {
    location: boolean;
    notifications: boolean;
    mapOnly: boolean;
  }) => {
    setConsent({
      location: opts.location,
      notifications: opts.notifications,
      mapOnly: opts.mapOnly,
      completed: true,
    });
    router.push('/(auth)/interests');
  };

  const enableBoth = async () => {
    let locationOk = false;
    let notificationsOk = false;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      locationOk = status === 'granted';
    } catch {
      locationOk = false;
    }
    try {
      if (Platform.OS !== 'web') {
        await ensureNotificationSetup();
        notificationsOk = true;
      }
    } catch {
      notificationsOk = false;
    }
    if (!locationOk) {
      Alert.alert(
        'Location still off',
        'You can continue with map-only mode and enable location later in Settings.'
      );
    }
    finish({
      location: locationOk,
      notifications: notificationsOk,
      mapOnly: !locationOk,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Text style={styles.kicker}>PRIVACY & CONSENT</Text>
          <Text style={styles.title}>Help us show the right offers</Text>
          <Text style={styles.subtitle}>
            Smart Spending uses location and optional alerts so nearby UBL deals
            reach you at the right moment. You can change this anytime.
          </Text>
        </FadeIn>

        <FadeIn delay={60}>
          <Card style={styles.row}>
            <View style={styles.icon}>
              <Feather name="map-pin" size={18} color={theme.colors.navy} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Location</Text>
              <Text style={styles.rowBody}>
                Find merchants near you and rank offers by distance within your
                chosen radius.
              </Text>
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={100}>
          <Card style={styles.row}>
            <View style={styles.icon}>
              <Feather name="bell" size={18} color={theme.colors.navy} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Notifications</Text>
              <Text style={styles.rowBody}>
                Get timely reminders for eligible nearby offers. Quiet hours and
                pause controls are available later.
              </Text>
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={140}>
          <Card style={styles.row}>
            <View style={styles.icon}>
              <Feather name="shield" size={18} color={theme.colors.navy} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>How data is used</Text>
              <Text style={styles.rowBody}>
                Location and card eligibility are used only to personalise offers.
                You can disable Smart Spending features in Settings.
              </Text>
            </View>
          </Card>
        </FadeIn>

        <View style={styles.actions}>
          <Button label="Enable location & notifications" onPress={enableBoth} />
          <Button
            label="Continue with map only"
            variant="outline"
            onPress={() =>
              finish({ location: false, notifications: false, mapOnly: true })
            }
          />
          <Pressable
            onPress={() =>
              finish({ location: false, notifications: false, mapOnly: true })
            }
          >
            <Text style={styles.skip}>Not now</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              Linking.openURL('https://www.ubldigital.com/').catch(() => undefined)
            }
          >
            <Text style={styles.privacy}>Privacy guidance</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[8],
    paddingBottom: theme.spacing[32],
  },
  kicker: {
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  title: {
    marginTop: 6,
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 8,
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing[12],
    alignItems: 'flex-start',
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1 },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  rowBody: {
    marginTop: 4,
    ...theme.typography.caption,
    lineHeight: 18,
  },
  actions: {
    marginTop: theme.spacing[12],
    gap: theme.spacing[8],
  },
  skip: {
    textAlign: 'center',
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  privacy: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.navy,
    textDecorationLine: 'underline',
  },
});
