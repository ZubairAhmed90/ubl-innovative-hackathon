import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Button } from '../../components/ui/Button';
import { INTEREST_CATEGORIES } from '../../data/interests';
import { theme } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

export default function InterestsScreen() {
  const saved = useAppStore((s) => s.interests) || [];
  const setInterests = useAppStore((s) => s.setInterests);
  const [selected, setSelected] = useState<string[]>(
    saved.length ? saved : ['dining', 'groceries', 'fuel']
  );

  const canContinue = selected.length > 0;
  const subtitle = useMemo(
    () =>
      selected.length
        ? `${selected.length} categories selected`
        : 'Pick at least one interest',
    [selected.length]
  );

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const onContinue = () => {
    setInterests(selected);
    router.push('/(auth)/search-radius');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Text style={styles.kicker}>PERSONALISE</Text>
          <Text style={styles.title}>What are you interested in?</Text>
          <Text style={styles.subtitle}>
            We use these preferences to rank nearby merchant offers. You can
            update them later in Settings.
          </Text>
          <Text style={styles.count}>{subtitle}</Text>
        </FadeIn>

        <View style={styles.grid}>
          {INTEREST_CATEGORIES.map((item, index) => {
            const active = selected.includes(item.id);
            return (
              <FadeIn key={item.id} delay={40 + index * 20} style={styles.cellWrap}>
                <Pressable
                  onPress={() => toggle(item.id)}
                  style={[styles.cell, active && styles.cellActive]}
                >
                  <Text style={styles.icon}>{item.icon}</Text>
                  <Text style={[styles.label, active && styles.labelActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              </FadeIn>
            );
          })}
        </View>

        <Button
          label="Continue"
          onPress={onContinue}
          disabled={!canContinue}
        />
        <Pressable
          onPress={() => {
            setInterests(selected.length ? selected : ['dining']);
            router.push('/(auth)/search-radius');
          }}
        >
          <Text style={styles.skip}>Skip for now</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[16],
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
  count: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[8],
  },
  cellWrap: { width: '48%' },
  cell: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing[16],
    paddingHorizontal: theme.spacing[12],
    alignItems: 'center',
    gap: 8,
  },
  cellActive: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  icon: { fontSize: 24 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  labelActive: { color: theme.colors.navy },
  skip: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
});
