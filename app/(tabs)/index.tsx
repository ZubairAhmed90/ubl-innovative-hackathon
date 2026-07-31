import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Badge } from '../../components/ui/Badge';
import { BankBadge } from '../../components/ui/BankBadge';
import { Card } from '../../components/ui/Card';
import { banks } from '../../data/banks';
import { offers as localOffers, type Offer } from '../../data/offers';
import { distanceMeters, formatDistance, formatRadius } from '../../lib/distance';
import { api } from '../../lib/api';
import { DEMO_COORDS, theme } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

type OfferWithDistance = Offer & {
  distance?: number;
  bankName?: string;
  bankColor?: string;
  matchedLast4?: string;
};

function greetingLabel() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

function mapApiOffer(item: any): OfferWithDistance {
  return {
    id: item.id,
    merchantName: item.merchantName,
    category: item.categoryName || item.category || '',
    discountPercent: item.discountPercent,
    latitude: item.latitude,
    longitude: item.longitude,
    bestBankId: item.bestBankId,
    sampleAmount: item.sampleAmount,
    icon: item.icon,
    hoursLabel: item.hoursLabel,
    validUntil: item.validUntil,
    minSpend: item.minSpend,
    area: item.area,
    distance: item.distanceMeters,
    bankName: item.bankName,
    bankColor: item.bankColor,
    matchedLast4: item.matchedCard?.last4,
  };
}

