import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Badge } from '../../components/ui/Badge';
import { BankBadge } from '../../components/ui/BankBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { banks } from '../../data/banks';
import { offers as localOffers } from '../../data/offers';
import { distanceMeters, formatDistance } from '../../lib/distance';
import { api } from '../../lib/api';
import { DEMO_COORDS, theme } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

type OfferDetail = {
  id: string;
  merchantName: string;
  category: string;
  discountPercent: number;
  latitude: number;
  longitude: number;
  bestBankId: string;
  sampleAmount: number;
  icon: string;
  hoursLabel: string;
  validUntil: string;
  minSpend: number;
  area: string;
  bankName?: string;
  matchedCard?: { name: string; tier: string; last4: string };
  estimatedSave?: number;
  distanceMeters?: number;
};

function normalizeOffer(raw: any): OfferDetail {
  return {
    id: raw.id,
    merchantName: raw.merchantName,
    category: raw.categoryName || raw.category || '',
    discountPercent: raw.discountPercent,
    latitude: raw.latitude,
    longitude: raw.longitude,
    bestBankId: raw.bestBankId,
    sampleAmount: raw.sampleAmount,
    icon: raw.icon,
    hoursLabel: raw.hoursLabel,
    validUntil: raw.validUntil,
    minSpend: raw.minSpend,
    area: raw.area,
    bankName: raw.bankName,
    matchedCard: raw.matchedCard,
    estimatedSave: raw.estimatedSave,
    distanceMeters: raw.distanceMeters,
  };
}

