import { Platform } from 'react-native';
import Constants from 'expo-constants';

function resolveApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // When Expo is running, reuse the LAN host so a physical device can hit the Nest API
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

  // Android emulator maps host loopback to 10.0.2.2
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001/api';
  }

  return 'http://localhost:3001/api';
}

const API_BASE = resolveApiBase();
const DEFAULT_USER_ID = 'user-zara';

type RequestOptions = RequestInit & {
  headers?: Record<string, string>;
};

async function request<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': DEFAULT_USER_ID,
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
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
}

export const api = {
  getBanks: () => request('/banks'),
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
  getPersonalizedOffers: (categoryId?: string | null) => {
    const query = categoryId
      ? `?categoryId=${encodeURIComponent(categoryId)}`
      : '';
    return request(`/offers/personalized${query}`);
  },
  getOffer: (offerId: string) => request(`/offers/${offerId}`),
  getProfile: () => request('/users/me'),
  updateLocation: (body: Record<string, unknown>) =>
    request('/users/me/location', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export { API_BASE, DEFAULT_USER_ID };
