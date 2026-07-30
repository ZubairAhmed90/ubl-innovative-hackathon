import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { DEMO_COORDS, theme } from '../../constants/theme';
import { banks } from '../../data/banks';
import { offers as localOffers } from '../../data/offers';
import { distanceMeters as haversineMeters, formatDistance, formatRadius } from '../../lib/distance';
import { api } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';

type Category = {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  matchingOfferCount: number;
};

type PersonalizedOffer = {
  id: string;
  merchantName: string;
  categoryId: string;
  categoryName: string;
  discountPercent: number;
  bankName: string;
  bankColor: string;
  requiredTier: string;
  icon: string;
  distanceMeters: number;
  estimatedSave: number;
  matchedCard: { name: string; tier: string; last4: string };
  area: string;
};

const FALLBACK_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food & Dining', icon: '🍽️', sortOrder: 1, matchingOfferCount: 0 },
  { id: 'clothes', name: 'Clothes & Fashion', icon: '👗', sortOrder: 2, matchingOfferCount: 0 },
  { id: 'spa-salon', name: 'Spa & Salon', icon: '💅', sortOrder: 3, matchingOfferCount: 0 },
  { id: 'grocery', name: 'Grocery', icon: '🛒', sortOrder: 4, matchingOfferCount: 0 },
  { id: 'fuel', name: 'Fuel', icon: '⛽', sortOrder: 5, matchingOfferCount: 0 },
];

function categoryIdFromLabel(label: string): string {
  const l = label.toLowerCase();
  if (l.includes('cafe') || l.includes('food') || l.includes('restaurant')) {
    return 'food';
  }
  if (l.includes('fashion') || l.includes('footwear') || l.includes('clothes')) {
    return 'clothes';
  }
  if (l.includes('spa') || l.includes('salon')) return 'spa-salon';
  if (l.includes('grocery') || l.includes('mart')) return 'grocery';
  if (l.includes('fuel')) return 'fuel';
  return 'food';
}

