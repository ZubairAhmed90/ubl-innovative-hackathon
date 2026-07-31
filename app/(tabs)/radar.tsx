import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { theme, DEMO_COORDS } from '../../constants/theme';
import { api } from '../../lib/api';
import { persistLocation } from '../../lib/dbSync';
import { distanceMeters, formatRadius } from '../../lib/distance';
import { offers as localOffers } from '../../data/offers';
import { useAppStore } from '../../store/useAppStore';

type RadarBlip = {
  id: string;
  niche: string;
  label: string;
  icon: string;
  color: string;
  offerCount: number;
  distanceMeters: number;
  angle: number;
  radiusRatio: number;
  topOffer: null | {
    id: string;
    merchant: string;
    title: string;
    discountLabel: string;
    category: string;
  };
};

const RADAR_SIZE = 300;

export default function RadarScreen() {
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters);
  const setSearchRadius = useAppStore((s) => s.setSearchRadius);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const setSelectedCategory = useAppStore((s) => s.setSelectedCategory);
  const userLocation = useAppStore((s) => s.userLocation);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [blips, setBlips] = useState<RadarBlip[]>([]);
  const [selected, setSelected] = useState<RadarBlip | null>(null);
  const [status, setStatus] = useState('Acquiring location…');

  const sweep = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 3200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    spin.start();
    breathe.start();
    return () => {
      spin.stop();
      breathe.stop();
    };
  }, [pulse, sweep]);

  const loadRadar = useCallback(async () => {
    setRefreshing(true);
    setStatus('Scanning nearby niches…');
    try {
      let lat = userLocation?.lat ?? DEMO_COORDS.lat;
      let lng = userLocation?.lng ?? DEMO_COORDS.lng;

      const { status: perm } =
        await Location.requestForegroundPermissionsAsync();
      if (perm === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;
        setUserLocation({ lat, lng });
        await persistLocation({
          lat,
          lng,
          area: userLocation?.area || 'Current location',
        });
      } else {
        setStatus('Location unavailable — showing nearby area');
        setUserLocation({ lat, lng, area: 'Nearby' });
      }

      try {
        const payload = (await api.getRadarScan({
          lat,
          lng,
          radiusMeters: searchRadiusMeters || 2000,
        })) as {
          radiusMeters: number;
          niches: RadarBlip[];
        };

        if (payload.radiusMeters && payload.radiusMeters !== searchRadiusMeters) {
          setSearchRadius(payload.radiusMeters);
        }
        setBlips(payload.niches || []);
        setStatus(
          `${payload.niches?.length || 0} niches inside ${formatRadius(
            payload.radiusMeters || searchRadiusMeters
          )}`
        );
        if (payload.niches?.[0]) setSelected(payload.niches[0]);
      } catch {
        // Cache / offline radar from local mock offers
        const maxR = searchRadiusMeters || 2000;
        const nicheColors: Record<string, string> = {
          food: '#E85D04',
          clothes: '#7B2CBF',
          spa: '#C9184A',
          grocery: '#2A9D8F',
          fuel: '#0077B6',
        };
        const byNiche: Record<string, RadarBlip> = {};
        for (const offer of localOffers) {
          const d = Math.round(
            distanceMeters(lat, lng, offer.latitude, offer.longitude)
          );
          if (d > maxR) continue;
          const key = offer.category.split('&')[0].trim().toLowerCase();
          const nicheId = key.includes('cafe') || key.includes('food') || key.includes('restaurant')
            ? 'food'
            : key.includes('fashion') || key.includes('footwear') || key.includes('clothes')
              ? 'clothes'
              : key.includes('spa') || key.includes('salon')
                ? 'spa'
                : key.includes('grocery') || key.includes('mart')
                  ? 'grocery'
                  : key.includes('fuel')
                    ? 'fuel'
                    : 'food';
          const label =
            nicheId === 'food'
              ? 'Food'
              : nicheId === 'clothes'
                ? 'Clothes'
                : nicheId === 'spa'
                  ? 'Spa'
                  : nicheId === 'grocery'
                    ? 'Grocery'
                    : 'Fuel';
          if (!byNiche[nicheId]) {
            byNiche[nicheId] = {
              id: nicheId,
              niche: nicheId,
              label,
              icon: offer.icon,
              color: nicheColors[nicheId] || '#4A90D9',
              offerCount: 0,
              distanceMeters: d,
              angle: (Object.keys(byNiche).length * 55) % 360,
              radiusRatio: Math.min(0.95, d / maxR),
              topOffer: {
                id: offer.id,
                merchant: offer.merchantName,
                title: `${offer.discountPercent}% off at ${offer.merchantName}`,
                discountLabel: `${offer.discountPercent}%`,
                category: offer.category,
              },
            };
          }
          byNiche[nicheId].offerCount += 1;
          byNiche[nicheId].distanceMeters = Math.min(
            byNiche[nicheId].distanceMeters,
            d
          );
        }
        const niches = Object.values(byNiche);
        setBlips(niches);
        setStatus(
          `${niches.length} niches within ${formatRadius(maxR)}`
        );
        if (niches[0]) setSelected(niches[0]);
      }
    } catch {
      setStatus('Radar scan failed — try again');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    searchRadiusMeters,
    setSearchRadius,
    setUserLocation,
    userLocation?.area,
    userLocation?.lat,
    userLocation?.lng,
  ]);

  useEffect(() => {
    loadRadar();
  }, [loadRadar]);

  const rotate = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const nicheSummary = useMemo(
    () => blips.map((b) => `${b.label} ${b.offerCount}`).join(' · '),
    [blips]
  );

  const openNiche = (blip: RadarBlip) => {
    setSelected(blip);
    setSelectedCategory(blip.niche || blip.id);
    if (blip.topOffer?.id) {
      router.push(`/offer/${blip.topOffer.id}`);
      return;
    }
    router.push('/(tabs)/explore');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>LIVE SCENARIO</Text>
          <Text style={styles.title}>Offer radar</Text>
          <Text style={styles.sub}>{status}</Text>
        </View>
        <Pressable
          style={styles.refresh}
          onPress={loadRadar}
          disabled={refreshing}
        >
          {refreshing ? (
            <ActivityIndicator color={theme.colors.navy} />
          ) : (
            <Feather name="refresh-cw" size={18} color={theme.colors.navy} />
          )}
        </Pressable>
      </View>

      <FadeIn style={styles.radarWrap}>
        <View style={[styles.radar, { width: RADAR_SIZE, height: RADAR_SIZE }]}>
          <View style={[styles.ring, styles.ringOuter]} />
          <View style={[styles.ring, styles.ringMid]} />
          <View style={[styles.ring, styles.ringInner]} />
          <Animated.View
            style={[
              styles.sweep,
              {
                opacity: pulse,
                transform: [{ rotate }],
              },
            ]}
          />
          <View style={styles.you}>
            <View style={styles.youDot} />
            <Text style={styles.youLabel}>You</Text>
          </View>

          {blips.map((blip) => {
            const r = (RADAR_SIZE / 2 - 28) * Math.min(blip.radiusRatio, 0.95);
            const rad = (blip.angle * Math.PI) / 180;
            const x = RADAR_SIZE / 2 + r * Math.cos(rad) - 18;
            const y = RADAR_SIZE / 2 + r * Math.sin(rad) - 18;
            const active = selected?.id === blip.id;
            return (
              <Pressable
                key={blip.id}
                onPress={() => setSelected(blip)}
                style={[
                  styles.blip,
                  {
                    left: x,
                    top: y,
                    backgroundColor: blip.color,
                    borderColor: active ? '#fff' : 'transparent',
                    transform: [{ scale: active ? 1.15 : 1 }],
                  },
                ]}
              >
                <Text style={styles.blipIcon}>{blip.icon}</Text>
              </Pressable>
            );
          })}
        </View>
        {loading ? (
          <ActivityIndicator
            style={{ marginTop: 16 }}
            color={theme.colors.navy}
          />
        ) : (
          <Text style={styles.summary} numberOfLines={2}>
            {nicheSummary || 'No niches in range — widen your search radius'}
          </Text>
        )}
      </FadeIn>

      {selected ? (
        <FadeIn delay={60} style={styles.card}>
          <View style={styles.cardTop}>
            <View
              style={[styles.nicheBadge, { backgroundColor: selected.color }]}
            >
              <Text style={styles.nicheBadgeText}>
                {selected.icon} {selected.label}
              </Text>
            </View>
            <Text style={styles.dist}>
              ~{Math.round(selected.distanceMeters)} m
            </Text>
          </View>
          <Text style={styles.cardTitle}>
            {selected.offerCount} live {selected.label.toLowerCase()} deals
          </Text>
          {selected.topOffer ? (
            <>
              <Text style={styles.merchant}>{selected.topOffer.merchant}</Text>
              <Text style={styles.offerLine}>{selected.topOffer.title}</Text>
              <Text style={styles.discount}>
                {selected.topOffer.discountLabel}
              </Text>
            </>
          ) : (
            <Text style={styles.offerLine}>
              Scan again after linking a card for personalized hits.
            </Text>
          )}
          <Pressable style={styles.cta} onPress={() => openNiche(selected)}>
            <Text style={styles.ctaText}>Open on dashboard</Text>
            <Feather name="arrow-right" size={16} color="#fff" />
          </Pressable>
        </FadeIn>
      ) : null}

      <View style={styles.hintRow}>
        <Feather name="info" size={14} color={theme.colors.textMuted} />
        <Text style={styles.hint}>
          Blips are niches (food, clothing, fuel…) inside{' '}
          {formatRadius(searchRadiusMeters)}. Tap one to feed Explore / offer
          detail.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#06101f',
  },
  header: {
    paddingHorizontal: theme.spacing[20],
    paddingTop: theme.spacing[12],
    paddingBottom: theme.spacing[8],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: theme.colors.gold,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.4,
  },
  sub: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
    maxWidth: 260,
  },
  refresh: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarWrap: {
    alignItems: 'center',
    marginTop: theme.spacing[12],
  },
  radar: {
    borderRadius: 999,
    backgroundColor: '#0b1a30',
    borderWidth: 1,
    borderColor: 'rgba(74,144,217,0.35)',
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(74,144,217,0.22)',
    alignSelf: 'center',
  },
  ringOuter: {
    width: '92%',
    height: '92%',
    top: '4%',
    left: '4%',
  },
  ringMid: {
    width: '62%',
    height: '62%',
    top: '19%',
    left: '19%',
  },
  ringInner: {
    width: '32%',
    height: '32%',
    top: '34%',
    left: '34%',
  },
  sweep: {
    position: 'absolute',
    width: '50%',
    height: '50%',
    left: '50%',
    top: 0,
    backgroundColor: 'rgba(74,144,217,0.18)',
    borderTopRightRadius: 4,
  },
  you: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -14,
    marginTop: -14,
    alignItems: 'center',
  },
  youDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.gold,
    borderWidth: 2,
    borderColor: '#fff',
  },
  youLabel: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  blip: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  blipIcon: {
    fontSize: 16,
  },
  summary: {
    marginTop: theme.spacing[16],
    paddingHorizontal: theme.spacing[24],
    textAlign: 'center',
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    marginHorizontal: theme.spacing[20],
    marginTop: theme.spacing[20],
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing[16],
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing[8],
  },
  nicheBadge: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  nicheBadgeText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  dist: {
    ...theme.typography.caption,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  merchant: {
    marginTop: 6,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  offerLine: {
    marginTop: 4,
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  discount: {
    marginTop: 8,
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.success,
  },
  cta: {
    marginTop: theme.spacing[12],
    backgroundColor: theme.colors.navy,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: '#fff',
    fontWeight: '800',
  },
  hintRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: theme.spacing[20],
    paddingTop: theme.spacing[16],
    alignItems: 'flex-start',
  },
  hint: {
    flex: 1,
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    lineHeight: 17,
  },
});
