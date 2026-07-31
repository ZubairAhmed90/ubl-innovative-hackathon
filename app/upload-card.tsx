import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { CardScanner, type ScannedCardResult } from '../components/CardScanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { banks as localBanks } from '../data/banks';
import { productsForBank } from '../data/cardProducts';
import { theme } from '../constants/theme';
import { api } from '../lib/api';
import { persistCardUpload } from '../lib/dbSync';
import { useAppStore } from '../store/useAppStore';

type Bank = {
  id: string;
  name: string;
  subtitle: string;
  initials: string;
  color: string;
};

type CardProduct = {
  id: string;
  bankId: string;
  name: string;
  tier: string;
  network: string;
  description: string;
};

type Step = 'bank' | 'product' | 'details';

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

function finishNavigation(returnTo?: string) {
  if (returnTo === 'link-cards') {
    router.replace('/(auth)/link-cards');
  } else if (returnTo === 'settings') {
    router.replace('/(tabs)/profile');
  } else if (returnTo === 'cards') {
    router.replace('/(tabs)/cards');
  } else if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/explore');
  }
}

export default function UploadCardScreen() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const currentUser = useAppStore((s) => s.currentUser);

  const [step, setStep] = useState<Step>('bank');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedBadge, setScannedBadge] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<CardProduct | null>(
    null
  );
  const [cardNumber, setCardNumber] = useState('');
  const [holderName, setHolderName] = useState(currentUser.name || 'Zara Ahmed');
  const [expiryMonth, setExpiryMonth] = useState('12');
  const [expiryYear, setExpiryYear] = useState('2028');

  const onScanned = (result: ScannedCardResult) => {
    setCardNumber(result.cardNumber);
    setHolderName(result.holderName);
    setExpiryMonth(result.expiryMonth);
    setExpiryYear(result.expiryYear);
    setScannedBadge(true);
    setScannerOpen(false);
    Alert.alert(
      'Card scanned',
      `•••• ${result.cardNumber.replace(/\D/g, '').slice(-4)} detected. Review and tap Upload to add this card.`
    );
  };

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getBanks();
        setBanks(data as Bank[]);
      } catch {
        setBanks(localBanks);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectBank = async (bank: Bank) => {
    setSelectedBank(bank);
    setSelectedProduct(null);
    setLoading(true);
    try {
      const data = await api.getCardProducts(bank.id);
      setProducts(data as CardProduct[]);
      setStep('product');
    } catch {
      setProducts(productsForBank(bank.id));
      setStep('product');
    } finally {
      setLoading(false);
    }
  };

  const selectProduct = (product: CardProduct) => {
    setSelectedProduct(product);
    setStep('details');
  };

  const onSubmit = async () => {
    if (!selectedBank || !selectedProduct) return;
    if (!cardNumber.trim() || !holderName.trim()) {
      Alert.alert('Missing details', 'Enter card number and holder name');
      return;
    }

    setSaving(true);
    try {
      const card = await persistCardUpload({
        bankId: selectedBank.id,
        cardProductId: selectedProduct.id,
        cardNumber: cardNumber.trim(),
        holderName: holderName.trim(),
        expiryMonth: Number(expiryMonth),
        expiryYear: Number(expiryYear),
        cardName: selectedProduct.name,
        tier: selectedProduct.tier,
        network: selectedProduct.network,
        bankName: selectedBank.name,
        bankColor: selectedBank.color,
      });
      Alert.alert(
        'Card linked',
        `${card.cardName} •••• ${card.last4} is ready for personalized offers.`,
        [{ text: 'OK', onPress: () => finishNavigation(returnTo) }]
      );
    } catch (error: any) {
      Alert.alert(
        'Could not link card',
        error?.message || 'Unable to add this card. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <FadeIn>
            <Pressable style={styles.back} onPress={() => router.back()}>
              <Feather
                name="chevron-left"
                size={22}
                color={theme.colors.textPrimary}
              />
            </Pressable>
            <Text style={styles.caption}>Add card</Text>
            <Text style={styles.title}>
              {step === 'bank' && 'Select your bank'}
              {step === 'product' && 'Choose card type'}
              {step === 'details' && 'Enter card details'}
            </Text>
            <Text style={styles.sub}>
              Offers are matched to your bank + card tier (Classic / Gold /
              Platinum) and your location & spend profile.
            </Text>

            <View style={styles.steps}>
              {(['bank', 'product', 'details'] as Step[]).map((item, index) => (
                <View
                  key={item}
                  style={[
                    styles.stepDot,
                    step === item && styles.stepDotActive,
                    (step === 'product' && index === 0) ||
                    (step === 'details' && index < 2)
                      ? styles.stepDotDone
                      : null,
                  ]}
                />
              ))}
            </View>
          </FadeIn>

          {loading ? (
            <ActivityIndicator
              color={theme.colors.navy}
              style={{ marginTop: 40 }}
            />
          ) : null}

          {!loading && step === 'bank' ? (
            <View style={styles.list}>
              {banks.map((bank, index) => (
                <FadeIn key={bank.id} delay={40 + index * 40}>
                  <Pressable onPress={() => selectBank(bank)}>
                    <Card style={styles.row}>
                      <View
                        style={[
                          styles.avatar,
                          { backgroundColor: bank.color },
                        ]}
                      >
                        <Text style={styles.avatarText}>{bank.initials}</Text>
                      </View>
                      <View style={styles.rowText}>
                        <Text style={styles.rowTitle}>{bank.name}</Text>
                        <Text style={styles.rowSub}>{bank.subtitle}</Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={18}
                        color={theme.colors.textMuted}
                      />
                    </Card>
                  </Pressable>
                </FadeIn>
              ))}
            </View>
          ) : null}

          {!loading && step === 'product' ? (
            <View style={styles.list}>
              <Pressable
                onPress={() => setStep('bank')}
                style={styles.changeLink}
              >
                <Text style={styles.changeText}>
                  ← Change bank ({selectedBank?.name})
                </Text>
              </Pressable>
              {products.map((product, index) => (
                <FadeIn key={product.id} delay={40 + index * 40}>
                  <Pressable onPress={() => selectProduct(product)}>
                    <Card style={styles.row}>
                      <View style={styles.tierPill}>
                        <Text style={styles.tierText}>{product.tier}</Text>
                      </View>
                      <View style={styles.rowText}>
                        <Text style={styles.rowTitle}>{product.name}</Text>
                        <Text style={styles.rowSub}>
                          {product.network} · {product.description}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={18}
                        color={theme.colors.textMuted}
                      />
                    </Card>
                  </Pressable>
                </FadeIn>
              ))}
            </View>
          ) : null}

          {!loading && step === 'details' ? (
            <FadeIn delay={40}>
              <Pressable
                onPress={() => setStep('product')}
                style={styles.changeLink}
              >
                <Text style={styles.changeText}>
                  ← Change card ({selectedProduct?.name})
                </Text>
              </Pressable>

              <Pressable
                style={styles.scanCta}
                onPress={() => setScannerOpen(true)}
              >
                <View style={styles.scanIcon}>
                  <Feather name="camera" size={20} color={theme.colors.navy} />
                </View>
                <View style={styles.scanCopy}>
                  <Text style={styles.scanTitle}>Scan card with camera</Text>
                  <Text style={styles.scanSub}>
                    Auto-fill number, name & expiry
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={theme.colors.navy}
                />
              </Pressable>

              {scannedBadge ? (
                <View style={styles.scannedPill}>
                  <Feather name="check-circle" size={14} color={theme.colors.teal} />
                  <Text style={styles.scannedText}>Filled from scan</Text>
                </View>
              ) : null}

              <Card style={styles.formCard}>
                <Text style={styles.label}>CARD HOLDER</Text>
                <TextInput
                  style={styles.input}
                  value={holderName}
                  onChangeText={(v) => {
                    setScannedBadge(false);
                    setHolderName(v);
                  }}
                  placeholder="Name on card"
                  placeholderTextColor={theme.colors.textMuted}
                />

                <Text style={styles.label}>CARD NUMBER</Text>
                <TextInput
                  style={styles.input}
                  value={cardNumber}
                  onChangeText={(v) => {
                    setScannedBadge(false);
                    setCardNumber(formatCardNumber(v));
                  }}
                  placeholder="4111 1111 1111 4821"
                  placeholderTextColor={theme.colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={23}
                />
                <Text style={styles.hint}>
                  Only last 4 digits are stored on the server.
                </Text>

                <View style={styles.expiryRow}>
                  <View style={styles.expiryCol}>
                    <Text style={styles.label}>MONTH</Text>
                    <TextInput
                      style={styles.input}
                      value={expiryMonth}
                      onChangeText={(v) => {
                        setScannedBadge(false);
                        setExpiryMonth(v.replace(/\D/g, '').slice(0, 2));
                      }}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="MM"
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>
                  <View style={styles.expiryCol}>
                    <Text style={styles.label}>YEAR</Text>
                    <TextInput
                      style={styles.input}
                      value={expiryYear}
                      onChangeText={(v) => {
                        setScannedBadge(false);
                        setExpiryYear(v.replace(/\D/g, '').slice(0, 4));
                      }}
                      keyboardType="number-pad"
                      maxLength={4}
                      placeholder="YYYY"
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>
                </View>
              </Card>

              <Button
                label={saving ? 'Uploading…' : 'Upload card'}
                loading={saving}
                onPress={onSubmit}
                style={styles.submit}
              />

              <CardScanner
                visible={scannerOpen}
                bankName={selectedBank?.name}
                network={selectedProduct?.network}
                holderHint={currentUser.name || holderName}
                onClose={() => setScannerOpen(false)}
                onScanned={onScanned}
              />
            </FadeIn>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  flex: { flex: 1 },
  container: { padding: theme.spacing[20], paddingBottom: 40 },
  back: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[16],
  },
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
    lineHeight: 22,
  },
  steps: {
    flexDirection: 'row',
    gap: 8,
    marginTop: theme.spacing[16],
    marginBottom: theme.spacing[20],
  },
  stepDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  stepDotActive: { backgroundColor: theme.colors.navy },
  stepDotDone: { backgroundColor: theme.colors.teal },
  list: { gap: theme.spacing[12] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  rowText: { flex: 1 },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  rowSub: { ...theme.typography.caption, marginTop: 3 },
  tierPill: {
    backgroundColor: theme.colors.softBlue,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  tierText: {
    color: theme.colors.navy,
    fontWeight: '800',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  changeLink: { marginBottom: theme.spacing[8] },
  changeText: { color: theme.colors.blue, fontWeight: '600' },
  scanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
    backgroundColor: theme.colors.softBlue,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.navy,
    padding: theme.spacing[12],
    marginBottom: theme.spacing[12],
  },
  scanIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCopy: { flex: 1 },
  scanTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.navy,
  },
  scanSub: {
    ...theme.typography.caption,
    marginTop: 2,
    color: theme.colors.blue,
  },
  scannedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.softTeal,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    marginBottom: theme.spacing[8],
  },
  scannedText: {
    color: theme.colors.teal,
    fontWeight: '700',
    fontSize: 12,
  },
  formCard: { gap: theme.spacing[8] },
  label: {
    ...theme.typography.caption,
    letterSpacing: 1,
    fontWeight: '700',
    marginTop: theme.spacing[8],
  },
  input: {
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing[12],
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  hint: { ...theme.typography.caption, marginTop: 2 },
  expiryRow: { flexDirection: 'row', gap: theme.spacing[12] },
  expiryCol: { flex: 1 },
  submit: { marginTop: theme.spacing[20] },
});
