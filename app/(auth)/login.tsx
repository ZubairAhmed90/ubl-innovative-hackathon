import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { LogoBars } from '../../components/LogoBars';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { theme } from '../../constants/theme';
import { loginToDeviceCache } from '../../lib/localAuth';
import { useAppStore } from '../../store/useAppStore';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const setStorePhone = useAppStore((s) => s.setPhone);

  const onContinue = async () => {
    const trimmed = phone.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (!trimmed) {
      Alert.alert('Enter your mobile number');
      return;
    }
    if (digits.length < 10) {
      Alert.alert(
        'Invalid number',
        'Enter a valid mobile number with at least 10 digits.'
      );
      return;
    }

    setLoading(true);
    setStorePhone(trimmed);
    try {
      await loginToDeviceCache(trimmed);
      router.push('/(auth)/consent');
    } catch (error: any) {
      Alert.alert(
        'Could not sign in',
        error?.message || 'Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.wash} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <FadeIn>
            <View style={styles.hero}>
              <LogoBars size={1.1} />
              <Text style={styles.wordmark}>HisaabAI UBL</Text>
              <Text style={styles.tagline}>Every card. Every deal. One app.</Text>
            </View>
          </FadeIn>

          <FadeIn delay={80} style={styles.form}>
            <Text style={styles.label}>MOBILE NUMBER</Text>
            <View style={[styles.inputRow, focused && styles.inputRowFocused]}>
              <Text style={styles.country}>PK</Text>
              <View style={styles.divider} />
              <TextInput
                style={styles.input}
                placeholder="+92 300 1234567"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </View>

            <Text style={styles.demoHint}>
              Enter the mobile number linked to your UBL Digital account.
            </Text>

            <Button
              label="Continue"
              loading={loading}
              onPress={onContinue}
              style={styles.sendBtn}
            />

            <Text style={styles.legal}>
              By continuing you agree to our{' '}
              <Text
                style={styles.link}
                onPress={() => Alert.alert('Terms of Service')}
              >
                Terms of Service
              </Text>{' '}
              and{' '}
              <Text
                style={styles.link}
                onPress={() => Alert.alert('Privacy Policy')}
              >
                Privacy Policy
              </Text>
            </Text>
          </FadeIn>

          <FadeIn delay={140}>
            <Card style={styles.trustCard}>
              <View style={styles.trustRow}>
                <View style={styles.shield}>
                  <Feather name="shield" size={16} color={theme.colors.teal} />
                </View>
                <View style={styles.trustText}>
                  <Text style={styles.trustTitle}>Bank-grade encryption</Text>
                  <Text style={styles.trustSub}>
                    We never store your PIN or passwords
                  </Text>
                </View>
              </View>
            </Card>
          </FadeIn>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  wash: {
    ...StyleSheet.absoluteFill,
    height: 280,
    backgroundColor: theme.colors.softBlue,
    opacity: 0.55,
  },
  flex: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing[24],
    justifyContent: 'center',
    gap: theme.spacing[32],
  },
  hero: {
    alignItems: 'center',
    gap: theme.spacing[8],
  },
  wordmark: {
    fontSize: 30,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
    marginTop: theme.spacing[8],
  },
  tagline: {
    ...theme.typography.subtitle,
    textAlign: 'center',
  },
  form: {
    gap: theme.spacing[12],
  },
  label: {
    ...theme.typography.caption,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing[12],
    height: 54,
    ...theme.shadow.card,
  },
  inputRowFocused: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  country: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.navy,
    paddingRight: theme.spacing[12],
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: theme.colors.border,
  },
  input: {
    flex: 1,
    paddingHorizontal: theme.spacing[12],
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  demoHint: {
    ...theme.typography.caption,
    lineHeight: 17,
  },
  sendBtn: {
    marginTop: theme.spacing[8],
  },
  legal: {
    ...theme.typography.caption,
    textAlign: 'center',
    lineHeight: 18,
  },
  link: {
    color: theme.colors.blue,
    fontWeight: '600',
  },
  trustCard: {
    marginTop: 'auto',
    marginBottom: theme.spacing[16],
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  shield: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.softTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustText: {
    flex: 1,
  },
  trustTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  trustSub: {
    ...theme.typography.caption,
    marginTop: 2,
  },
});
