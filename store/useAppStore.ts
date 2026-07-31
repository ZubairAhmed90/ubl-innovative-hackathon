import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeAppStorage } from '../lib/safeStorage';

export type LinkedCard = {
  bankId: string;
  last4: string;
  cardId?: string;
  cardProductId?: string;
  cardName?: string;
  tier?: string;
  network?: string;
  bankName?: string;
  bankColor?: string;
  holderName?: string;
};

export type UploadedCard = {
  id: string;
  bankId: string;
  cardProductId: string;
  last4: string;
  holderName: string;
  expiryMonth: number;
  expiryYear: number;
  cardName: string;
  tier: string;
  network: string;
  bankName: string;
  bankColor: string;
};

export type Redemption = {
  offerId: string;
  amountSaved: number;
  date: string;
  merchantName?: string;
  transactionAmount?: number;
  cardLast4?: string;
  bankId?: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  screen?: 'savings' | 'offer' | 'home' | 'explore' | 'cards' | 'radar';
  offerId?: string;
};

export type NotificationPrefs = {
  locationAlerts: boolean;
  categoryIds: string[];
  frequency: 'realtime' | 'hourly' | 'daily';
  quietHoursStart: string;
  quietHoursEnd: string;
  paused: boolean;
  enabled: boolean;
};

export type OfferFilters = {
  sortBy: 'distance' | 'discount' | 'expiring';
  eligibleOnly: boolean;
  expiringSoon: boolean;
  featuredOnly: boolean;
  bankId: string | null;
};

type UserLocation = {
  lat: number;
  lng: number;
  area?: string;
};

const defaultNotificationPrefs: NotificationPrefs = {
  locationAlerts: true,
  categoryIds: [],
  frequency: 'realtime',
  quietHoursStart: '22:00',
  quietHoursEnd: '08:00',
  paused: false,
  enabled: true,
};

const defaultOfferFilters: OfferFilters = {
  sortBy: 'distance',
  eligibleOnly: false,
  expiringSoon: false,
  featuredOnly: false,
  bankId: null,
};

type AppState = {
  _hasHydrated: boolean;
  userId: string | null;
  isAuthenticated: boolean;
  onboardingComplete: boolean;
  consentCompleted: boolean;
  locationConsent: boolean;
  notificationConsent: boolean;
  mapOnlyMode: boolean;
  interests: string[];
  savedOfferIds: string[];
  notificationPrefs: NotificationPrefs;
  offerFilters: OfferFilters;
  linkedCards: LinkedCard[];
  uploadedCards: UploadedCard[];
  savingsTotal: number;
  redemptions: Redemption[];
  notifications: AppNotification[];
  currentUser: {
    name: string;
    phone: string;
    monthlySpend?: number;
    area?: string;
  };
  searchRadiusMeters: number;
  userLocation: UserLocation | null;
  monthlyTrendPercent: number;
  redemptionDisplayCount: number;
  selectedCategoryId: string | null;
  setHasHydrated: (value: boolean) => void;
  completeOnboarding: () => void;
  setConsent: (input: {
    location?: boolean;
    notifications?: boolean;
    mapOnly?: boolean;
    completed?: boolean;
  }) => void;
  setInterests: (ids: string[]) => void;
  toggleSavedOffer: (offerId: string) => void;
  setNotificationPrefs: (prefs: Partial<NotificationPrefs>) => void;
  setOfferFilters: (filters: Partial<OfferFilters>) => void;
  resetOfferFilters: () => void;
  addLinkedCard: (bankId: string, last4?: string) => void;
  removeLinkedCard: (bankId: string) => void;
  setUploadedCards: (cards: UploadedCard[]) => void;
  upsertUploadedCard: (card: UploadedCard) => void;
  removeUploadedCard: (cardId: string) => void;
  redeemOffer: (
    offerId: string,
    amountSaved: number,
    meta?: {
      merchantName?: string;
      transactionAmount?: number;
      cardLast4?: string;
      bankId?: string;
    }
  ) => void;
  setRedemptions: (items: Redemption[]) => void;
  addNotification: (
    input: Omit<AppNotification, 'id' | 'createdAt' | 'read'> & {
      id?: string;
      createdAt?: string;
      read?: boolean;
    }
  ) => void;
  setNotifications: (items: AppNotification[]) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setPhone: (phone: string) => void;
  setSearchRadius: (meters: number) => void;
  setSelectedCategory: (categoryId: string | null) => void;
  setUserLocation: (location: UserLocation) => void;
  setUserProfile: (profile: {
    name?: string;
    phone?: string;
    monthlySpend?: number;
    area?: string;
  }) => void;
  hydrateSession: (payload: {
    userId: string;
    profile: {
      name: string;
      phone: string;
      monthlySpend?: number;
      area?: string;
      searchRadiusMeters?: number;
      totalSaved?: number;
      latitude?: number | null;
      longitude?: number | null;
    };
    cards: UploadedCard[];
    notifications?: AppNotification[];
    redemptions?: Redemption[];
  }) => void;
  logout: () => void;
};

