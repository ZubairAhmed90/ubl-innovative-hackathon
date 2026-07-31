import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { banks } from '../data/banks';
import { FALLBACK_CATEGORIES_LABELS } from '../lib/offerFilters';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

const SORTS = [
  { id: 'distance' as const, label: 'Distance' },
  { id: 'discount' as const, label: 'Highest discount' },
  { id: 'expiring' as const, label: 'Expiring soon' },
];

const UBL_BANKS = banks.filter((bank) => bank.id === 'ubl');

export default function FiltersScreen() {
  const filters = useAppStore((s) => s.offerFilters) || {
    sortBy: 'distance' as const,
    eligibleOnly: false,
    expiringSoon: false,
    featuredOnly: false,
    bankId: null as string | null,
  };
  const setOfferFilters = useAppStore((s) => s.setOfferFilters);
  const resetOfferFilters = useAppStore((s) => s.resetOfferFilters);
  const interests = useAppStore((s) => s.interests) || [];
  const setInterests = useAppStore((s) => s.setInterests);
  const setSelectedCategory = useAppStore((s) => s.setSelectedCategory);

  // Keep filter bank scoped to UBL only (drop legacy HBL/Meezan/Askari selections)
  const bankId = filters.bankId === 'ubl' ? 'ubl' : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Feather name="chevron-left" size={22} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Filters</Text>
        <Pressable onPress={resetOfferFilters}>
          <Text style={styles.reset}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Text style={styles.section}>Sort by</Text>
          <View style={styles.chips}>
            {SORTS.map((item) => {
              const active = filters.sortBy === item.id;
              return (
                <Pressable
                  key={item.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setOfferFilters({ sortBy: item.id })}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FadeIn>

        <FadeIn delay={40}>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Eligible with my card</Text>
              <Text style={styles.rowBody}>Only show offers your linked cards can use</Text>
            </View>
            <Switch
              value={filters.eligibleOnly}
              onValueChange={(eligibleOnly) => setOfferFilters({ eligibleOnly })}
              trackColor={{ true: theme.colors.navy, false: theme.colors.border }}
            />
          </Card>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Expiring soon</Text>
              <Text style={styles.rowBody}>Prioritise offers ending this month</Text>
            </View>
            <Switch
              value={filters.expiringSoon}
              onValueChange={(expiringSoon) => setOfferFilters({ expiringSoon })}
              trackColor={{ true: theme.colors.navy, false: theme.colors.border }}
            />
          </Card>
          <Card style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Featured merchants</Text>
              <Text style={styles.rowBody}>Sponsored and featured partners first</Text>
            </View>
            <Switch
              value={filters.featuredOnly}
              onValueChange={(featuredOnly) => setOfferFilters({ featuredOnly })}
              trackColor={{ true: theme.colors.navy, false: theme.colors.border }}
            />
          </Card>
        </FadeIn>

        <Text style={styles.section}>Card / bank</Text>
        <View style={styles.chips}>
          <Pressable
            style={[styles.chip, !bankId && styles.chipActive]}
            onPress={() => setOfferFilters({ bankId: null })}
          >
            <Text style={[styles.chipText, !bankId && styles.chipTextActive]}>
              Any UBL card
            </Text>
          </Pressable>
          {UBL_BANKS.map((bank) => {
            const active = bankId === bank.id;
            return (
              <Pressable
                key={bank.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() =>
                  setOfferFilters({ bankId: active ? null : bank.id })
                }
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {bank.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>Category focus</Text>
        <View style={styles.chips}>
          {FALLBACK_CATEGORIES_LABELS.map((item) => {
            const active = interests.includes(item.interestId);
            return (
              <Pressable
                key={item.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  const next = active
                    ? interests.filter((x) => x !== item.interestId)
                    : [...interests, item.interestId];
                  setInterests(next.length ? next : [item.interestId]);
                  setSelectedCategory(item.id);
                }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.icon} {item.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Button
          label="Apply filters"
          onPress={() => router.back()}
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
    paddingHorizontal: theme.spacing[16],
    paddingVertical: theme.spacing[8],
    gap: 8,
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
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  reset: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[12],
    paddingBottom: theme.spacing[32],
  },
  section: {
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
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
  },
});
