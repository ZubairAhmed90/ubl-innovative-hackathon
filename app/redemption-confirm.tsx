import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { offers } from '../data/offers';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

export default function RedemptionConfirmScreen() {
  const params = useLocalSearchParams<{
    offerId?: string;
    amountSaved?: string;
    transactionAmount?: string;
    cardLast4?: string;
    merchantName?: string;
  }>();

  const redemptions = useAppStore((s) => s.redemptions);
  const latest = redemptions[0];
  const offer = offers.find((o) => o.id === (params.offerId || latest?.offerId));

  const merchantName =
    params.merchantName || latest?.merchantName || offer?.merchantName || 'Merchant';
  const amountSaved = Number(
    params.amountSaved || latest?.amountSaved || 0
  );
  const transactionAmount = Number(
    params.transactionAmount ||
      latest?.transactionAmount ||
      offer?.sampleAmount ||
      0
  );
  const cardLast4 = params.cardLast4 || latest?.cardLast4 || '----';

  const related = useMemo(
    () =>
      offers
        .filter((o) => o.id !== offer?.id && o.category === offer?.category)
        .slice(0, 2),
    [offer?.category, offer?.id]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <View style={styles.hero}>
            <View style={styles.check}>
              <Feather name="check" size={28} color={theme.colors.surface} />
            </View>
            <Text style={styles.title}>Offer redeemed successfully</Text>
            <Text style={styles.subtitle}>
              Transaction matched for {merchantName}
            </Text>
          </View>
        </FadeIn>

        <FadeIn delay={60}>
          <Card style={styles.summary}>
            <Row label="Merchant" value={merchantName} />
            <Row
              label="Transaction amount"
              value={`Rs ${transactionAmount.toLocaleString('en-PK')}`}
            />
            <Row
              label="Estimated saving"
              value={`Rs ${amountSaved.toLocaleString('en-PK')}`}
              emphasize
            />
            <Row label="Card used" value={`•••• ${cardLast4}`} />
          </Card>
        </FadeIn>

        {related.length > 0 ? (
          <FadeIn delay={100}>
            <Text style={styles.section}>Related offers</Text>
            {related.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.replace(`/offer/${item.id}`)}
              >
                <Card style={styles.related}>
                  <Text style={styles.emoji}>{item.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.relatedName}>{item.merchantName}</Text>
                    <Text style={styles.relatedMeta}>
                      {item.discountPercent}% off · {item.area}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={18}
                    color={theme.colors.textMuted}
                  />
                </Card>
              </Pressable>
            ))}
          </FadeIn>
        ) : null}

        <Button
          label="View monthly savings"
          onPress={() => router.replace('/(tabs)/savings')}
        />
        <Button
          label="Back to home"
          variant="outline"
          onPress={() => router.replace('/(tabs)')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, emphasize && styles.emphasize]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[12],
    paddingBottom: theme.spacing[32],
  },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 12 },
  check: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  summary: { gap: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: { ...theme.typography.caption },
  rowValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  emphasize: { color: theme.colors.navy, fontSize: 16 },
  section: {
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  related: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  emoji: { fontSize: 22 },
  relatedName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  relatedMeta: { ...theme.typography.caption, marginTop: 2 },
});