function toLinkedCards(cards: UploadedCard[]): LinkedCard[] {
  return cards.map((card) => ({
    bankId: card.bankId,
    last4: card.last4,
    cardId: card.id,
    cardProductId: card.cardProductId,
    cardName: card.cardName,
    tier: card.tier,
    network: card.network,
    bankName: card.bankName,
    bankColor: card.bankColor,
    holderName: card.holderName,
  }));
}

function randomLast4() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      userId: null,
      isAuthenticated: false,
      onboardingComplete: false,
      consentCompleted: false,
      locationConsent: false,
      notificationConsent: false,
      mapOnlyMode: false,
      interests: [],
      savedOfferIds: [],
      notificationPrefs: { ...defaultNotificationPrefs },
      offerFilters: { ...defaultOfferFilters },
      linkedCards: [],
      uploadedCards: [],
      savingsTotal: 0,
      redemptions: [],
      notifications: [],
      currentUser: { name: 'Guest', phone: '', monthlySpend: 0, area: '' },
      searchRadiusMeters: 2000,
      userLocation: null,
      monthlyTrendPercent: 18,
      redemptionDisplayCount: 0,
      selectedCategoryId: null,
      setHasHydrated: (value) => set({ _hasHydrated: value }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      setConsent: (input) =>
        set((state) => {
          const prefs = state.notificationPrefs || defaultNotificationPrefs;
          return {
            locationConsent: input.location ?? state.locationConsent,
            notificationConsent:
              input.notifications ?? state.notificationConsent,
            mapOnlyMode: input.mapOnly ?? state.mapOnlyMode,
            consentCompleted: input.completed ?? state.consentCompleted,
            notificationPrefs: {
              ...prefs,
              enabled:
                input.notifications != null
                  ? input.notifications
                  : prefs.enabled,
              locationAlerts:
                input.location != null ? input.location : prefs.locationAlerts,
            },
          };
        }),
      setInterests: (ids) =>
        set((state) => {
          const prefs = state.notificationPrefs || defaultNotificationPrefs;
          const categoryIds = Array.isArray(prefs.categoryIds)
            ? prefs.categoryIds
            : [];
          return {
            interests: Array.isArray(ids) ? ids : [],
            notificationPrefs: {
              ...prefs,
              categoryIds: categoryIds.length > 0 ? categoryIds : ids,
            },
          };
        }),
      toggleSavedOffer: (offerId) =>
        set((state) => {
          const saved = Array.isArray(state.savedOfferIds)
            ? state.savedOfferIds
            : [];
          return {
            savedOfferIds: saved.includes(offerId)
              ? saved.filter((id) => id !== offerId)
              : [...saved, offerId],
          };
        }),
      setNotificationPrefs: (prefs) =>
        set((state) => ({
          notificationPrefs: {
            ...(state.notificationPrefs || defaultNotificationPrefs),
            ...prefs,
          },
        })),
      setOfferFilters: (filters) =>
        set((state) => ({
          offerFilters: {
            ...(state.offerFilters || defaultOfferFilters),
            ...filters,
          },
        })),
      resetOfferFilters: () => set({ offerFilters: { ...defaultOfferFilters } }),
      addLinkedCard: (bankId, last4) =>
        set((state) => {
          const digits = last4 || randomLast4();
          if (
            state.linkedCards.some(
              (card) => card.bankId === bankId && card.last4 === digits
            )
          ) {
            return state;
          }
          return {
            linkedCards: [...state.linkedCards, { bankId, last4: digits }],
          };
        }),
      removeLinkedCard: (bankId) =>
        set((state) => ({
          linkedCards: state.linkedCards.filter((card) => card.bankId !== bankId),
        })),
      setUploadedCards: (cards) =>
        set({
          uploadedCards: cards,
          linkedCards: toLinkedCards(cards),
        }),
      upsertUploadedCard: (card) =>
        set((state) => {
          const without = state.uploadedCards.filter((item) => item.id !== card.id);
          const uploadedCards = [card, ...without];
          return {
            uploadedCards,
            linkedCards: toLinkedCards(uploadedCards),
          };
        }),
      removeUploadedCard: (cardId) =>
        set((state) => {
          const uploadedCards = state.uploadedCards.filter(
            (item) => item.id !== cardId
          );
          return {
            uploadedCards,
            linkedCards: toLinkedCards(uploadedCards),
          };
        }),
      redeemOffer: (offerId, amountSaved, meta) =>
        set((state) => ({
          redemptions: [
            {
              offerId,
              amountSaved,
              date: new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
              merchantName: meta?.merchantName,
              transactionAmount: meta?.transactionAmount,
              cardLast4: meta?.cardLast4,
              bankId: meta?.bankId,
            },
            ...state.redemptions,
          ],
          savingsTotal: state.savingsTotal + amountSaved,
          redemptionDisplayCount: state.redemptionDisplayCount + 1,
          notifications: [
            {
              id: `n-redeem-${Date.now()}`,
              title: 'Offer redeemed successfully',
              body: `You saved Rs ${amountSaved.toLocaleString('en-PK')}${
                meta?.merchantName ? ` at ${meta.merchantName}` : ''
              }.`,
              createdAt: 'Just now',
              read: false,
              screen: 'savings' as const,
            },
            ...state.notifications,
          ],
        })),
      setRedemptions: (items) => set({ redemptions: items }),
      addNotification: (input) =>
        set((state) => ({
          notifications: [
            {
              id: input.id || `n-${Date.now()}`,
              title: input.title,
              body: input.body,
              createdAt: input.createdAt || 'Just now',
              read: input.read ?? false,
              screen: input.screen,
              offerId: input.offerId,
            },
            ...state.notifications,
          ],
        })),
      setNotifications: (items) => set({ notifications: items }),
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),
      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),
      setPhone: (phone) =>
        set((state) => ({
          currentUser: { ...state.currentUser, phone },
        })),
      setSearchRadius: (meters) =>
        set({
          searchRadiusMeters: Math.max(100, Math.min(50000, Math.round(meters))),
        }),
      setSelectedCategory: (categoryId) => set({ selectedCategoryId: categoryId }),
      setUserLocation: (location) => set({ userLocation: location }),
      setUserProfile: (profile) =>
        set((state) => ({
          currentUser: { ...state.currentUser, ...profile },
        })),
      hydrateSession: ({ userId, profile, cards, notifications, redemptions }) =>
        set((state) => ({
          userId,
          isAuthenticated: true,
          onboardingComplete:
            state.onboardingComplete || (cards && cards.length > 0),
          uploadedCards: cards,
          linkedCards: toLinkedCards(cards),
          currentUser: {
            name: profile.name,
            phone: profile.phone,
            monthlySpend: profile.monthlySpend,
            area: profile.area,
          },
          searchRadiusMeters: profile.searchRadiusMeters || 2000,
          savingsTotal: profile.totalSaved || 0,
          redemptionDisplayCount: redemptions?.length || (cards.length ? 12 : 0),
          notifications: notifications || [],
          redemptions: redemptions || [],
          userLocation:
            profile.latitude != null && profile.longitude != null
              ? {
                  lat: Number(profile.latitude),
                  lng: Number(profile.longitude),
                  area: profile.area,
                }
              : state.userLocation,
        })),
      logout: () =>
        set({
          userId: null,
          isAuthenticated: false,
          onboardingComplete: false,
          consentCompleted: false,
          locationConsent: false,
          notificationConsent: false,
          mapOnlyMode: false,
          interests: [],
          savedOfferIds: [],
          notificationPrefs: { ...defaultNotificationPrefs },
          offerFilters: { ...defaultOfferFilters },
          linkedCards: [],
          uploadedCards: [],
          savingsTotal: 0,
          redemptions: [],
          notifications: [],
          currentUser: { name: 'Guest', phone: '', monthlySpend: 0, area: '' },
          searchRadiusMeters: 2000,
          userLocation: null,
          redemptionDisplayCount: 0,
          selectedCategoryId: null,
        }),
    }),
    {
      name: 'hisaabai-ubl-store',
      storage: createJSONStorage(() => safeAppStorage),
      partialize: (state) => ({
        userId: state.userId,
        isAuthenticated: state.isAuthenticated,
        onboardingComplete: state.onboardingComplete,
        consentCompleted: state.consentCompleted,
        locationConsent: state.locationConsent,
        notificationConsent: state.notificationConsent,
        mapOnlyMode: state.mapOnlyMode,
        interests: state.interests,
        savedOfferIds: state.savedOfferIds,
        notificationPrefs: state.notificationPrefs,
        offerFilters: state.offerFilters,
        linkedCards: state.linkedCards,
        uploadedCards: state.uploadedCards,
        savingsTotal: state.savingsTotal,
        redemptions: state.redemptions,
        notifications: state.notifications,
        currentUser: state.currentUser,
        searchRadiusMeters: state.searchRadiusMeters,
        userLocation: state.userLocation,
        monthlyTrendPercent: state.monthlyTrendPercent,
        redemptionDisplayCount: state.redemptionDisplayCount,
      }),
      merge: (persisted, current) => {
        const p = (persisted || {}) as Partial<AppState>;
        const prefs = {
          ...defaultNotificationPrefs,
          ...(p.notificationPrefs || {}),
        };
        if (!Array.isArray(prefs.categoryIds)) {
          prefs.categoryIds = [];
        }
        const filters = {
          ...defaultOfferFilters,
          ...(p.offerFilters || {}),
        };
        const currentUser = {
          name: 'Guest',
          phone: '',
          monthlySpend: 0,
          area: '',
          ...(p.currentUser && typeof p.currentUser === 'object'
            ? p.currentUser
            : {}),
        };
        if (typeof currentUser.name !== 'string' || !currentUser.name) {
          currentUser.name = 'Guest';
        }
        if (typeof currentUser.phone !== 'string') {
          currentUser.phone = '';
        }
        return {
          ...current,
          ...p,
          currentUser,
          linkedCards: Array.isArray(p.linkedCards) ? p.linkedCards : [],
          uploadedCards: Array.isArray(p.uploadedCards) ? p.uploadedCards : [],
          notifications: Array.isArray(p.notifications) ? p.notifications : [],
          redemptions: Array.isArray(p.redemptions) ? p.redemptions : [],
          interests: Array.isArray(p.interests) ? p.interests : [],
          savedOfferIds: Array.isArray(p.savedOfferIds) ? p.savedOfferIds : [],
          notificationPrefs: prefs,
          offerFilters: filters,
          searchRadiusMeters:
            typeof p.searchRadiusMeters === 'number' && p.searchRadiusMeters > 0
              ? p.searchRadiusMeters
              : current.searchRadiusMeters,
          onboardingComplete: !!p.onboardingComplete,
          isAuthenticated: !!p.isAuthenticated,
          consentCompleted: !!p.consentCompleted,
          locationConsent: !!p.locationConsent,
          notificationConsent: !!p.notificationConsent,
          mapOnlyMode: !!p.mapOnlyMode,
          _hasHydrated: false,
        };
      },
      onRehydrateStorage: () => (state, error) => {
        // Always mark hydrated — even if persist failed — so launch is not stuck
        if (error) {
          useAppStore.getState().setHasHydrated(true);
          return;
        }
        state?.setHasHydrated(true);
      },
    }
  )
);
