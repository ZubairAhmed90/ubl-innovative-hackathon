import { api, getApiUserId } from './api';
import { useAppStore, type UploadedCard } from '../store/useAppStore';

const USE_BACKEND =
  String(process.env.EXPO_PUBLIC_USE_BACKEND || '').toLowerCase() === 'true';

async function tryBackend<T>(fn: () => Promise<T>): Promise<T | null> {
  if (!USE_BACKEND) return null;
  try {
    return await fn();
  } catch {
    return null;
  }
}

/** Cache-first card upload — always saves on device; API only if enabled. */
export async function persistCardUpload(input: {
  bankId: string;
  cardProductId: string;
  cardNumber: string;
  holderName: string;
  expiryMonth: number;
  expiryYear: number;
  cardName?: string;
  tier?: string;
  network?: string;
  bankName?: string;
  bankColor?: string;
}): Promise<UploadedCard> {
  const remote = await tryBackend(() => api.uploadCard(input));
  if (remote && (remote as any).id) {
    const card = remote as UploadedCard;
    useAppStore.getState().upsertUploadedCard(card);
    return card;
  }

  const last4 = String(input.cardNumber).replace(/\D/g, '').slice(-4) || '0000';
  const card: UploadedCard = {
    id: `cache-card-${Date.now()}`,
    bankId: input.bankId,
    cardProductId: input.cardProductId,
    last4,
    holderName: input.holderName,
    expiryMonth: input.expiryMonth || 12,
    expiryYear: input.expiryYear || 2028,
    cardName: input.cardName || 'Card',
    tier: input.tier || 'classic',
    network: input.network || 'Visa',
    bankName: input.bankName || input.bankId,
    bankColor: input.bankColor || '#1a4a8a',
  };
  useAppStore.getState().upsertUploadedCard(card);
  return card;
}

export async function persistRadius(meters: number) {
  useAppStore.getState().setSearchRadius(meters);
  await tryBackend(() => api.updateProfile({ searchRadiusMeters: meters }));
  return { ok: true, searchRadiusMeters: meters, cached: true };
}

export async function persistLocation(input: {
  lat: number;
  lng: number;
  area?: string;
}) {
  useAppStore.getState().setUserLocation({
    lat: input.lat,
    lng: input.lng,
    area: input.area,
  });
  await tryBackend(() => api.updateLocation(input));
  return { ok: true, cached: true };
}

export async function persistRedemption(input: {
  offerId: string;
  amountSaved?: number;
}) {
  const amount = Number(input.amountSaved) || 0;
  const remote = await tryBackend(() => api.redeemOffer(input));
  if (remote && (remote as any).amountSaved != null) {
    useAppStore
      .getState()
      .redeemOffer(input.offerId, Number((remote as any).amountSaved));
    return remote;
  }
  useAppStore.getState().redeemOffer(input.offerId, amount);
  return {
    offerId: input.offerId,
    amountSaved: amount,
    date: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    cached: true,
  };
}

export async function persistNotification(input: {
  title: string;
  body: string;
  screen?: string;
  offerId?: string;
}) {
  const remote = await tryBackend(() => api.createNotification(input));
  if (remote && (remote as any).id) {
    useAppStore.getState().addNotification({
      id: (remote as any).id,
      title: (remote as any).title || input.title,
      body: (remote as any).body || input.body,
      createdAt: (remote as any).createdAt || 'Just now',
      screen: input.screen as any,
      offerId: input.offerId,
    });
    return remote;
  }

  const local = {
    id: `n-cache-${Date.now()}`,
    title: input.title,
    body: input.body,
    createdAt: 'Just now',
    screen: input.screen,
    offerId: input.offerId,
  };
  useAppStore.getState().addNotification(local as any);
  return local;
}

export async function persistRemoveCard(cardId: string) {
  await tryBackend(() => api.removeCard(cardId));
  useAppStore.getState().removeUploadedCard(cardId);
  return { ok: true, cached: true };
}

export function getCachedUserId() {
  return getApiUserId() || useAppStore.getState().userId;
}
