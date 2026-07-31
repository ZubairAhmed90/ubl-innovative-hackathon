import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { LogoBars } from '../../components/LogoBars';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { theme } from '../../constants/theme';
import { formatRadius } from '../../lib/distance';
import { api, setApiUserId } from '../../lib/api';
import { persistRadius, persistRemoveCard, persistNotification } from '../../lib/dbSync';
import { scheduleNearbyPurchaseDemo } from '../../lib/notifications';
import { useAppStore } from '../../store/useAppStore';

const RADIUS_PRESETS = [500, 1000, 2000, 5000];

function SettingsLink({
  icon,
  label,
  onPress,
  last,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.linkRow, !last && styles.linkDivider]}
    >
      <View style={styles.infoIcon}>
        <Feather name={icon} size={16} color={theme.colors.navy} />
      </View>
      <Text style={styles.linkLabel}>{label}</Text>
      <Feather name="chevron-right" size={18} color={theme.colors.textMuted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const currentUser = useAppStore((s) => s.currentUser);
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const setUploadedCards = useAppStore((s) => s.setUploadedCards);
  const removeUploadedCard = useAppStore((s) => s.removeUploadedCard);
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters);
  const setSearchRadius = useAppStore((s) => s.setSearchRadius);
  const logout = useAppStore((s) => s.logout);
  const [customRadius, setCustomRadius] = useState('');
  const [notifying, setNotifying] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const cards = await api.getUserCards();
          setUploadedCards(cards as Parameters<typeof setUploadedCards>[0]);
        } catch {
          // keep local store if backend offline
        }
      })();
    }, [setUploadedCards])
  );

  const simulateNearbyPurchase = async () => {
    if (notifying) return;
    setNotifying(true);
    try {
      await scheduleNearbyPurchaseDemo();
      try {
        const note = (await persistNotification({
          title: 'Missed opportunity nearby',
          body: 'You paid on a card that missed a better nearby deal. Open Savings to review.',
          screen: 'savings',
        })) as {
          id?: string;
          title?: string;
          body?: string;
          createdAt?: string;
        };
        useAppStore.getState().addNotification({
          id: note.id,
          title: note.title || 'Missed opportunity nearby',
          body:
            note.body ||
            'You paid on a card that missed a better nearby deal.',
          createdAt: note.createdAt || 'Just now',
          screen: 'savings',
        });
      } catch (error: any) {
        Alert.alert(
          'Could not save alert',
          error?.message ||
            'The push was sent, but we could not update your inbox. Please try again.'
        );
      }
      Alert.alert(
        'Alert scheduled',
        'You will receive a nearby offer notification shortly.'
      );
    } catch {
      Alert.alert(
        'Notifications disabled',
        'Enable notifications for HisaabAI UBL in system settings, then try again.'
      );
    } finally {
      setNotifying(false);
    }
  };

  const applyCustomRadius = async () => {
    const meters = Number(customRadius.replace(/\D/g, ''));
    if (!meters || meters < 100) {
      Alert.alert('Invalid radius', 'Enter at least 100 meters.');
      return;
    }
    setSearchRadius(meters);
    setCustomRadius('');
    try {
      await persistRadius(meters);
    } catch {
      // already cached in store
    }
  };

  const syncRadius = async (meters: number) => {
    setSearchRadius(meters);
    try {
      await persistRadius(meters);
    } catch {
      // already cached in store
    }
  };

  const onLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          logout();
          setApiUserId(null);
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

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
        keyboardShouldPersistTaps="handled"
      >
        <FadeIn>
          <Text style={styles.caption}>Settings</Text>
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(currentUser?.name || 'U').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.title}>{currentUser?.name || 'Guest'}</Text>
              <Text style={styles.sub}>
                {uploadedCards.length} linked card
                {uploadedCards.length === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </FadeIn>

        <FadeIn delay={40}>
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Feather name="phone" size={16} color={theme.colors.navy} />
              </View>
              <View>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>
                  {currentUser.phone || 'Not set'}
                </Text>
              </View>
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={70}>
          <Text style={styles.section}>Card management</Text>
          <Text style={styles.sectionHint}>
            Add other bank cards anytime — offers update to match each card tier.
          </Text>

          {uploadedCards.map((card) => (
            <Card key={card.id} style={styles.cardRow}>
              <View
                style={[
                  styles.bankChip,
                  { backgroundColor: card.bankColor || theme.colors.navy },
                ]}
              >
                <Text style={styles.bankChipText}>
                  {(card.bankName || 'BK').slice(0, 3).toUpperCase()}
                </Text>
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardName}>{card.cardName}</Text>
                <Text style={styles.cardMeta}>
                  •••• {card.last4} · {card.tier} · {card.bankName}
                </Text>
              </View>
              <Pressable
                onPress={() => onRemove(card.id, card.cardName)}
                style={styles.trash}
              >
                <Feather name="trash-2" size={15} color={theme.colors.red} />
              </Pressable>
            </Card>
          ))}

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/upload-card',
                params: { returnTo: 'settings' },
              })
            }
            style={styles.addCard}
          >
            <Feather name="plus-circle" size={18} color={theme.colors.navy} />
            <Text style={styles.addCardText}>
              {uploadedCards.length ? 'Add another card' : 'Upload a card'}
            </Text>
          </Pressable>
        </FadeIn>

        <FadeIn delay={100}>
          <Text style={styles.section}>Offer search radius</Text>
          <Text style={styles.sectionHint}>
            Current: {formatRadius(searchRadiusMeters)}
          </Text>
          <View style={styles.radiusRow}>
            {RADIUS_PRESETS.map((meters) => {
              const active = searchRadiusMeters === meters;
              return (
                <Pressable
                  key={meters}
                  onPress={() => syncRadius(meters)}
                  style={[styles.radiusChip, active && styles.radiusChipActive]}
                >
                  <Text
                    style={[
                      styles.radiusChipText,
                      active && styles.radiusChipTextActive,
                    ]}
                  >
                    {formatRadius(meters)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.customRadius}>
            <TextInput
              style={styles.radiusInput}
              placeholder="Custom meters"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="number-pad"
              value={customRadius}
              onChangeText={(v) => setCustomRadius(v.replace(/\D/g, ''))}
            />
            <Pressable style={styles.radiusApply} onPress={applyCustomRadius}>
              <Text style={styles.radiusApplyText}>Set</Text>
            </Pressable>
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <Text style={styles.section}>Smart Spending</Text>
          <Card style={styles.linkCard}>
            <SettingsLink
              icon="bell"
              label="Notification settings"
              onPress={() => router.push('/notification-settings')}
            />
            <SettingsLink
              icon="heart"
              label="Update interests"
              onPress={() => router.push('/(auth)/interests')}
            />
            <SettingsLink
              icon="alert-circle"
              label="Missed-savings insights"
              onPress={() => router.push('/missed-savings')}
            />
            <SettingsLink
              icon="credit-card"
              label="Better card opportunity"
              onPress={() => router.push('/better-card')}
              last
            />
          </Card>
        </FadeIn>

        <FadeIn delay={130}>
          <Text style={styles.section}>Alerts</Text>
          <Card>
            <View style={styles.demoHeader}>
              <LogoBars size={0.7} />
              <Text style={styles.demoCopy}>
                Preview how a nearby offer alert appears after a card payment.
              </Text>
            </View>
            <Button
              label={
                notifying ? 'Sending…' : 'Preview nearby offer alert'
              }
              loading={notifying}
              onPress={simulateNearbyPurchase}
              style={styles.demoBtn}
            />
          </Card>
        </FadeIn>

        <FadeIn delay={160}>
          <Button
            label="Sign out"
            variant="outline"
            onPress={onLogout}
            style={styles.logoutBtn}
          />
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
  container: {
    padding: theme.spacing[20],
    paddingBottom: theme.spacing[32],
    gap: theme.spacing[12],
  },
  caption: {
    ...theme.typography.caption,
    fontWeight: '500',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
    marginBottom: theme.spacing[8],
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: theme.colors.surface,
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  sub: {
    ...theme.typography.subtitle,
    marginTop: 2,
  },
  infoCard: {
    gap: 4,
  },
  linkCard: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  linkDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  linkLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    ...theme.typography.caption,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 2,
  },
  section: {
    marginTop: theme.spacing[12],
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  sectionHint: {
    ...theme.typography.caption,
    marginTop: -4,
    marginBottom: 4,
    lineHeight: 18,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  bankChip: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankChipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardText: { flex: 1 },
  cardName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  cardMeta: {
    ...theme.typography.caption,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  trash: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.softGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[8],
    paddingVertical: theme.spacing[12],
    paddingHorizontal: 14,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.navy,
    borderStyle: 'dashed',
    backgroundColor: theme.colors.surface,
  },
  addCardText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.navy,
  },
  radiusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[8],
  },
  radiusChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  radiusChipActive: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  radiusChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  radiusChipTextActive: {
    color: theme.colors.navy,
  },
  customRadius: {
    flexDirection: 'row',
    gap: theme.spacing[8],
    marginTop: theme.spacing[4],
  },
  radiusInput: {
    flex: 1,
    height: 44,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing[12],
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  radiusApply: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusApplyText: {
    color: theme.colors.surface,
    fontWeight: '700',
    fontSize: 14,
  },
  demoHeader: {
    gap: theme.spacing[12],
    marginBottom: theme.spacing[12],
  },
  demoCopy: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  demoBtn: {
    marginTop: theme.spacing[4],
  },
  logoutBtn: {
    marginTop: theme.spacing[8],
  },
});
