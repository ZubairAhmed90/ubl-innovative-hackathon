import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Button } from '../../components/ui/Button';
import { theme } from '../../constants/theme';
import { formatRadius } from '../../lib/distance';
import { api } from '../../lib/api';
import { persistRemoveCard } from '../../lib/dbSync';
import { useAppStore } from '../../store/useAppStore';

export default function CardsScreen() {
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const setUploadedCards = useAppStore((s) => s.setUploadedCards);
  const removeUploadedCard = useAppStore((s) => s.removeUploadedCard);
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters) ?? 2000;
  const [loading, setLoading] = useState(true);

  const loadCards = useCallback(async () => {
    try {
      const cards = await api.getUserCards();
      setUploadedCards(cards as Parameters<typeof setUploadedCards>[0]);
    } catch {
      // keep local store if backend offline
    } finally {
      setLoading(false);
    }
  }, [setUploadedCards]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadCards();
    }, [loadCards])
  );

  const onRemove = (cardId: string, label: string) => {
    Alert.alert('Remove card', `Remove ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await persistRemoveCard(cardId);
            removeUploadedCard(cardId);
          } catch (error: any) {
            Alert.alert(
              'Could not remove',
              error?.message || 'Could not remove this card. Please try again.'
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn>
          <Text style={styles.caption}>Your wallet</Text>
          <Text style={styles.title}>Linked cards</Text>
          <Text style={styles.sub}>
            Matching Food, Clothes, Spa & more within{' '}
            {formatRadius(searchRadiusMeters)}
          </Text>
        </FadeIn>

        <FadeIn delay={40}>
          <Button
            label={uploadedCards.length ? 'Add another card' : 'Upload a card'}
            onPress={() =>
              router.push({
                pathname: '/upload-card',
                params: { returnTo: 'cards' },
              })
            }
            style={styles.uploadBtn}
          />
        </FadeIn>

        {loading ? (
          <ActivityIndicator
            color={theme.colors.navy}
            style={{ marginTop: 24 }}
          />
        ) : null}

        {!loading && uploadedCards.length === 0 ? (
          <FadeIn delay={60}>
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Feather name="credit-card" size={28} color={theme.colors.navy} />
              </View>
              <Text style={styles.emptyTitle}>No cards yet</Text>
              <Text style={styles.emptySub}>
                Select bank → choose Classic / Gold / Platinum → enter card
                details.
              </Text>
            </View>
          </FadeIn>
        ) : null}

        {uploadedCards.map((card, index) => (
          <FadeIn key={card.id} delay={50 + index * 45}>
            <View
              style={[
                styles.plastic,
                { backgroundColor: card.bankColor || theme.colors.navy },
              ]}
            >
              <View style={styles.plasticGlow} />
              <View style={styles.plasticTop}>
                <Text style={styles.plasticBank}>{card.bankName}</Text>
                <Pressable
                  onPress={() => onRemove(card.id, card.cardName)}
                  style={styles.removeBtn}
                  hitSlop={8}
                >
                  <Feather name="trash-2" size={15} color="#fff" />
                </Pressable>
              </View>
              <Text style={styles.plasticNumber}>••••  ••••  ••••  {card.last4}</Text>
              <View style={styles.plasticBottom}>
                <View>
                  <Text style={styles.plasticLabel}>Cardholder</Text>
                  <Text style={styles.plasticHolder} numberOfLines={1}>
                    {card.holderName}
                  </Text>
                </View>
                <View style={styles.plasticRight}>
                  <Text style={styles.plasticLabel}>
                    {card.network} · {card.tier}
                  </Text>
                  <Text style={styles.plasticName} numberOfLines={1}>
                    {card.cardName}
                  </Text>
                </View>
              </View>
            </View>
          </FadeIn>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: {
    padding: theme.spacing[20],
    gap: theme.spacing[12],
    paddingBottom: 40,
  },
  caption: { ...theme.typography.caption, fontWeight: '500' },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  sub: { ...theme.typography.subtitle, marginTop: 4, marginBottom: 8 },
  uploadBtn: { marginBottom: 4 },
  empty: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontWeight: '800',
    fontSize: 16,
    color: theme.colors.textPrimary,
  },
  emptySub: {
    ...theme.typography.subtitle,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  plastic: {
    borderRadius: theme.radius.xl,
    padding: theme.spacing[20],
    minHeight: 168,
    overflow: 'hidden',
    ...theme.shadow.navy,
  },
  plasticGlow: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#fff',
    opacity: 0.12,
  },
  plasticTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plasticBank: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.4,
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plasticNumber: {
    marginTop: 28,
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  plasticBottom: {
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  plasticRight: { alignItems: 'flex-end', flexShrink: 1 },
  plasticLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  plasticHolder: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    marginTop: 4,
    maxWidth: 150,
  },
  plasticName: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
    marginTop: 4,
    textTransform: 'capitalize',
  },
});
