import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

/**
 * Keeps a single screen failure from taking down the whole OTA bundle.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Swallow — crash reporting can be added later
  }

  private onRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.wrap}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.body}>
            Please try again. Your session is still on this device.
          </Text>
          <Pressable style={styles.btn} onPress={this.onRetry}>
            <Text style={styles.btnText}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: theme.colors.background,
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  body: {
    textAlign: 'center',
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: theme.colors.navy,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },
  btnText: {
    color: theme.colors.surface,
    fontWeight: '700',
  },
});
