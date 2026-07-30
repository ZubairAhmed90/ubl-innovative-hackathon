export type CardProduct = {
  id: string;
  bankId: string;
  name: string;
  tier: 'classic' | 'gold' | 'platinum';
  network: string;
  description: string;
};

export const cardProducts: CardProduct[] = [
  {
    id: 'ubl-classic',
    bankId: 'ubl',
    name: 'UBL Classic',
    tier: 'classic',
    network: 'Visa',
    description: 'Everyday rewards',
  },
  {
    id: 'ubl-gold',
    bankId: 'ubl',
    name: 'UBL Gold',
    tier: 'gold',
    network: 'Mastercard',
    description: 'Mid-tier lifestyle perks',
  },
  {
    id: 'ubl-platinum',
    bankId: 'ubl',
    name: 'UBL Platinum',
    tier: 'platinum',
    network: 'Visa',
    description: 'Premium dining & travel',
  },
  {
    id: 'hbl-classic',
    bankId: 'hbl',
    name: 'HBL Classic',
    tier: 'classic',
    network: 'Visa',
    description: 'Base HBL card',
  },
  {
    id: 'hbl-platinum',
    bankId: 'hbl',
    name: 'HBL Platinum',
    tier: 'platinum',
    network: 'Mastercard',
    description: 'Premium fashion & dining',
  },
  {
    id: 'meezan-classic',
    bankId: 'meezan',
    name: 'Meezan Classic',
    tier: 'classic',
    network: 'Visa',
    description: 'Shariah-compliant everyday',
  },
  {
    id: 'meezan-gold',
    bankId: 'meezan',
    name: 'Meezan Gold',
    tier: 'gold',
    network: 'Mastercard',
    description: 'Islamic premium',
  },
  {
    id: 'askari-classic',
    bankId: 'askari',
    name: 'Askari Classic',
    tier: 'classic',
    network: 'Visa',
    description: 'Everyday Askari',
  },
  {
    id: 'askari-platinum',
    bankId: 'askari',
    name: 'Askari Platinum',
    tier: 'platinum',
    network: 'Mastercard',
    description: 'Premium Askari',
  },
];

export function productsForBank(bankId: string): CardProduct[] {
  return cardProducts.filter((p) => p.bankId === bankId);
}
