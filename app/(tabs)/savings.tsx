import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { BankBadge } from '../../components/ui/BankBadge';
import { Card } from '../../components/ui/Card';
import { theme } from '../../constants/theme';
import { api } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';
import { offers as localOffers } from '../../data/offers';
import { interestIdsMatchingOfferCategory } from '../../data/interests';
import { INTEREST_CATEGORIES } from '../../data/interests';

function visibleCategoryCount(redemptions: { offerId: string }[]) {
  return Math.max(redemptions.length * 2, 6);
}

function topCategoriesFromRedemptions(redemptions: { offerId: string }[]) {
  const counts = new Map<string, number>();
  for (const row of redemptions) {
    const offer = localOffers.find((o) => o.id === row.offerId);
    const ids = interestIdsMatchingOfferCategory(offer?.category || 'dining');
    for (const id of ids) {
      counts.set(id, (counts.get(id) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => INTEREST_CATEGORIES.find((c) => c.id === id)?.label || id);
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryStat}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

type BankRow = {
  bankId: string;
  bankName: string;
  bankColor: string;
  count: number;
  total: number;
};

type RecentRow = {
  id?: string;
  offerId: string;
  amountSaved: number;
  date: string;
  merchantName?: string;
  bankId?: string;
  icon?: string;
};

export default function SavingsScreen() {
  const storeTotal = useAppStore((s) => s.savingsTotal);
  const storeRedemptions = useAppStore((s) => s.redemptions);
  const storeTrend = useAppStore((s) => s.monthlyTrendPercent);
  const periodLabel = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const monthShort = new Date().toLocaleDateString('en-US', { month: 'long' });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalSaved, setTotalSaved] = useState(storeTotal);
  const [dealCount, setDealCount] = useState(storeRedemptions.length);
  const [average, setAverage] = useState(0);
  const [trend, setTrend] = useState(storeTrend);
  const [byBank, setByBank] = useState<BankRow[]>([]);
  const [recent, setRecent] = useState<RecentRow[]>([]);

  const load = useCallback(async () => {
    try {
      const [summary, redemptions] = await Promise.all([
        api.getSavingsSummary(),
        api.getRedemptions().catch(() => null),
      ]);
      setTotalSaved(summary.totalSaved ?? 0);
      setDealCount(summary.dealCount ?? 0);
      setAverage(summary.averagePerDeal ?? 0);
      setTrend(summary.monthlyTrendPercent ?? storeTrend);
      setByBank(summary.byBank || []);
      const recentRows = summary.recent?.length
        ? summary.recent
        : Array.isArray(redemptions)
          ? redemptions
          : [];
      setRecent(recentRows || []);
      if (Array.isArray(redemptions)) {
        useAppStore.getState().setRedemptions(
          redemptions.map((r: any) => ({
            offerId: r.offerId,
            amountSaved: r.amountSaved,
            date: r.date || r.createdAt,
          }))
        );
      }
    } catch {
      const dealCountLocal = storeRedemptions.length;
      setTotalSaved(storeTotal);
      setDealCount(dealCountLocal);
      setAverage(
        dealCountLocal > 0 ? Math.round(storeTotal / dealCountLocal) : 0
      );
      setTrend(storeTrend);
      setByBank([]);
      setRecent(
        storeRedemptions.map((r) => ({
          offerId: r.offerId,
          amountSaved: r.amountSaved,
          date: r.date,
        }))
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [storeRedemptions, storeTotal, storeTrend]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  const bankTotal = byBank.reduce((sum, row) => sum + row.total, 0) || 1;

  const monthlyExtras = useMemo(() => {
    const viewedEstimate = Math.max(dealCount * 3, visibleCategoryCount(storeRedemptions));
    const topCategories = topCategoriesFromRedemptions(storeRedemptions);
    return {
      viewed: viewedEstimate,
      redeemed: dealCount,
      categories: topCategories,
    };
  }, [dealCount, storeRedemptions]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={theme.colors.navy}
          />
        }
      >
        <FadeIn>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.caption}>Monthly report</Text>
              <Text style={styles.title}>{periodLabel}</Text>
            </View>
            <View style={styles.dealsPill}>
              <Text style={styles.dealsText}>{dealCount} deals</Text>
            </View>
          </View>
        </FadeIn>

        {loading ? (
          <ActivityIndicator color={theme.colors.navy} style={{ marginTop: 24 }} />
        ) : recent.length === 0 && byBank.length === 0 ? (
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
                  Rs {totalSaved.toLocaleString('en-PK')}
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
                    <Text style={styles.statValue}>+{trend}%</Text>
                  </View>
                </View>
              </Card>
            </FadeIn>

            <FadeIn delay={80}>
              <Card style={styles.summaryGrid}>
                <SummaryStat label="Offers viewed" value={String(monthlyExtras.viewed)} />
                <SummaryStat label="Redeemed" value={String(monthlyExtras.redeemed)} />
                <SummaryStat
                  label="Est. savings"
                  value={`Rs ${totalSaved.toLocaleString('en-PK')}`}
                />
              </Card>
              {monthlyExtras.categories.length > 0 ? (
                <View style={styles.catWrap}>
                  <Text style={styles.sectionTitle}>Most-used categories</Text>
                  <View style={styles.catRow}>
                    {monthlyExtras.categories.map((c) => (
                      <View key={c} style={styles.catChip}>
                        <Text style={styles.catText}>{c}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
              <View style={styles.links}>
                <Pressable
                  style={styles.linkChip}
                  onPress={() => router.push('/better-card')}
                >
                  <Feather name="credit-card" size={14} color={theme.colors.navy} />
                  <Text style={styles.linkText}>Card value / upgrade</Text>
                </Pressable>
                <Pressable
                  style={styles.linkChip}
                  onPress={() => router.push('/missed-savings')}
                >
                  <Feather name="alert-circle" size={14} color={theme.colors.navy} />
                  <Text style={styles.linkText}>Better opportunities</Text>
                </Pressable>
              </View>
            </FadeIn>

            {byBank.length > 0 ? (
              <FadeIn delay={100}>
                <Card style={styles.bankCard}>
                  <View style={styles.bankHeader}>
                    <Text style={styles.sectionTitle}>Savings by bank</Text>
                    <Text style={styles.monthLabel}>{monthShort}</Text>
                  </View>
                  {byBank.map((row) => (
                    <View key={row.bankId} style={styles.bankRow}>
                      <View style={styles.bankTop}>
                        <BankBadge bankId={row.bankId} size={32} />
                        <View style={styles.bankText}>
                          <Text style={styles.bankName}>
                            {row.bankName}{' '}
                            <Text style={styles.dealCount}>
                              {row.count} deals
                            </Text>
                          </Text>
                        </View>
                        <Text style={styles.bankTotal}>
                          Rs {row.total.toLocaleString('en-PK')}
                        </Text>
                      </View>
                      <View style={styles.track}>
                        <View
                          style={[
                            styles.fill,
                            {
                              backgroundColor: row.bankColor,
                              width: `${(row.total / bankTotal) * 100}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                </Card>
              </FadeIn>
            ) : null}

            <View style={styles.recentHeader}>
              <Text style={styles.sectionTitle}>Recent redemptions</Text>
            </View>

            {recent.map((item, index) => (
              <FadeIn
                key={item.id || `${item.offerId}-${index}`}
                delay={120 + index * 40}
              >
                <Card style={styles.redemption}>
                  <View style={styles.redemptionRow}>
                    <View style={styles.icon}>
                      <Text style={styles.emoji}>{item.icon || '💳'}</Text>
                    </View>
                    <View style={styles.redemptionText}>
                      <Text style={styles.merchant}>
                        {item.merchantName || item.offerId}
                      </Text>
                      <View style={styles.dateRow}>
                        <Text style={styles.date}>{item.date}</Text>
                        {item.bankId ? (
                          <BankBadge bankId={item.bankId} size={16} />
                        ) : null}
                      </View>
                    </View>
                    <Text style={styles.amount}>
                      +{item.amountSaved.toLocaleString('en-PK')}
                    </Text>
                  </View>
                </Card>
              </FadeIn>
            ))}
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
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryStat: {
    flex: 1,
    gap: 4,
  },
  summaryLabel: {
    ...theme.typography.caption,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.navy,
  },
  catWrap: { gap: 8 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.navy,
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
