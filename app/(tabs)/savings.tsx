import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { BankBadge } from '../../components/ui/BankBadge';
import { Card } from '../../components/ui/Card';
import { banks } from '../../data/banks';
import { offers } from '../../data/offers';
import { theme } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

export default function SavingsScreen() {
  const savingsTotal = useAppStore((s) => s.savingsTotal);
  const redemptions = useAppStore((s) => s.redemptions);
  const redemptionDisplayCount = useAppStore((s) => s.redemptionDisplayCount);
  const monthlyTrendPercent = useAppStore((s) => s.monthlyTrendPercent);

  const dealCount = Math.max(redemptionDisplayCount, redemptions.length);
  const average = dealCount > 0 ? Math.round(savingsTotal / dealCount) : 0;

  const byBank = banks
    .map((bank) => {
      const bankRedemptions = redemptions.filter((r) => {
        const offer = offers.find((o) => o.id === r.offerId);
        return offer?.bestBankId === bank.id;
      });
      const total = bankRedemptions.reduce((sum, r) => sum + r.amountSaved, 0);
      return { bank, count: bankRedemptions.length, total };
    })
    .filter((row) => row.count > 0);

  const bankTotal = byBank.reduce((sum, row) => sum + row.total, 0) || 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.caption}>Monthly report</Text>
              <Text style={styles.title}>August 2026</Text>
            </View>
            <View style={styles.dealsPill}>
              <Text style={styles.dealsText}>{dealCount} deals</Text>
            </View>
          </View>
        </FadeIn>

        {redemptions.length === 0 ? (
          <Card>
            <Text style={styles.empty}>
              Redeem an offer from the home screen to see it here
            </Text>
          </Card>
        ) : (
          <>
            <FadeIn delay={60}>
              <Card style={styles.heroCard} elevated={false}>
                <View style={styles.heroGlow} />
                <Text style={styles.heroLabel}>TOTAL SAVED THIS MONTH</Text>
                <Text style={styles.heroAmount}>
                  Rs {savingsTotal.toLocaleString('en-PK')}
                </Text>
                <View style={styles.statRow}>
                  <View style={styles.statChip}>
                    <Text style={styles.statLabel}>Avg per deal</Text>
                    <Text style={styles.statValue}>
                      Rs {average.toLocaleString('en-PK')}
                    </Text>
                  </View>
                  <View style={styles.statChip}>
                    <Text style={styles.statLabel}>Best month</Text>
                    <Text style={styles.statValue}>
                      +{monthlyTrendPercent}%
                    </Text>
                  </View>
                </View>
              </Card>
            </FadeIn>

            <FadeIn delay={100}>
              <Card style={styles.bankCard}>
                <View style={styles.bankHeader}>
                  <Text style={styles.sectionTitle}>Savings by bank</Text>
                  <Text style={styles.monthLabel}>August</Text>
                </View>
                {byBank.map(({ bank, count, total }) => (
                  <View key={bank.id} style={styles.bankRow}>
                    <View style={styles.bankTop}>
                      <BankBadge bankId={bank.id} size={32} />
                      <View style={styles.bankText}>
                        <Text style={styles.bankName}>
                          {bank.name}{' '}
                          <Text style={styles.dealCount}>{count} deals</Text>
                        </Text>
                      </View>
                      <Text style={styles.bankTotal}>
                        Rs {total.toLocaleString('en-PK')}
                      </Text>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            backgroundColor: bank.color,
                            width: `${(total / bankTotal) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </Card>
            </FadeIn>

            <View style={styles.recentHeader}>
              <Text style={styles.sectionTitle}>Recent redemptions</Text>
              <Text style={styles.seeAll}>See all</Text>
            </View>

            {redemptions.map((item, index) => {
              const offer = offers.find((o) => o.id === item.offerId);
              if (!offer) return null;
              return (
                <FadeIn key={`${item.offerId}-${index}`} delay={120 + index * 40}>
                  <Card style={styles.redemption}>
                    <View style={styles.redemptionRow}>
                      <View style={styles.icon}>
                        <Text style={styles.emoji}>{offer.icon}</Text>
                      </View>
                      <View style={styles.redemptionText}>
                        <Text style={styles.merchant}>{offer.merchantName}</Text>
                        <View style={styles.dateRow}>
                          <Text style={styles.date}>{item.date}</Text>
                          <BankBadge bankId={offer.bestBankId} size={16} />
                        </View>
                      </View>
                      <Text style={styles.amount}>
                        +{item.amountSaved.toLocaleString('en-PK')}
                      </Text>
                    </View>
                  </Card>
                </FadeIn>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[16],
    paddingBottom: theme.spacing[32],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  caption: {
    ...theme.typography.caption,
    fontWeight: '500',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginTop: 2,
    letterSpacing: -0.4,
  },
  dealsPill: {
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: theme.spacing[12],
    paddingVertical: theme.spacing[8],
    borderRadius: theme.radius.pill,
  },
  dealsText: {
    color: theme.colors.blue,
    fontWeight: '700',
    fontSize: 13,
  },
  heroCard: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy,
    overflow: 'hidden',
    padding: theme.spacing[20],
    ...theme.shadow.navy,
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: theme.colors.blue,
    opacity: 0.22,
  },
  heroLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '800',
    color: theme.colors.surface,
    marginVertical: theme.spacing[8],
    letterSpacing: -0.5,
  },
  statRow: {
    flexDirection: 'row',
    gap: theme.spacing[8],
  },
  statChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: theme.radius.md,
    padding: theme.spacing[12],
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
  },
  statValue: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.surface,
  },
  bankCard: {
    gap: theme.spacing[16],
  },
  bankHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  monthLabel: {
    ...theme.typography.caption,
    fontWeight: '500',
  },
  bankRow: {
    gap: theme.spacing[8],
  },
  bankTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[8],
  },
  bankText: { flex: 1 },
  bankName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  dealCount: {
    fontWeight: '400',
    color: theme.colors.textMuted,
  },
  bankTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  track: {
    height: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.softGray,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: theme.radius.pill,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAll: {
    color: theme.colors.blue,
    fontWeight: '700',
    fontSize: 13,
  },
  redemption: {
    paddingVertical: theme.spacing[12],
  },
  redemptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.softGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 20 },
  redemptionText: { flex: 1 },
  merchant: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  date: {
    ...theme.typography.caption,
  },
  amount: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.teal,
  },
  empty: {
    ...theme.typography.subtitle,
    textAlign: 'center',
  },
});