export default function OfferDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const linkedCards = useAppStore((s) => s.linkedCards);
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const redeemOffer = useAppStore((s) => s.redeemOffer);
  const [offer, setOffer] = useState<OfferDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const data = await api.getOffer(id);
        setOffer(normalizeOffer(data));
      } catch {
        const local = localOffers.find((o) => o.id === id);
        setOffer(local ? normalizeOffer(local) : null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (!offer) return;
    if (offer.distanceMeters != null) {
      setDistance(offer.distanceMeters);
      return;
    }
    (async () => {
      let lat = DEMO_COORDS.lat;
      let lng = DEMO_COORDS.lng;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const position = await Location.getCurrentPositionAsync({});
        lat = position.coords.latitude;
        lng = position.coords.longitude;
      }
      setDistance(distanceMeters(lat, lng, offer.latitude, offer.longitude));
    })();
  }, [offer]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator
          color={theme.colors.navy}
          style={{ marginTop: 48 }}
        />
      </SafeAreaView>
    );
  }

  if (!offer) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.missing}>Offer not found</Text>
      </SafeAreaView>
    );
  }

  const bank = banks.find((b) => b.id === offer.bestBankId);
  const linked =
    linkedCards.find((c) => c.bankId === offer.bestBankId) ||
    uploadedCards.find((c) => c.bankId === offer.bestBankId);
  const last4 =
    offer.matchedCard?.last4 || linked?.last4 || '----';
  const savingsApprox =
    offer.estimatedSave ??
    Math.round((offer.sampleAmount * offer.discountPercent) / 100);

  const onRedeem = () => {
    redeemOffer(offer.id, savingsApprox);
    Alert.alert(
      'Show this at checkout',
      `Present •••• ${last4} and save approx. Rs ${savingsApprox.toLocaleString('en-PK')}.`,
      [
        { text: 'Stay here', style: 'cancel' },
        {
          text: 'View savings',
          onPress: () => router.replace('/(tabs)/savings'),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerGlow} />
          <Pressable style={styles.back} onPress={() => router.back()}>
            <Feather
              name="chevron-left"
              size={22}
              color={theme.colors.surface}
            />
          </Pressable>
          <FadeIn>
            <View style={styles.headerRow}>
              <View style={styles.headerIcon}>
                <Text style={styles.emoji}>{offer.icon}</Text>
              </View>
              <View style={styles.headerText}>
                <Text style={styles.merchant}>{offer.merchantName}</Text>
                <Text style={styles.category}>{offer.category}</Text>
              </View>
              <Badge label={`${offer.discountPercent}% off`} />
            </View>
          </FadeIn>
        </View>

        <FadeIn delay={80} style={styles.body}>
          <Text style={styles.label}>BEST CARD TO USE</Text>
          <Card style={styles.bestCard}>
            <BankBadge bankId={offer.bestBankId} size={42} />
            <View style={styles.bestText}>
              <Text style={styles.bankName}>
                {offer.matchedCard?.name || offer.bankName || bank?.name}
              </Text>
              <Text style={styles.linked}>Linked · •••• {last4}</Text>
            </View>
            <View style={styles.checkWrap}>
              <Feather name="check" size={16} color={theme.colors.surface} />
            </View>
          </Card>

          <View style={styles.savingsHint}>
            <View style={styles.hintIcon}>
              <Feather name="zap" size={15} color={theme.colors.navy} />
            </View>
            <Text style={styles.savingsHintText}>
              Save approx.{' '}
              <Text style={styles.savingsBold}>
                Rs {savingsApprox.toLocaleString('en-PK')}
              </Text>{' '}
              on a Rs {offer.sampleAmount.toLocaleString('en-PK')} purchase
            </Text>
          </View>

          <View style={styles.map}>
            {[34, 68, 102, 136].map((top) => (
              <View key={`h-${top}`} style={[styles.gridLineH, { top }]} />
            ))}
            {[40, 80, 120, 160, 200, 240, 280].map((left) => (
              <View key={`v-${left}`} style={[styles.gridLineV, { left }]} />
            ))}
            <View style={styles.pinWrap}>
              <View style={styles.pinPulse} />
              <Feather name="map-pin" size={30} color={theme.colors.red} />
              <View style={styles.mapLabel}>
                <Text style={styles.mapLabelText}>
                  {distance != null ? formatDistance(distance) : '—'} ·{' '}
                  {offer.area}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Card style={styles.infoCard}>
              <Feather name="clock" size={16} color={theme.colors.navy} />
              <Text style={styles.infoLabel}>Hours</Text>
              <Text style={styles.infoValue}>{offer.hoursLabel}</Text>
            </Card>
            <Card style={styles.infoCard}>
              <Feather name="calendar" size={16} color={theme.colors.navy} />
              <Text style={styles.infoLabel}>Valid until</Text>
              <Text style={styles.infoValue}>{offer.validUntil}</Text>
            </Card>
            <Card style={styles.infoCard}>
              <Feather name="tag" size={16} color={theme.colors.navy} />
              <Text style={styles.infoLabel}>Min spend</Text>
              <Text style={styles.infoValue}>
                Rs {offer.minSpend.toLocaleString('en-PK')}
              </Text>
            </Card>
          </View>

          <Button label="Show at checkout" onPress={onRedeem} />
        </FadeIn>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingBottom: theme.spacing[32],
  },
  missing: {
    ...theme.typography.subtitle,
    textAlign: 'center',
    marginTop: theme.spacing[32],
  },
  header: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: theme.spacing[20],
    paddingTop: theme.spacing[8],
    paddingBottom: theme.spacing[28],
    overflow: 'hidden',
  },
  headerGlow: {
    position: 'absolute',
    top: -50,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: theme.colors.blue,
    opacity: 0.25,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[16],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 26 },
  headerText: { flex: 1 },
  merchant: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.surface,
    letterSpacing: -0.3,
  },
  category: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '500',
  },
  body: {
    padding: theme.spacing[20],
    gap: theme.spacing[16],
  },
  label: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: theme.colors.textMuted,
    fontWeight: '700',
  },
  bestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  bestText: { flex: 1 },
  bankName: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  linked: {
    ...theme.typography.caption,
    marginTop: 3,
  },
  checkWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.softBlue,
    borderRadius: theme.radius.md,
    padding: theme.spacing[12],
  },
  hintIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsHintText: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  savingsBold: {
    fontWeight: '800',
    color: theme.colors.navy,
  },
  map: {
    height: 168,
    borderRadius: theme.radius.lg,
    backgroundColor: '#dce8f4',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(26,74,138,0.08)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(26,74,138,0.08)',
  },
  pinWrap: {
    alignItems: 'center',
    gap: theme.spacing[8],
  },
  pinPulse: {
    position: 'absolute',
    top: -6,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.red,
    opacity: 0.12,
  },
  mapLabel: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing[12],
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.card,
  },
  mapLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    gap: theme.spacing[8],
  },
  infoCard: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: theme.spacing[8],
    paddingVertical: theme.spacing[12],
  },
  infoLabel: {
    ...theme.typography.caption,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
});
