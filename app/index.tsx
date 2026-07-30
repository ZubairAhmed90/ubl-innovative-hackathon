import { Redirect } from 'expo-router';
import { useAppStore } from '../store/useAppStore';

export default function Index() {
  const linkedCards = useAppStore((s) => s.linkedCards);
  const uploadedCards = useAppStore((s) => s.uploadedCards);

  if (linkedCards.length > 0 || uploadedCards.length > 0) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