export default function ExploreScreen() {
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const currentUser = useAppStore((s) => s.currentUser);
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters) ?? 2000;
  const setSelectedCategory = useAppStore((s) => s.setSelectedCategory);
  const setUserProfile = useAppStore((s) => s.setUserProfile);
  const setUploadedCards = useAppStore((s) => s.setUploadedCards);

  const [categories, setCategories] = useState<Category[]>([]);
  const [offers, setOffers] = useState<PersonalizedOffer[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);

  const buildLocalOffers = useCallback(
    (categoryId?: string | null): PersonalizedOffer[] => {
      const bankIds = new Set(uploadedCards.map((c) => c.bankId));
      return localOffers
        .filter((o) => bankIds.size === 0 || bankIds.has(o.bestBankId))
        .map((o) => {
          const bank = banks.find((b) => b.id === o.bestBankId);
          const card =
            uploadedCards.find((c) => c.bankId === o.bestBankId) ||
            uploadedCards[0];
          const catId = categoryIdFromLabel(o.category);
          return {
            id: o.id,
            merchantName: o.merchantName,
            categoryId: catId,
            categoryName: o.category,
            discountPercent: o.discountPercent,
            bankName: bank?.name || o.bestBankId,
            bankColor: bank?.color || theme.colors.navy,
            requiredTier: card?.tier || 'classic',
            icon: o.icon,
            distanceMeters: Math.round(
              haversineMeters(
                DEMO_COORDS.lat,
                DEMO_COORDS.lng,
                o.latitude,
                o.longitude
              )
            ),
            estimatedSave: Math.round(
              (o.sampleAmount * o.discountPercent) / 100
            ),
            matchedCard: {
              name: card?.cardName || bank?.name || 'Card',
              tier: card?.tier || 'classic',
              last4: card?.last4 || '0000',
            },
            area: o.area,
          };
        })
        .filter((o) => !categoryId || o.categoryId === categoryId);
    },
    [uploadedCards]
  );

  const load = useCallback(
    async (categoryId?: string | null) => {
      try {
        const [dashboard, personalized, profile, cards] = await Promise.all([
          api.getCategoryDashboard(),
          api.getPersonalizedOffers(categoryId || undefined),
          api.getProfile().catch(() => null),
          api.getUserCards().catch(() => null),
        ]);
        setOffline(false);
        setCategories(dashboard as Category[]);
        setOffers((personalized as { offers?: PersonalizedOffer[] }).offers || []);
        if (Array.isArray(cards)) {
          setUploadedCards(cards as Parameters<typeof setUploadedCards>[0]);
        }
        if (profile) {
          const p = profile as {
            name?: string;
            phone?: string;
            monthlySpend?: number;
            area?: string;
          };
          setUserProfile({
            name: p.name,
            phone: p.phone,
            monthlySpend: p.monthlySpend,
            area: p.area,
          });
        }
      } catch {
        setOffline(true);
        const local = buildLocalOffers(categoryId);
        const counts = FALLBACK_CATEGORIES.map((c) => ({
          ...c,
          matchingOfferCount: local.filter((o) => o.categoryId === c.id).length,
        }));
        setCategories(counts);
        setOffers(local);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildLocalOffers, setUploadedCards, setUserProfile]
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(selectedCategoryId);
    }, [load, selectedCategoryId])
  );

  const onSelectCategory = (id: string) => {
    const next = selectedCategoryId === id ? null : id;
    setSelectedCategoryId(next);
    setSelectedCategory(next);
    setLoading(true);
    load(next);
  };

  const visibleOffers = offers.filter(
    (o) => (o.distanceMeters ?? 0) <= searchRadiusMeters
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={visibleOffers}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load(selectedCategoryId);
            }}
            tintColor={theme.colors.navy}
          />
        }
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <FadeIn>
            <Text style={styles.caption}>Dashboard</Text>
            <Text style={styles.title}>Offers for your cards</Text>
            <Text style={styles.sub}>
              Based on {uploadedCards[0]?.cardName || 'your linked cards'}
              {currentUser.area ? ` · ${currentUser.area}` : ''}
              {` · within ${formatRadius(searchRadiusMeters)}`}
              {offline ? ' · offline demo' : ''}
            </Text>

            <Pressable
              style={styles.uploadCta}
              onPress={() => router.push('/upload-card')}
            >
              <Feather name="plus-circle" size={18} color={theme.colors.navy} />
              <Text style={styles.uploadCtaText}>Upload another card</Text>
            </Pressable>

            <Text style={styles.section}>Categories</Text>
            <View style={styles.categoryGrid}>
              {categories.map((category) => {
                const active = selectedCategoryId === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => onSelectCategory(category.id)}
                    style={[styles.categoryCard, active && styles.categoryCardActive]}
                  >
                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {category.name}
                    </Text>
                    <Text style={styles.categoryCount}>
                      {category.matchingOfferCount} offers
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.section}>
                {selectedCategoryId
                  ? categories.find((c) => c.id === selectedCategoryId)?.name || 'Offers'
                  : 'Personalized near you'}
              </Text>
              {selectedCategoryId ? (
                <Pressable onPress={() => onSelectCategory(selectedCategoryId)}>
                  <Text style={styles.clear}>Clear</Text>
                </Pressable>
              ) : null}
            </View>

            {loading ? (
              <ActivityIndicator color={theme.colors.navy} style={{ marginVertical: 20 }} />
            ) : null}
          </FadeIn>
        }
        renderItem={({ item, index }) => (
          <FadeIn delay={40 + index * 30}>
            <Pressable
              style={({ pressed }) => [
                styles.offerPress,
                pressed && styles.offerPressed,
              ]}
              onPress={() =>
                router.push({ pathname: '/offer/[id]', params: { id: item.id } })
              }
            >
              <Card style={styles.offerCard}>
                <View style={styles.offerRow}>
                  <View style={styles.offerIcon}>
                    <Text style={styles.emoji}>{item.icon}</Text>
                  </View>
                  <View style={styles.offerBody}>
                    <View style={styles.offerTop}>
                      <Text style={styles.merchant}>{item.merchantName}</Text>
                      <Badge label={`${item.discountPercent}% off`} />
                    </View>
                    <Text style={styles.meta}>
                      {item.categoryName} ·{' '}
                      {formatDistance(item.distanceMeters)} · {item.area}
                    </Text>
                    <View style={styles.matchRow}>
                      <View
                        style={[styles.dot, { backgroundColor: item.bankColor }]}
                      />
                      <Text style={styles.matchText}>
                        {item.matchedCard.name} · •••• {item.matchedCard.last4}
                      </Text>
                    </View>
                    <Text style={styles.save}>
                      Save ~Rs {item.estimatedSave.toLocaleString('en-PK')}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={theme.colors.textMuted} />
                </View>
              </Card>
            </Pressable>
          </FadeIn>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          !loading ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Feather name="search" size={22} color={theme.colors.navy} />
              </View>
              <Text style={styles.emptyTitle}>No matching offers</Text>
              <Text style={styles.emptySub}>
                {uploadedCards.length === 0
                  ? 'Upload a card to unlock personalized Food, Clothes, and Spa deals.'
                  : `Nothing within ${formatRadius(searchRadiusMeters)}. Widen your radius in Settings or try another category.`}
              </Text>
              <Pressable
                style={styles.emptyCta}
                onPress={() =>
                  router.push(
                    uploadedCards.length === 0
                      ? '/upload-card'
                      : '/(tabs)/profile'
                  )
                }
              >
                <Text style={styles.emptyCtaText}>
                  {uploadedCards.length === 0
                    ? 'Upload a card'
                    : 'Adjust radius'}
                </Text>
              </Pressable>
            </Card>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing[20], paddingBottom: 40 },
  caption: { ...theme.typography.caption, fontWeight: '500' },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  sub: {
    ...theme.typography.subtitle,
    marginTop: theme.spacing[8],
    lineHeight: 21,
  },
  uploadCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: theme.spacing[16],
    marginBottom: theme.spacing[8],
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
  },
  uploadCtaText: { color: theme.colors.navy, fontWeight: '700' },
  section: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginTop: theme.spacing[16],
    marginBottom: theme.spacing[12],
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clear: { color: theme.colors.blue, fontWeight: '700', marginTop: 4 },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    width: '31%',
    minWidth: 100,
    flexGrow: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: 12,
    ...theme.shadow.card,
  },
  categoryCardActive: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  categoryIcon: { fontSize: 22, marginBottom: 6 },
  categoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    minHeight: 32,
  },
  categoryCount: {
    ...theme.typography.caption,
    marginTop: 4,
    color: theme.colors.navy,
    fontWeight: '600',
  },
  offerCard: { paddingVertical: 14 },
  offerPress: {},
  offerPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  offerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  offerIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.softGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  offerBody: { flex: 1 },
  offerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    alignItems: 'flex-start',
  },
  merchant: { flex: 1, fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary },
  meta: { ...theme.typography.caption, marginTop: 4 },
  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  matchText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: '500' },
  save: {
    marginTop: 6,
    color: theme.colors.teal,
    fontWeight: '800',
    fontSize: 13,
  },
  emptyCard: { alignItems: 'center', paddingVertical: 28 },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontWeight: '800', fontSize: 16, color: theme.colors.textPrimary },
  emptySub: {
    ...theme.typography.subtitle,
    marginTop: 6,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: 16,
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
  },
  emptyCtaText: {
    color: theme.colors.surface,
    fontWeight: '700',
    fontSize: 13,
  },
});
