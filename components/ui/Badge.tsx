import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { theme } from '../../constants/theme';

type BadgeProps = {
  label: string;
  color?: string;
  style?: ViewStyle;
};

export function Badge({
  label,
  color = theme.colors.red,
  style,
}: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: color }, style]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  label: {
    color: theme.colors.surface,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
