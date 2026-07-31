import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../../components/FadeIn';
import { Button } from '../../components/ui/Button';
import { theme } from '../../constants/theme';
import { persistRadius } from '../../lib/dbSync';
import { formatRadius } from '../../lib/distance';
import { useAppStore } from '../../store/useAppStore';

const PRESETS = [
  { label: '1 km', meters: 1000, hint: 'Nearby' },
  { label: '3 km', meters: 3000, hint: 'Recommended' },
  { label: '5 km', meters: 5000, hint: 'Wider area' },
  { label: '10 km', meters: 10000, hint: 'City range' },
];

export default function SearchRadiusScreen() {
  const searchRadiusMeters = useAppStore((s) => s.searchRadiusMeters);
  const setSearchRadius = useAppStore((s) => s.setSearchRadius);
  const [selected, setSelected] = useState(searchRadiusMeters || 2000);
  const [custom, setCustom] = useState('');
  const [customFocused, setCustomFocused] = useState(false);

  const activeMeters = useMemo(() => {
    const fromCustom = Number(custom.replace(/\D/g, ''));
    if (fromCustom > 0) return fromCustom;
    return selected || 2000;
  }, [custom, selected]);

  const onContinue = async () => {
    if (!activeMeters || activeMeters < 100) {
      Alert.alert('Choose a radius', 'Pick a preset or enter at least 100 meters.');
      return;
    }
    setSearchRadius(activeMeters);
    try {
      await persistRadius(activeMeters);
      router.push('/(auth)/link-cards');
    } catch (error: any) {
      Alert.alert(
        'Could not update radius',
        error?.message || 'Please try again.',
        [{ text: 'OK', onPress: () => router.push('/(auth)/link-cards') }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.wash} />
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

          <View style={styles.iconWrap}>
            <Feather name="crosshair" size={28} color={theme.colors.navy} />
          </View>
          <Text style={styles.title}>Search radius</Text>
          <Text style={styles.sub}>
            How far should we look for offers that match your cards?
          </Text>
        </FadeIn>

        <FadeIn delay={50}>
          <View style={styles.preview}>
            <View style={styles.previewRingOuter}>
              <View style={styles.previewRingMid}>
                <View style={styles.previewCore}>
                  <Feather name="map-pin" size={18} color={theme.colors.surface} />
                </View>
              </View>
            </View>
            <Text style={styles.previewValue}>{formatRadius(activeMeters)}</Text>
            <Text style={styles.previewHint}>Offer search distance</Text>
          </View>
        </FadeIn>

        <FadeIn delay={80}>
          <View style={styles.presets}>
            {PRESETS.map((preset) => {
              const active = !custom && selected === preset.meters;
              return (
                <Pressable
                  key={preset.meters}
                  onPress={() => {
                    setCustom('');
                    setSelected(preset.meters);
                  }}
                  style={[styles.preset, active && styles.presetActive]}
                >
                  <Text
                    style={[
                      styles.presetLabel,
                      active && styles.presetLabelActive,
                    ]}
                  >
                    {preset.label}
                  </Text>
                  <Text
                    style={[
                      styles.presetHint,
                      active && styles.presetHintActive,
                    ]}
                  >
                    {preset.hint}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.or}>Or enter custom meters</Text>
          <View
            style={[styles.inputRow, customFocused && styles.inputRowFocused]}
          >
            <Feather
              name="edit-3"
              size={16}
              color={theme.colors.textMuted}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="e.g. 1500"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="number-pad"
              value={custom}
              onChangeText={(value) => {
                setCustom(value.replace(/\D/g, ''));
                if (value) setSelected(0);
              }}
              onFocus={() => setCustomFocused(true)}
              onBlur={() => setCustomFocused(false)}
            />
            <Text style={styles.unit}>m</Text>
          </View>
        </FadeIn>

        <Button
          label={`Continue with ${formatRadius(activeMeters)}`}
          onPress={onContinue}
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
  wash: {
    ...StyleSheet.absoluteFill,
    height: 220,
    backgroundColor: theme.colors.softBlue,
    opacity: 0.45,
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
    marginBottom: theme.spacing[20],
    ...theme.shadow.card,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[16],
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
    marginBottom: theme.spacing[20],
    lineHeight: 22,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing[20],
    marginBottom: theme.spacing[20],
    ...theme.shadow.card,
  },
  previewRingOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: theme.colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRingMid: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: theme.colors.blue,
    opacity: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCore: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewValue: {
    marginTop: theme.spacing[12],
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.navy,
    letterSpacing: -0.4,
  },
  previewHint: {
    ...theme.typography.caption,
    marginTop: 4,
    fontWeight: '600',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[12],
  },
  preset: {
    width: '47%',
    flexGrow: 1,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing[12],
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    ...theme.shadow.card,
  },
  presetActive: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  presetLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  presetLabelActive: {
    color: theme.colors.navy,
  },
  presetHint: {
    ...theme.typography.caption,
    marginTop: 4,
  },
  presetHintActive: {
    color: theme.colors.blue,
    fontWeight: '600',
  },
  or: {
    ...theme.typography.caption,
    marginTop: theme.spacing[20],
    marginBottom: theme.spacing[8],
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
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  unit: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  continueBtn: {
    marginTop: 'auto',
    marginBottom: theme.spacing[16],
  },
});
