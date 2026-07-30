import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { BankBadge } from '../../components/ui/BankBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { theme } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

export default function LinkCardsScreen() {
  const uploadedCards = useAppStore((s) => s.uploadedCards);
  const removeUploadedCard = useAppStore((s) => s.removeUploadedCard);
  const hasLinked = uploadedCards.length > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <FadeIn>
          <Text style={styles.title}>Link your cards</Text>
          <Text style={styles.sub}>
            Upload each card so we can match offers by bank and card tier
          </Text>
        </FadeIn>

        <View style={styles.list}>
          {uploadedCards.map((card, index) => (
            <FadeIn key={card.id} delay={40 + index * 40}>
              <Card style={styles.row}>
                <BankBadge bankId={card.bankId} size={46} />
                <View style={styles.rowText}>
                  <Text style={styles.bankName}>{card.cardName}</Text>
                  <Text style={styles.bankSub}>
                    •••• {card.last4} · {card.tier}
                  </Text>
                </View>
                <Pressable
                  onPress={() => removeUploadedCard(card.id)}
                  style={styles.removeBtn}
                  hitSlop={8}
                >
                  <Feather name="x" size={16} color={theme.colors.red} />
                </Pressable>
              </Card>
            </FadeIn>
          ))}

          <FadeIn delay={60 + uploadedCards.length * 40}>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/upload-card',
                  params: { returnTo: 'link-cards' },
                })
              }
              style={styles.addRow}
            >
              <View style={styles.addIcon}>
                <Feather name="plus" size={20} color={theme.colors.navy} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.bankName}>
                  {hasLinked ? 'Add another card' : 'Upload a card'}
                </Text>
                <Text style={styles.bankSub}>Bank → card type → number</Text>
              </View>
              <Feather
                name="chevron-right"
                size={18}
                color={theme.colors.textMuted}
              />
            </Pressable>
          </FadeIn>
        </View>

        <Text style={styles.hint}>
          You can add or remove cards anytime from Settings
        </Text>

        <Button
          label={
            hasLinked
              ? `Continue with ${uploadedCards.length} card${
                  uploadedCards.length === 1 ? '' : 's'
                }`
              : 'Upload a card to continue'
          }
          disabled={!hasLinked}
          onPress={() => router.replace('/(tabs)')}
          style={styles.continueBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing[24],
    paddingTop: theme.spacing[24],
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  sub: {
    ...theme.typography.subtitle,
    marginTop: theme.spacing[8],
    marginBottom: theme.spacing[24],
    lineHeight: 22,
  },
  list: {
    gap: theme.spacing[12],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
    borderColor: theme.colors.teal,
    backgroundColor: theme.colors.softTeal,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.navy,
    borderStyle: 'dashed',
    padding: theme.spacing[12],
    gap: theme.spacing[12],
  },
  addIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  bankName: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  bankSub: {
    ...theme.typography.caption,
    marginTop: 3,
  },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    ...theme.typography.caption,
    textAlign: 'center',
    marginTop: theme.spacing[24],
  },
  continueBtn: {
    marginTop: 'auto',
    marginBottom: theme.spacing[16],
  },
});
