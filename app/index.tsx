import { Redirect } from 'expo-router';
import { useAppStore } from '../store/useAppStore';

export default function Index() {
  const linkedCards = useAppStore((s) => s.linkedCards) || [];
  const uploadedCards = useAppStore((s) => s.uploadedCards) || [];
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const hasCards = linkedCards.length > 0 || uploadedCards.length > 0;

  if (isAuthenticated && (onboardingComplete || hasCards)) {
    return <Redirect href="/(tabs)" />;
  }

  if (isAuthenticated && !hasCards) {
    return <Redirect href="/(auth)/link-cards" />;
  }

  return <Redirect href="/(auth)/login" />;
}
