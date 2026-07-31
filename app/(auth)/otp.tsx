/**
 * OTP screen — DISABLED for prototype / demo.
 * Kept so we can re-enable later (Nodemailer / SMS).
 * Login now uses api.demoLogin → search-radius directly.
 *
 * To restore: uncomment the component body below and point login
 * back to `/(auth)/otp` after sendOtp.
 */

import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { theme } from '../../constants/theme';

export default function OtpScreenDisabled() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.box}>
        <Text style={styles.title}>OTP skipped</Text>
        <Text style={styles.sub}>
          Prototype mode signs in without OTP. Use Continue on the login screen.
        </Text>
        <Button label="Back to login" onPress={() => router.replace('/(auth)/login')} />
      </View>
    </SafeAreaView>
  );
}

/*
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
import { api, setApiUserId } from '../../lib/api';
import { hydrateUserSession } from '../../lib/session';

const OTP_LENGTH = 6;
const MIN_OTP_LENGTH = 4;

export default function OtpScreen() {
  const { phone, email } = useLocalSearchParams<{ phone?: string; email?: string }>();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  // ... full OTP UI + api.verifyOtp — restore when ready
}
*/

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    padding: theme.spacing[24],
  },
  box: { gap: theme.spacing[16] },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  sub: {
    ...theme.typography.subtitle,
    lineHeight: 22,
  },
});
