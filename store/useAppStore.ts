import { create } from 'zustand';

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
};

type AppState = {
  linkedCards: LinkedCard[];
  uploadedCards: UploadedCard[];
  savingsTotal: number;
  redemptions: Redemption[];
  currentUser: { name: string; phone: string; monthlySpend?: number; area?: string };
  searchRadiusMeters: number;
  monthlyTrendPercent: number;
  redemptionDisplayCount: number;
  selectedCategoryId: string | null;
  addLinkedCard: (bankId: string, last4?: string) => void;
  removeLinkedCard: (bankId: string) => void;
  setUploadedCards: (cards: UploadedCard[]) => void;
  upsertUploadedCard: (card: UploadedCard) => void;
  removeUploadedCard: (cardId: string) => void;
  redeemOffer: (offerId: string, amountSaved: number) => void;
  setPhone: (phone: string) => void;
  setSearchRadius: (meters: number) => void;
  setSelectedCategory: (categoryId: string | null) => void;
  setUserProfile: (profile: {
    name?: string;
    phone?: string;
    monthlySpend?: number;
    area?: string;
  }) => void;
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

export const useAppStore = create<AppState>((set) => ({
  linkedCards: [],
  uploadedCards: [],
  savingsTotal: 3240,
  redemptions: [
    { offerId: 'cafe-flo', amountSaved: 630, date: 'Aug 12, 2026' },
    { offerId: 'urban-sole', amountSaved: 1480, date: 'Aug 9, 2026' },
    { offerId: 'fresh-mart', amountSaved: 210, date: 'Aug 5, 2026' },
  ],
  currentUser: { name: 'Zara', phone: '', monthlySpend: 45000, area: 'Gulberg III' },
  searchRadiusMeters: 2000,
  monthlyTrendPercent: 18,
  redemptionDisplayCount: 12,
  selectedCategoryId: null,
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
      const uploadedCards = state.uploadedCards.filter((item) => item.id !== cardId);
      return {
        uploadedCards,
        linkedCards: toLinkedCards(uploadedCards),
      };
    }),
  redeemOffer: (offerId, amountSaved) =>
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
        },
        ...state.redemptions,
      ],
      savingsTotal: state.savingsTotal + amountSaved,
      redemptionDisplayCount: state.redemptionDisplayCount + 1,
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
  setUserProfile: (profile) =>
    set((state) => ({
      currentUser: { ...state.currentUser, ...profile },
    })),
}));
