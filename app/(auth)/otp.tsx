import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Button } from '../../components/ui/Button';
import { theme } from '../../constants/theme';

const OTP_LENGTH = 6;

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [seconds, setSeconds] = useState(26);
  const inputs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const code = useMemo(() => digits.join(''), [digits]);
  const isComplete = code.length === OTP_LENGTH;

  const updateDigit = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      cleaned
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((d, i) => {
          next[i] = d;
        });
      setDigits(next);
      const focusAt = Math.min(cleaned.length, OTP_LENGTH) - 1;
      inputs.current[focusAt]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = cleaned.slice(-1);
    setDigits(next);
    if (cleaned && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const onKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const onVerify = () => {
    if (!isComplete) {
      Alert.alert(
        'Enter the full code',
        'Please enter all 6 digits to continue.'
      );
      return;
    }
    router.push('/(auth)/search-radius');
  };

  const countdown = `0:${String(Math.max(seconds, 0)).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <FadeIn>
          <Pressable
            style={styles.back}
            onPress={() => router.back()}
            accessibilityRole="button"
          >
            <Feather
              name="chevron-left"
              size={22}
              color={theme.colors.textPrimary}
            />
          </Pressable>

          <Text style={styles.title}>Verify your number</Text>
          <Text style={styles.sub}>
            We sent a 6-digit code to{' '}
            <Text style={styles.phone}>{phone ?? 'your number'}</Text>
          </Text>
        </FadeIn>

        <FadeIn delay={80}>
          <View style={styles.otpRow}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputs.current[index] = ref;
                }}
                style={[
                  styles.otpBox,
                  digit !== '' && styles.otpBoxFilled,
                  focusedIndex === index && styles.otpBoxFocused,
                ]}
                value={digit}
                onChangeText={(value) => updateDigit(index, value)}
                onKeyPress={({ nativeEvent }) =>
                  onKeyPress(index, nativeEvent.key)
                }
                onFocus={() => setFocusedIndex(index)}
                keyboardType="number-pad"
                maxLength={index === 0 ? OTP_LENGTH : 1}
                selectTextOnFocus
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
              />
            ))}
          </View>

          <Text style={styles.resend}>
            {seconds > 0 ? (
              <>
                Didn't get a code? Resend in{' '}
                <Text style={styles.countdown}>{countdown}</Text>
              </>
            ) : (
              <Text style={styles.countdown} onPress={() => setSeconds(26)}>
                Resend code
              </Text>
            )}
          </Text>

          <Button
            label="Verify"
            disabled={!isComplete}
            onPress={onVerify}
            style={styles.verifyBtn}
          />
          <Text style={styles.demoHint}>Demo tip: any 6 digits work</Text>
        </FadeIn>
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
    paddingTop: theme.spacing[8],
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[28],
    ...theme.shadow.card,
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
    marginBottom: theme.spacing[32],
    lineHeight: 22,
  },
  phone: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing[8],
  },
  otpBox: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 50,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  otpBoxFilled: {
    borderColor: theme.colors.navy,
  },
  otpBoxFocused: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  resend: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing[20],
  },
  countdown: {
    color: theme.colors.blue,
    fontWeight: '700',
  },
  verifyBtn: {
    marginTop: theme.spacing[32],
  },
  demoHint: {
    ...theme.typography.caption,
    textAlign: 'center',
    marginTop: theme.spacing[12],
  },
});