export default function HomeScreen() {
  const currentUser = useAppStore((s) => s.currentUser);
  const linkedCards = useAppStore((s) => s.linkedCards);
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const setUploadedCards = useAppStore((s) => s.setUploadedCards);
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters) ?? 2000;
  const savingsTotal = useAppStore((s) => s.savingsTotal);
  const redemptionDisplayCount = useAppStore((s) => s.redemptionDisplayCount);
  const monthlyTrendPercent = useAppStore((s) => s.monthlyTrendPercent);
  const notifications = useAppStore((s) => s.notifications) || [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const [locationGranted, setLocationGranted] = useState(false);
  const [coords, setCoords] = useState(DEMO_COORDS);
  const [apiOffers, setApiOffers] = useState<OfferWithDistance[] | null>(null);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationGranted(false);
        setCoords(DEMO_COORDS);
        return;
      }
      setLocationGranted(true);
      const position = await Location.getCurrentPositionAsync({});
      setCoords({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setLoadingOffers(true);
        try {
          const [cards, personalized, notes] = await Promise.all([
            api.getUserCards().catch(() => null),
            api.getPersonalizedOffers(null, searchRadiusMeters),
            api.getNotifications().catch(() => null),
          ]);
          if (Array.isArray(cards)) {
            setUploadedCards(cards);
          }
          setApiOffers((personalized.offers || []).map(mapApiOffer));
          setOffline(false);
          if (Array.isArray(notes)) {
            useAppStore.getState().setNotifications(
              notes.map((n: any) => ({
                id: n.id,
                title: n.title,
                body: n.body,
                createdAt: n.createdAt,
                read: !!n.read,
                screen: n.screen,
                offerId: n.offerId,
              }))
            );
          }
          try {
            await api.updateLocation({
              lat: coords.lat,
              lng: coords.lng,
            });
          } catch {
            // location sync best-effort
          }
        } catch {
          setApiOffers(null);
          setOffline(true);
        } finally {
          setLoadingOffers(false);
        }
      })();
    }, [coords.lat, coords.lng, searchRadiusMeters, setUploadedCards])
  );

  const linkedBankIds = useMemo(
    () => new Set(linkedCards.map((c) => c.bankId)),
    [linkedCards]
  );

  const hasCards = linkedCards.length > 0 || uploadedCards.length > 0;

  const visibleOffers: OfferWithDistance[] = useMemo(() => {
    if (apiOffers) {
      return apiOffers
        .filter((offer) => (offer.distance ?? 0) <= searchRadiusMeters)
        .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    }

    const filtered = localOffers.filter((o) => linkedBankIds.has(o.bestBankId));
    return filtered
      .map((offer) => ({
        ...offer,
        distance: distanceMeters(
          coords.lat,
          coords.lng,
          offer.latitude,
          offer.longitude
        ),
      }))
      .filter((offer) => (offer.distance ?? 0) <= searchRadiusMeters)
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  }, [apiOffers, coords, linkedBankIds, searchRadiusMeters]);

  const areaLabel =
    visibleOffers[0]?.area ?? currentUser.area ?? 'Gulberg III';
  const linkedBanks = banks.filter((b) => linkedBankIds.has(b.id));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={visibleOffers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <FadeIn>
            {loadingOffers ? (
              <ActivityIndicator
                color={theme.colors.navy}
                style={{ marginBottom: theme.spacing[12] }}
              />
            ) : null}
            <View style={styles.topRow}>
              <View>
                <Text style={styles.greeting}>{greetingLabel()}</Text>
                <Text style={styles.hi}>Hi, {currentUser?.name || 'there'}</Text>
              </View>
              <Pressable
                style={styles.bell}
                onPress={() => router.push('/notifications')}
                accessibilityRole="button"
                accessibilityLabel="Open notifications"
              >
                <Feather
                  name="bell"
                  size={20}
                  color={theme.colors.textPrimary}
                />
                {unreadCount > 0 ? (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            <Card style={styles.savingsCard} elevated={false}>
              <View style={styles.savingsGlow} />
              <View style={styles.savingsTop}>
                <Text style={styles.savedLabel}>SAVED THIS MONTH</Text>
                <Pressable style={styles.starBtn}>
                  <Feather name="star" size={16} color={theme.colors.gold} />
                </Pressable>
              </View>
              <Text style={styles.savedAmount}>
                Rs {savingsTotal.toLocaleString('en-PK')}
              </Text>
              <View style={styles.savingsMeta}>
                <View style={styles.bankDots}>
                  {linkedBanks.slice(0, 3).map((bank, i) => (
                    <View
                      key={bank.id}
                      style={[
                        styles.bankDot,
                        {
                          backgroundColor: bank.color,
                          marginLeft: i === 0 ? 0 : -6,
                          zIndex: 3 - i,
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text style={styles.metaText}>
                  {Math.max(linkedCards.length, uploadedCards.length)} cards ·{' '}
                  {redemptionDisplayCount} redemptions
                </Text>
                <View style={styles.trendPill}>
                  <Text style={styles.trendText}>
                    ↑ +{monthlyTrendPercent}%
                  </Text>
                </View>
              </View>
            </Card>

            <View style={styles.insightRow}>
              <Pressable
                style={styles.insightChip}
                onPress={() => router.push('/missed-savings')}
              >
                <Feather name="alert-circle" size={14} color={theme.colors.navy} />
                <Text style={styles.insightText}>Missed savings</Text>
              </Pressable>
              <Pressable
                style={styles.insightChip}
                onPress={() => router.push('/better-card')}
              >
                <Feather name="credit-card" size={14} color={theme.colors.navy} />
                <Text style={styles.insightText}>Better card</Text>
              </Pressable>
              <Pressable
                style={styles.insightChip}
                onPress={() => router.push('/filters')}
              >
                <Feather name="sliders" size={14} color={theme.colors.navy} />
                <Text style={styles.insightText}>Filters</Text>
              </Pressable>
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Offers near you</Text>
              <Pressable
                style={styles.areaChip}
                onPress={() => router.push('/(tabs)/profile')}
              >
                <Feather
                  name="map-pin"
                  size={12}
                  color={theme.colors.navy}
                />
                <Text style={styles.areaText}>
                  {formatRadius(searchRadiusMeters)} · {areaLabel}
                </Text>
                <Feather name="edit-2" size={11} color={theme.colors.navy} />
              </Pressable>
            </View>

            {!locationGranted && (
              <View style={styles.locationHint}>
                <Feather
                  name="info"
                  size={13}
                  color={theme.colors.blue}
                />
                <Text style={styles.locationHintText}>
                  Enable location for more accurate nearby distances
                </Text>
              </View>
            )}
          </FadeIn>
        }
        renderItem={({ item, index }) => {
          const bank = banks.find((b) => b.id === item.bestBankId);
          return (
            <FadeIn delay={80 + index * 40}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/offer/[id]',
                    params: { id: item.id },
                  })
                }
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card style={styles.offerCard}>
                  <View style={styles.offerRow}>
                    <View style={styles.offerIcon}>
                      <Text style={styles.offerEmoji}>{item.icon}</Text>
                    </View>
                    <View style={styles.offerBody}>
                      <View style={styles.offerTop}>
                        <View style={styles.offerTitles}>
                          <Text style={styles.merchant}>
                            {item.merchantName}
                          </Text>
                          <Text style={styles.category}>{item.category}</Text>
                        </View>
                        <Badge label={`${item.discountPercent}% off`} />
                      </View>
                      <View style={styles.offerMeta}>
                        <Feather
                          name="map-pin"
                          size={12}
                          color={theme.colors.textMuted}
                        />
                        <Text style={styles.distance}>
                          {item.distance != null
                            ? formatDistance(item.distance)
                            : '—'}
                        </Text>
                        <View style={styles.metaDivider} />
                        <BankBadge bankId={item.bestBankId} size={18} />
                        <Text style={styles.bankName} numberOfLines={1}>
                          {item.bankName || bank?.name}
                        </Text>
                      </View>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={18}
                      color={theme.colors.textMuted}
                    />
                  </View>
                </Card>
              </Pressable>
            </FadeIn>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Feather
                name={!hasCards ? 'credit-card' : 'map-pin'}
                size={24}
                color={theme.colors.navy}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {!hasCards ? 'No cards linked' : 'Nothing in range'}
            </Text>
            <Text style={styles.empty}>
              {!hasCards
                ? 'Upload a card to see matching offers nearby.'
                : `No offers within ${formatRadius(searchRadiusMeters)}. Tap the radius chip above to widen your search.`}
            </Text>
            {!hasCards ? (
              <Pressable
                style={styles.emptyCta}
                onPress={() =>
                  router.push({
                    pathname: '/upload-card',
                    params: { returnTo: 'settings' },
                  })
                }
              >
                <Text style={styles.emptyCtaText}>Upload a card</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.emptyCta}
                onPress={() => router.push('/(tabs)/profile')}
              >
                <Text style={styles.emptyCtaText}>Adjust radius</Text>
              </Pressable>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing[20],
    paddingBottom: theme.spacing[32],
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.softBlue,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: theme.spacing[12],
  },
  offlineText: {
    flex: 1,
    ...theme.typography.caption,
    color: theme.colors.navy,
    fontWeight: '600',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing[20],
  },
  greeting: {
    ...theme.typography.caption,
    fontWeight: '500',
  },
  hi: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginTop: 2,
    letterSpacing: -0.3,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  bellBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: theme.colors.red,
    borderWidth: 1.5,
    borderColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    color: theme.colors.surface,
    fontSize: 9,
    fontWeight: '800',
  },
  savingsCard: {
    backgroundColor: theme.colors.navy,
    borderColor: theme.colors.navy,
    marginBottom: theme.spacing[24],
    overflow: 'hidden',
    padding: theme.spacing[20],
    ...theme.shadow.navy,
  },
  savingsGlow: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: theme.colors.blue,
    opacity: 0.22,
  },
  savingsTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '700',
  },
  starBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedAmount: {
    fontSize: 34,
    fontWeight: '800',
    color: theme.colors.surface,
    marginTop: theme.spacing[8],
    marginBottom: 14,
    letterSpacing: -0.5,
  },
  savingsMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[8],
  },
  bankDots: {
    flexDirection: 'row',
  },
  bankDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.colors.navy,
  },
  metaText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(255,255,255,0.82)',
    fontWeight: '500',
  },
  trendPill: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  trendText: {
    color: theme.colors.surface,
    fontSize: 11,
    fontWeight: '800',
  },
  insightRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing[8],
  },
  insightChip: {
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
  insightText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing[12],
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.2,
  },
  areaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
  },
  areaText: {
    fontSize: 12,
    color: theme.colors.navy,
    fontWeight: '600',
  },
  locationHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing[12],
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  locationHintText: {
    ...theme.typography.caption,
    color: theme.colors.blue,
    flex: 1,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  offerCard: {
    paddingVertical: 14,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  offerIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.softGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerEmoji: {
    fontSize: 22,
  },
  offerBody: {
    flex: 1,
  },
  offerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing[8],
  },
  offerTitles: {
    flex: 1,
  },
  merchant: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  category: {
    ...theme.typography.caption,
    marginTop: 3,
  },
  offerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: theme.spacing[8],
  },
  distance: {
    fontSize: 12,
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
  metaDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  bankName: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '500',
    flexShrink: 1,
  },
  emptyWrap: {
    alignItems: 'center',
    marginTop: theme.spacing[16],
    paddingHorizontal: theme.spacing[12],
    paddingVertical: theme.spacing[28],
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[12],
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  empty: {
    ...theme.typography.subtitle,
    textAlign: 'center',
    marginTop: theme.spacing[8],
    lineHeight: 20,
  },
  emptyCta: {
    marginTop: theme.spacing[16],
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
