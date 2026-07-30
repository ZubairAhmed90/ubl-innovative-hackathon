import { StyleSheet, View } from 'react-native';
import { theme } from '../constants/theme';

export function LogoBars({ size = 1 }: { size?: number }) {
  return (
    <View style={[styles.wrap, { height: 40 * size, gap: 6 * size }]}>
      <View
        style={[
          styles.bar,
          {
            width: 10 * size,
            height: 18 * size,
            backgroundColor: theme.colors.navy,
          },
        ]}
      />
      <View
        style={[
          styles.bar,
          {
            width: 10 * size,
            height: 36 * size,
            backgroundColor: theme.colors.blue,
          },
        ]}
      />
      <View
        style={[
          styles.bar,
          {
            width: 10 * size,
            height: 26 * size,
            backgroundColor: theme.colors.teal,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bar: {
    borderRadius: 3,
  },
});
