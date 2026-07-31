import type { Offer } from '../data/offers';
import type { OfferFilters, UploadedCard } from '../store/useAppStore';
import { interestIdsMatchingOfferCategory } from '../data/interests';

export const FALLBACK_CATEGORIES_LABELS = [
  { id: 'food', name: 'Food & Dining', icon: '🍽️', interestId: 'dining' },
  { id: 'clothes', name: 'Clothes & Fashion', icon: '👗', interestId: 'fashion' },
  { id: 'spa-salon', name: 'Spa & Salon', icon: '💅', interestId: 'health' },
  { id: 'grocery', name: 'Grocery', icon: '🛒', interestId: 'groceries' },
  { id: 'fuel', name: 'Fuel', icon: '⛽', interestId: 'fuel' },
];

const TIER_RANK: Record<string, number> = {
  classic: 1,
  gold: 2,
  platinum: 3,
};

export function applyOfferFilters<
  T extends {
    id: string;
    discountPercent: number;
    bestBankId?: string;
    bankId?: string;
    distanceMeters?: number;
    distance?: number;
    sponsored?: boolean;
    validUntil?: string;
    category?: string;
    categoryName?: string;
  },
>(
  items: T[],
  filters: OfferFilters,
  opts?: {
    linkedBankIds?: Set<string>;
    interests?: string[];
  }
): T[] {
  let next = [...items];

  if (filters.eligibleOnly && opts?.linkedBankIds?.size) {
    next = next.filter((o) => {
      const bankId = o.bestBankId || o.bankId;
      return bankId ? opts.linkedBankIds!.has(bankId) : false;
    });
  }

  if (filters.bankId) {
    next = next.filter((o) => (o.bestBankId || o.bankId) === filters.bankId);
  }

  if (filters.featuredOnly) {
    next = next.filter((o) => !!o.sponsored);
  }

  if (filters.expiringSoon) {
    next = next.filter((o) => {
      const until = (o.validUntil || '').toLowerCase();
      return until.includes('aug') || until.includes('sep');
    });
  }

  if (opts?.interests?.length) {
    const interestSet = new Set(opts.interests);
    next = [...next].sort((a, b) => {
      const aMatch = interestIdsMatchingOfferCategory(
        a.categoryName || a.category || ''
      ).some((id) => interestSet.has(id))
        ? 1
        : 0;
      const bMatch = interestIdsMatchingOfferCategory(
        b.categoryName || b.category || ''
      ).some((id) => interestSet.has(id))
        ? 1
        : 0;
      return bMatch - aMatch;
    });
  }

  next.sort((a, b) => {
    if (filters.sortBy === 'discount') {
      return b.discountPercent - a.discountPercent;
    }
    if (filters.sortBy === 'expiring') {
      return String(a.validUntil || '').localeCompare(String(b.validUntil || ''));
    }
    const da = a.distanceMeters ?? a.distance ?? 0;
    const db = b.distanceMeters ?? b.distance ?? 0;
    return da - db;
  });

  return next;
}

export type EligibilityOutcome =
  | {
      status: 'eligible';
      title: string;
      body: string;
      cardName: string;
      last4: string;
      bankId: string;
    }
  | {
      status: 'better_owned';
      title: string;
      body: string;
      cardName: string;
      last4: string;
      bankId: string;
    }
  | {
      status: 'not_eligible';
      title: string;
      body: string;
      suggestedProduct: string;
      bankId: string;
    };

export function resolveEligibility(
  offer: Offer,
  cards: UploadedCard[]
): EligibilityOutcome {
  const bankCards = cards.filter((c) => c.bankId === offer.bestBankId);
  const required = offer.requiredTier || 'classic';
  const requiredRank = TIER_RANK[required] || 1;

  if (bankCards.length === 0) {
    return {
      status: 'not_eligible',
      title: 'Not eligible with your current cards',
      body: 'Another UBL card may provide access to this offer.',
      suggestedProduct:
        required === 'platinum'
          ? 'UBL Platinum'
          : required === 'gold'
            ? 'UBL Gold'
            : 'UBL Classic',
      bankId: offer.bestBankId,
    };
  }

  const bestOwned = [...bankCards].sort(
    (a, b) => (TIER_RANK[b.tier] || 1) - (TIER_RANK[a.tier] || 1)
  )[0];
  const ownedRank = TIER_RANK[bestOwned.tier] || 1;

  if (ownedRank < requiredRank) {
    return {
      status: 'not_eligible',
      title: 'Upgrade needed for this offer',
      body: `This offer needs a ${required} tier card. Another UBL card may unlock it.`,
      suggestedProduct: `UBL ${required[0].toUpperCase()}${required.slice(1)}`,
      bankId: offer.bestBankId,
    };
  }

  const classic = bankCards.find((c) => (TIER_RANK[c.tier] || 1) >= requiredRank);
  const premium = bankCards.find(
    (c) => (TIER_RANK[c.tier] || 1) > requiredRank
  );

  if (premium && classic && premium.id !== classic.id) {
    return {
      status: 'better_owned',
      title: 'Use a better card you already own',
      body: `Use your ${premium.cardName} for this offer.`,
      cardName: premium.cardName,
      last4: premium.last4,
      bankId: premium.bankId,
    };
  }

  const card = premium || classic || bestOwned;
  return {
    status: 'eligible',
    title: 'Your card is eligible',
    body: `Pay with ${card.cardName} ending •••• ${card.last4}.`,
    cardName: card.cardName,
    last4: card.last4,
    bankId: card.bankId,
  };
}
