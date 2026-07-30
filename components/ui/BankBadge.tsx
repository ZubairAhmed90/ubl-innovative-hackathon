import { StyleSheet, Text, View } from 'react-native';
import { banks } from '../../data/banks';
import { theme } from '../../constants/theme';

type BankBadgeProps = {
  bankId: string;
  size?: number;
};

export function BankBadge({ bankId, size = 36 }: BankBadgeProps) {
  const bank = banks.find((item) => item.id === bankId);
  const initials = bank?.initials ?? bankId.slice(0, 3).toUpperCase();
  const backgroundColor = bank?.color ?? theme.colors.navy;
  const fontSize = size * 0.28;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: theme.colors.surface,
    fontWeight: '700',
  },
});
