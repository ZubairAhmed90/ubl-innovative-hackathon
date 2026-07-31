import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { INTEREST_CATEGORIES } from '../data/interests';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

const FREQUENCIES = [
  { id: 'realtime' as const, label: 'Real-time' },
  { id: 'hourly' as const, label: 'Hourly digest' },
  { id: 'daily' as const, label: 'Daily summary' },
];

export default function NotificationSettingsScreen() {
  const prefs =
    useAppStore((s) => s.notificationPrefs) || {
      locationAlerts: true,
      categoryIds: [] as string[],
      frequency: 'realtime' as const,
      quietHoursStart: '22:00',
      quietHoursEnd: '08:00',
      paused: false,
      enabled: true,
    };
  const setNotificationPrefs = useAppStore((s) => s.setNotificationPrefs);
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters) ?? 2000;

  const categoryIds = Array.isArray(prefs.categoryIds) ? prefs.categoryIds : [];

  const toggleCategory = (id: string) => {
    const next = categoryIds.includes(id)
      ? categoryIds.filter((c) => c !== id)
      : [...categoryIds, id];
    setNotificationPrefs({ categoryIds: next });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Feather name="chevron-left" size={22} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Notification settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Enable notifications</Text>
              <Text style={styles.rowBody}>Master switch for Smart Spending alerts</Text>
            </View>
            <Switch
              value={prefs.enabled}
              onValueChange={(enabled) => setNotificationPrefs({ enabled })}
              trackColor={{ true: theme.colors.navy, false: theme.colors.border }}
            />
          </Card>
        </FadeIn>

        <FadeIn delay={40}>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Location notifications</Text>
              <Text style={styles.rowBody}>
                Nearby offers within {Math.round(searchRadiusMeters / 1000) || 1} km radius
              </Text>
            </View>
            <Switch
              value={prefs.locationAlerts && prefs.enabled}
              disabled={!prefs.enabled || prefs.paused}
              onValueChange={(locationAlerts) =>
                setNotificationPrefs({ locationAlerts })
              }
              trackColor={{ true: theme.colors.navy, false: theme.colors.border }}
            />
          </Card>
        </FadeIn>

        <FadeIn delay={80}>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Pause alerts</Text>
              <Text style={styles.rowBody}>Temporarily stop all Smart Spending pushes</Text>
            </View>
            <Switch
              value={prefs.paused}
              onValueChange={(paused) => setNotificationPrefs({ paused })}
              trackColor={{ true: theme.colors.gold, false: theme.colors.border }}
            />
          </Card>
        </FadeIn>

        <Text style={styles.section}>Frequency</Text>
        <View style={styles.chips}>
          {FREQUENCIES.map((item) => {
            const active = prefs.frequency === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setNotificationPrefs({ frequency: item.id })}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>Quiet hours</Text>
        <Card>
          <Text style={styles.quiet}>
            {prefs.quietHoursStart} – {prefs.quietHoursEnd}
          </Text>
          <Text style={styles.rowBody}>
            No location alerts during quiet hours. You can adjust these times anytime.
          </Text>
          <View style={styles.quietRow}>
            {['21:00', '22:00', '23:00'].map((start) => (
              <Pressable
                key={start}
                style={[
                  styles.miniChip,
                  prefs.quietHoursStart === start && styles.chipActive,
                ]}
                onPress={() => setNotificationPrefs({ quietHoursStart: start })}
              >
                <Text
                  style={[
                    styles.chipText,
                    prefs.quietHoursStart === start && styles.chipTextActive,
                  ]}
                >
                  Start {start}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Text style={styles.section}>Categories</Text>
        <View style={styles.chips}>
          {INTEREST_CATEGORIES.map((item) => {
            const active = categoryIds.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleCategory(item.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.icon} {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Button
          label="Open system notification settings"
          variant="outline"
          onPress={() => {
            if (Platform.OS === 'ios') {
              Linking.openURL('app-settings:').catch(() => undefined);
            } else {
              Linking.openSettings().catch(() => undefined);
            }
          }}
        />
        <Button
          label="Disable Smart Spending alerts"
          variant="outline"
          onPress={() =>
            setNotificationPrefs({ enabled: false, paused: true, locationAlerts: false })
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: theme.spacing[16],
    paddingVertical: theme.spacing[8],
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[12],
    paddingBottom: theme.spacing[32],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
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
  section: {
    marginTop: theme.spacing[8],
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.softBlue,
    borderColor: theme.colors.navy,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  chipTextActive: { color: theme.colors.navy },
  quiet: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.navy,
    marginBottom: 6,
  },
  quietRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.softGray,
  },
});
