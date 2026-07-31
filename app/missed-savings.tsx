import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { offers } from '../data/offers';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

const MISSED = [
  {
    id: 'm1',
    category: 'Cafe & Restaurant',
    pastMerchant: 'Local cafe visit',
    pastAmount: 3800,
    offerId: 'cafe-flo',
    daysAgo: 4,
  },
  {
    id: 'm2',
    category: 'Fuel',
    pastMerchant: 'Petrol fill-up',
    pastAmount: 5200,
    offerId: 'fuel-go',
    daysAgo: 9,
  },
  {
    id: 'm3',
    category: 'Footwear & Fashion',
    pastMerchant: 'Weekend shopping',
    pastAmount: 6900,
    offerId: 'urban-sole',
    daysAgo: 12,
  },
];

export default function MissedSavingsScreen() {
  const uploadedCards = useAppStore((s) => s.uploadedCards);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Feather name="chevron-left" size={22} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Missed-savings insights</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <Text style={styles.lead}>
            Comparable past transactions where a nearby UBL offer could have
            reduced what you paid.
          </Text>
        </FadeIn>

        {MISSED.map((item, index) => {
          const offer = offers.find((o) => o.id === item.offerId);
          if (!offer) return null;
          const estimate = Math.round(
            (item.pastAmount * offer.discountPercent) / 100
          );
          const card =
            uploadedCards.find((c) => c.bankId === offer.bestBankId) ||
            uploadedCards[0];

          return (
            <FadeIn key={item.id} delay={60 + index * 40}>
              <Card style={styles.card}>
                <View style={styles.top}>
                  <Text style={styles.emoji}>{offer.icon}</Text>
                  <View style={styles.meta}>
                    <Text style={styles.category}>{item.category}</Text>
                    <Text style={styles.past}>
                      {item.pastMerchant} · Rs{' '}
                      {item.pastAmount.toLocaleString('en-PK')} · {item.daysAgo}d
                      ago
                    </Text>
                  </View>
                  <Badge label={`~Rs ${estimate}`} />
                </View>
                <Text style={styles.compare}>
                  Comparable offer: {offer.merchantName} · {offer.discountPercent}%
                  off
                </Text>
                <Text style={styles.cardLine}>
                  Eligible card:{' '}
                  {card
                    ? `${card.cardName} · •••• ${card.last4}`
                    : 'Link a matching card'}
                </Text>
                <Button
                  label="View offer"
                  variant="outline"
                  onPress={() => router.push(`/offer/${offer.id}`)}
                />
              </Card>
            </FadeIn>
          );
        })}

        <Card style={styles.disclaimer}>
          <Feather name="info" size={16} color={theme.colors.navy} />
          <Text style={styles.disclaimerText}>
            Estimates only. We may not know the exact item. The MVP uses merchant,
            category, amount, and comparable offers. Actual savings depend on
            offer conditions and card eligibility.
          </Text>
        </Card>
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
    marginBottom: 4,
  },
  card: { gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emoji: { fontSize: 28 },
  meta: { flex: 1 },
  category: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  past: {
    marginTop: 2,
    ...theme.typography.caption,
  },
  compare: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  cardLine: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.navy,
  },
  disclaimer: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: theme.colors.softBlue,
  },
  disclaimerText: {
    flex: 1,
    ...theme.typography.caption,
    lineHeight: 18,
  },
});
