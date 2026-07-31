import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { BankBadge } from '../components/ui/BankBadge';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

export default function BetterCardScreen() {
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const current =
    uploadedCards.find((c) => c.bankId === 'ubl') || uploadedCards[0];

  const currentName = current?.cardName || 'UBL Classic';
  const currentTier = current?.tier || 'classic';
  const suggested =
    currentTier === 'platinum'
      ? {
          name: 'UBL Signature',
          fee: 15000,
          value: 42000,
          categories: ['Travel', 'Dining', 'Airport lounge'],
        }
      : currentTier === 'gold'
        ? {
            name: 'UBL Platinum',
            fee: 8000,
            value: 28000,
            categories: ['Dining', 'Fuel', 'Fashion'],
          }
        : {
            name: 'UBL Gold',
            fee: 4500,
            value: 18000,
            categories: ['Dining', 'Groceries', 'Fuel'],
          };

  const net = suggested.value - suggested.fee;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Feather name="chevron-left" size={22} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Better card opportunity</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Text style={styles.lead}>
            Based on your recent categories and nearby offers, another UBL card
            may deliver more relevant value.
          </Text>
        </FadeIn>

        <FadeIn delay={40}>
          <Text style={styles.section}>Current card</Text>
          <Card style={styles.cardRow}>
            <BankBadge bankId={current?.bankId || 'ubl'} size={42} />
            <View style={styles.copy}>
              <Text style={styles.name}>{currentName}</Text>
              <Text style={styles.meta}>
                {current ? `•••• ${current.last4}` : 'No UBL card linked yet'}
              </Text>
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={80}>
          <Text style={styles.section}>Suggested card</Text>
          <Card style={styles.suggest}>
            <Text style={styles.suggestName}>{suggested.name}</Text>
            <Text style={styles.suggestValue}>
              Potential annual value Rs {suggested.value.toLocaleString('en-PK')}
            </Text>
            <Text style={styles.fee}>
              Estimated annual fee Rs {suggested.fee.toLocaleString('en-PK')}
            </Text>
            <Text style={styles.net}>
              Net estimated upside Rs {net.toLocaleString('en-PK')}
            </Text>
            <View style={styles.tags}>
              {suggested.categories.map((c) => (
                <View key={c} style={styles.tag}>
                  <Text style={styles.tagText}>{c}</Text>
                </View>
              ))}
            </View>
          </Card>
        </FadeIn>

        <Button
          label="Apply or learn more"
          onPress={() =>
            Linking.openURL('https://www.ubldigital.com/').catch(() => undefined)
          }
        />
        <Button
          label="View missed savings first"
          variant="outline"
          onPress={() => router.push('/missed-savings')}
        />
        <Text style={styles.disclaimer}>
          Estimates only. Final eligibility and fees follow UBL product rules.
        </Text>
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
  lead: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  section: {
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1 },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  meta: { ...theme.typography.caption, marginTop: 3 },
  suggest: {
    backgroundColor: theme.colors.softBlue,
    gap: 6,
  },
  suggestName: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.navy,
  },
  suggestValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  fee: { ...theme.typography.caption },
  net: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.teal,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tag: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.navy,
  },
  disclaimer: {
    ...theme.typography.caption,
    textAlign: 'center',
    lineHeight: 18,
  },
});
