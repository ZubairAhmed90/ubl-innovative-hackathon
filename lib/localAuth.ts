import { banks } from '../data/banks';
import { cardProducts } from '../data/cardProducts';
import { setApiUserId } from './api';
import {
  useAppStore,
  type AppNotification,
  type Redemption,
  type UploadedCard,
} from '../store/useAppStore';

function phoneToLocalUserId(phone: string) {
  const digits = String(phone).replace(/\D/g, '');
  const tail = digits.slice(-10) || 'guest';
  return `local-${tail}`;
}

function displayNameFromPhone(phone: string) {
  const digits = String(phone).replace(/\D/g, '');
  return `Member ${digits.slice(-4) || '0000'}`;
}

function buildSeedCards(holderName: string): UploadedCard[] {
  const ubl = cardProducts.find((p) => p.id === 'ubl-platinum');
  const hbl = cardProducts.find((p) => p.id === 'hbl-classic');
  const ublBank = banks.find((b) => b.id === 'ubl');
  const hblBank = banks.find((b) => b.id === 'hbl');

  return [
    {
      id: `card-ubl-${Date.now()}`,
      bankId: 'ubl',
      cardProductId: ubl?.id || 'ubl-platinum',
      last4: String(4000 + Math.floor(Math.random() * 5999)),
      holderName,
      expiryMonth: 12,
      expiryYear: 2028,
      cardName: ubl?.name || 'UBL Platinum',
      tier: ubl?.tier || 'platinum',
      network: ubl?.network || 'Visa',
      bankName: ublBank?.name || 'UBL Bank',
      bankColor: ublBank?.color || '#1a4a8a',
    },
    {
      id: `card-hbl-${Date.now() + 1}`,
      bankId: 'hbl',
      cardProductId: hbl?.id || 'hbl-classic',
      last4: String(4000 + Math.floor(Math.random() * 5999)),
      holderName,
      expiryMonth: 12,
      expiryYear: 2028,
      cardName: hbl?.name || 'HBL Classic',
      tier: hbl?.tier || 'classic',
      network: hbl?.network || 'Visa',
      bankName: hblBank?.name || 'HBL',
      bankColor: hblBank?.color || '#2e86d6',
    },
  ];
}

function buildSeedNotifications(): AppNotification[] {
  return [
    {
      id: `n-welcome-${Date.now()}`,
      title: 'Welcome to HisaabAI UBL',
      body: 'Discover nearby UBL offers matched to your cards and interests.',
      createdAt: 'Just now',
      read: false,
      screen: 'explore',
    },
    {
      id: `n-radar-${Date.now() + 1}`,
      title: 'Radar is ready',
      body: 'Open Radar to see nearby food, clothes, and spa niches.',
      createdAt: 'Just now',
      read: false,
      screen: 'radar',
    },
  ];
}

function buildSeedRedemptions(): Redemption[] {
  return [
    {
      offerId: 'cafe-flo',
      amountSaved: 630,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    },
  ];
}

/**
 * Cache-first sign-in for the prototype.
 * Saves user + mock cards/notifications into Zustand (AsyncStorage).
 * Optionally tries the API later without blocking.
 */
export async function loginToDeviceCache(phone: string) {
  const trimmed = phone.trim();
  const existing = useAppStore.getState();
  const sameUser =
    existing.isAuthenticated &&
    String(existing.currentUser?.phone || '').replace(/\D/g, '') ===
      trimmed.replace(/\D/g, '') &&
    (existing.uploadedCards?.length || 0) > 0;

  if (sameUser && existing.userId) {
    setApiUserId(existing.userId);
    return {
      userId: existing.userId,
      seeded: false,
      cached: true,
    };
  }

  const userId = phoneToLocalUserId(trimmed);
  const name = displayNameFromPhone(trimmed);
  const cards = buildSeedCards(name);
  const notifications = buildSeedNotifications();
  const redemptions = buildSeedRedemptions();

  setApiUserId(userId);
  useAppStore.getState().hydrateSession({
    userId,
    profile: {
      name,
      phone: trimmed,
      monthlySpend: 45000,
      area: 'Gulberg III',
      searchRadiusMeters: existing.searchRadiusMeters || 2000,
      totalSaved: redemptions.reduce((s, r) => s + r.amountSaved, 0),
      latitude: 24.8605,
      longitude: 67.0092,
    },
    cards,
    notifications,
    redemptions,
  });

  // Persist is automatic via zustand persist middleware
  return {
    userId,
    seeded: true,
    cached: true,
  };
}
