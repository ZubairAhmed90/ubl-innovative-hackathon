import { Platform } from 'react-native';
import Constants from 'expo-constants';

function resolveApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as { manifest?: { debuggerHost?: string } }).manifest
      ?.debuggerHost;

  if (hostUri) {
    const host = String(hostUri).split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3001/api`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001/api';
  }

  return 'http://localhost:3001/api';
}

const API_BASE = resolveApiBase();
const REQUEST_TIMEOUT_MS = 12000;
let activeUserId = '';

export function setApiUserId(userId: string | null | undefined) {
  activeUserId = (userId && String(userId).trim()) || '';
}

export function getApiUserId() {
  return activeUserId;
}

type RequestOptions = RequestInit & {
  headers?: Record<string, string>;
};

async function request<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.headers) {
    Object.assign(headers, options.headers);
  }
  if (activeUserId) {
    headers['x-user-id'] = activeUserId;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const text = await response.text();
    let data: { message?: string | string[]; error?: string } | null = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }

    if (!response.ok) {
      const message =
        (data && (data.message || data.error)) ||
        `Request failed (${response.status})`;
      throw new Error(Array.isArray(message) ? message.join(', ') : message);
    }

    return data as T;
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new Error('Request timed out — check your API connection');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  health: () => request('/health'),
  sendOtp: (body: Record<string, unknown>) =>
    request('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  verifyOtp: (body: Record<string, unknown>) =>
    request('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  /** Prototype sign-in (no OTP) — creates/loads user in DB */
  demoLogin: (body: Record<string, unknown>) =>
    request('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getBanks: () => request('/banks'),
  getBank: (bankId: string) => request(`/banks/${bankId}`),
  getCardProducts: (bankId: string) =>
    request(`/banks/${bankId}/card-products`),
  getCategories: () => request('/categories'),
  getCategoryDashboard: () => request('/categories/dashboard'),
  getUserCards: () => request('/cards'),
  uploadCard: (body: Record<string, unknown>) =>
    request('/cards/upload', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  removeCard: (cardId: string) =>
    request(`/cards/${cardId}`, {
      method: 'DELETE',
    }),
  getOffers: (categoryId?: string | null) => {
    const query = categoryId
      ? `?categoryId=${encodeURIComponent(categoryId)}`
      : '';
    return request(`/offers${query}`);
  },
  getPersonalizedOffers: (
    categoryId?: string | null,
    radiusMeters?: number | null
  ) => {
    const params = new URLSearchParams();
    if (categoryId) params.set('categoryId', categoryId);
    if (radiusMeters != null) params.set('radiusMeters', String(radiusMeters));
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/offers/personalized${query}`);
  },
  getNearbyOffers: (radiusMeters: number, categoryId?: string | null) => {
    const params = new URLSearchParams({
      radiusMeters: String(radiusMeters),
    });
    if (categoryId) params.set('categoryId', categoryId);
    return request(`/offers/nearby?${params.toString()}`);
  },
  getOffer: (offerId: string) => request(`/offers/${offerId}`),
  getRadar: (params?: {
    radiusMeters?: number | null;
    lat?: number | null;
    lng?: number | null;
  }) => {
    const search = new URLSearchParams();
    if (params?.radiusMeters != null) {
      search.set('radiusMeters', String(params.radiusMeters));
    }
    if (params?.lat != null) search.set('lat', String(params.lat));
    if (params?.lng != null) search.set('lng', String(params.lng));
    const query = search.toString() ? `?${search.toString()}` : '';
    return request(`/radar${query}`);
  },
  getRadarScan: (params?: {
    radiusMeters?: number | null;
    lat?: number | null;
    lng?: number | null;
  }) => {
    const search = new URLSearchParams();
    if (params?.radiusMeters != null) {
      search.set('radiusMeters', String(params.radiusMeters));
    }
    if (params?.lat != null) search.set('lat', String(params.lat));
    if (params?.lng != null) search.set('lng', String(params.lng));
    const query = search.toString() ? `?${search.toString()}` : '';
    return request(`/radar/scan${query}`);
  },
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id: string) =>
    request(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    request('/notifications/read-all', { method: 'POST' }),
  createNotification: (body: Record<string, unknown>) =>
    request('/notifications', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getRedemptions: () => request('/redemptions'),
  redeemOffer: (body: Record<string, unknown>) =>
    request('/redemptions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getSavingsSummary: () => request('/savings/summary'),
  getProfile: () => request('/users/me'),
  getSession: () => request('/users/me/session'),
  updateProfile: (body: Record<string, unknown>) =>
    request('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  updateLocation: (body: Record<string, unknown>) =>
    request('/users/me/location', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export { API_BASE };
