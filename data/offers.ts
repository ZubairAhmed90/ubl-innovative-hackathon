export type Offer = {
  id: string;
  merchantName: string;
  category: string;
  discountPercent: number;
  latitude: number;
  longitude: number;
  bestBankId: string;
  sampleAmount: number;
  icon: string;
  hoursLabel: string;
  validUntil: string;
  minSpend: number;
  area: string;
  sponsored?: boolean;
  openNow?: boolean;
  maxSaving?: number;
  requiredTier?: 'classic' | 'gold' | 'platinum';
  conditions?: string;
};

// Coordinates clustered around Karachi (~24.86, 67.01)
export const offers: Offer[] = [
  {
    id: 'cafe-flo',
    merchantName: 'Cafe Flo',
    category: 'Cafe & Restaurant',
    discountPercent: 15,
    latitude: 24.8615,
    longitude: 67.0095,
    bestBankId: 'ubl',
    sampleAmount: 4200,
    icon: '☕',
    hoursLabel: '8 AM – 11 PM',
    validUntil: 'Aug 31, 2026',
    minSpend: 1000,
    area: 'Gulberg III',
    sponsored: true,
    openNow: true,
    maxSaving: 1500,
    requiredTier: 'classic',
    conditions: 'Valid for dine-in. One redemption per day.',
  },
  {
    id: 'urban-sole',
    merchantName: 'Urban Sole',
    category: 'Footwear & Fashion',
    discountPercent: 20,
    latitude: 24.8632,
    longitude: 67.0128,
    bestBankId: 'hbl',
    sampleAmount: 7400,
    icon: '👟',
    hoursLabel: '10 AM – 10 PM',
    validUntil: 'Aug 31, 2026',
    minSpend: 2000,
    area: 'Gulberg III',
    sponsored: false,
    openNow: true,
    maxSaving: 3000,
    requiredTier: 'platinum',
    conditions: 'In-store only. Excludes sale items.',
  },
  {
    id: 'fresh-mart',
    merchantName: 'Fresh Mart',
    category: 'Grocery & Essentials',
    discountPercent: 10,
    latitude: 24.8588,
    longitude: 67.0072,
    bestBankId: 'meezan',
    sampleAmount: 2100,
    icon: '🛒',
    hoursLabel: '7 AM – 12 AM',
    validUntil: 'Sep 15, 2026',
    minSpend: 500,
    area: 'Gulberg III',
    openNow: true,
    maxSaving: 800,
    requiredTier: 'classic',
    conditions: 'Applicable on grocery basket only.',
  },
  {
    id: 'fuel-go',
    merchantName: 'FuelGo Station',
    category: 'Fuel',
    discountPercent: 8,
    latitude: 24.8655,
    longitude: 67.0155,
    bestBankId: 'ubl',
    sampleAmount: 5000,
    icon: '⛽',
    hoursLabel: '24 hours',
    validUntil: 'Aug 31, 2026',
    minSpend: 1000,
    area: 'Gulberg III',
    sponsored: true,
    openNow: true,
    maxSaving: 1000,
    requiredTier: 'gold',
    conditions: 'Credit and debit cards accepted.',
  },
  {
    id: 'book-nook',
    merchantName: 'Book Nook',
    category: 'Retail',
    discountPercent: 12,
    latitude: 24.8595,
    longitude: 67.0142,
    bestBankId: 'askari',
    sampleAmount: 3200,
    icon: '📚',
    hoursLabel: '9 AM – 9 PM',
    validUntil: 'Sep 30, 2026',
    minSpend: 800,
    area: 'Gulberg III',
    openNow: false,
    maxSaving: 600,
    requiredTier: 'classic',
    conditions: 'Excludes textbooks.',
  },
  {
    id: 'spice-route',
    merchantName: 'Spice Route',
    category: 'Cafe & Restaurant',
    discountPercent: 18,
    latitude: 24.8628,
    longitude: 67.0065,
    bestBankId: 'hbl',
    sampleAmount: 3800,
    icon: '🍛',
    hoursLabel: '11 AM – 11 PM',
    validUntil: 'Aug 31, 2026',
    minSpend: 1500,
    area: 'Gulberg III',
    openNow: true,
    maxSaving: 1200,
    requiredTier: 'gold',
    conditions: 'Weekday lunch and dinner.',
  },
];
