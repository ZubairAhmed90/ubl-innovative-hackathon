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
import { applyOfferFilters } from '../../lib/offerFilters';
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
  bestBankId?: string;
  requiredTier: string;
  icon: string;
  distanceMeters: number;
  estimatedSave: number;
  matchedCard: { name: string; tier: string; last4: string };
  area: string;
  sponsored?: boolean;
  openNow?: boolean;
  validUntil?: string;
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
  const offerFilters = useAppStore((s) => s.offerFilters) || {
    sortBy: 'distance' as const,
    eligibleOnly: false,
    expiringSoon: false,
    featuredOnly: false,
    bankId: null as string | null,
  };
  const interests = useAppStore((s) => s.interests) || [];

  const [categories, setCategories] = useState<Category[]>([]);
  const [offers, setOffers] = useState<PersonalizedOffer[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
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
            bestBankId: o.bestBankId,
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
            sponsored: o.sponsored,
            openNow: o.openNow,
            validUntil: o.validUntil,
          };
        })
        .filter((o) => !categoryId || o.categoryId === categoryId);
    },
    [uploadedCards]
  );

  const load = useCallback(
    async (categoryId?: string | null) => {
      try {
        const [dashboard, personalized, profile, cards, categories] =
          await Promise.all([
            api.getCategoryDashboard(),
            api.getPersonalizedOffers(categoryId || undefined, searchRadiusMeters),
            api.getProfile().catch(() => null),
            api.getUserCards().catch(() => null),
            api.getCategories().catch(() => null),
          ]);
        setOffline(false);
        const dash = Array.isArray(dashboard) ? dashboard : [];
        setCategories(
          dash.length
            ? (dash as Category[])
            : Array.isArray(categories)
              ? (categories as Category[]).map((c) => ({
                  ...c,
                  matchingOfferCount: 0,
                }))
              : []
        );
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
    [buildLocalOffers, searchRadiusMeters, setUploadedCards, setUserProfile]
  );

  useFocusEffect(
    useCallback(() => {
      const fromRadar = useAppStore.getState().selectedCategoryId;
      if (fromRadar) {
        setSelectedCategoryId(fromRadar);
        useAppStore.getState().setSelectedCategory(null);
        setLoading(true);
        load(fromRadar);
        return;
      }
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

  const linkedBankIds = new Set(uploadedCards.map((c) => c.bankId));
  const visibleOffers = applyOfferFilters(
    offers.filter((o) => (o.distanceMeters ?? 0) <= searchRadiusMeters),
    offerFilters,
    { linkedBankIds, interests }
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
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.caption}>Nearby offer map</Text>
                <Text style={styles.title}>Offers for your cards</Text>
              </View>
              <Pressable
                style={styles.filterBtn}
                onPress={() => router.push('/filters')}
              >
                <Feather name="sliders" size={16} color={theme.colors.navy} />
                <Text style={styles.filterText}>Filters</Text>
              </Pressable>
            </View>
            <Text style={styles.sub}>
              Based on {uploadedCards[0]?.cardName || 'your linked cards'}
              {currentUser.area ? ` · ${currentUser.area}` : ''}
              {` · within ${formatRadius(searchRadiusMeters)}`}
            </Text>

            <View style={styles.modeRow}>
              <Pressable
                style={[styles.modeChip, viewMode === 'list' && styles.modeChipActive]}
                onPress={() => setViewMode('list')}
              >
                <Text
                  style={[
                    styles.modeText,
                    viewMode === 'list' && styles.modeTextActive,
                  ]}
                >
                  List
                </Text>
              </Pressable>
              <Pressable
                style={[styles.modeChip, viewMode === 'map' && styles.modeChipActive]}
                onPress={() => setViewMode('map')}
              >
                <Text
                  style={[
                    styles.modeText,
                    viewMode === 'map' && styles.modeTextActive,
                  ]}
                >
                  Map
                </Text>
              </Pressable>
            </View>

            {viewMode === 'map' ? (
              <View style={styles.mapBoard}>
                {[40, 80, 120, 160].map((top) => (
                  <View key={`h-${top}`} style={[styles.mapLineH, { top }]} />
                ))}
                {visibleOffers.slice(0, 8).map((offer, index) => (
                  <Pressable
                    key={offer.id}
                    style={[
                      styles.mapPin,
                      {
                        top: 28 + (index % 4) * 36,
                        left: 24 + (index % 5) * 52,
                      },
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: '/offer/[id]',
                        params: { id: offer.id },
                      })
                    }
                  >
                    <Text style={styles.mapPinEmoji}>{offer.icon}</Text>
                    <View style={styles.mapPinBadge}>
                      <Text style={styles.mapPinText}>{offer.discountPercent}%</Text>
                    </View>
                  </Pressable>
                ))}
                <Text style={styles.mapHint}>
                  Pins · distance · eligible card · open now
                </Text>
              </View>
            ) : null}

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
                      {item.openNow === false ? ' · Closed' : ' · Open now'}
                      {item.sponsored ? ' · Sponsored' : ''}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
  },
  filterText: { color: theme.colors.navy, fontWeight: '700', fontSize: 12 },
  sub: {
    ...theme.typography.subtitle,
    marginTop: theme.spacing[8],
    lineHeight: 21,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: theme.spacing[12],
  },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  modeChipActive: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  modeTextActive: { color: theme.colors.navy },
  mapBoard: {
    marginTop: theme.spacing[12],
    height: 200,
    borderRadius: theme.radius.lg,
    backgroundColor: '#dce8f4',
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  mapLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(26,74,138,0.08)',
  },
  mapPin: {
    position: 'absolute',
    alignItems: 'center',
  },
  mapPinEmoji: { fontSize: 20 },
  mapPinBadge: {
    marginTop: 2,
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  mapPinText: {
    color: theme.colors.surface,
    fontSize: 10,
    fontWeight: '800',
  },
  mapHint: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.navy,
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
