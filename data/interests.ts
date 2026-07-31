export type InterestCategory = {
  id: string;
  label: string;
  icon: string;
};

export const INTEREST_CATEGORIES: InterestCategory[] = [
  { id: 'dining', label: 'Dining', icon: '🍽️' },
  { id: 'groceries', label: 'Groceries', icon: '🛒' },
  { id: 'fuel', label: 'Fuel', icon: '⛽' },
  { id: 'fashion', label: 'Fashion', icon: '👗' },
  { id: 'travel', label: 'Travel', icon: '✈️' },
  { id: 'health', label: 'Health', icon: '🏥' },
  { id: 'fitness', label: 'Fitness', icon: '💪' },
  { id: 'entertainment', label: 'Entertainment', icon: '🎬' },
  { id: 'electronics', label: 'Electronics', icon: '📱' },
  { id: 'family', label: 'Family activities', icon: '👨‍👩‍👧' },
];

export function interestIdsMatchingOfferCategory(category: string): string[] {
  const l = category.toLowerCase();
  const ids: string[] = [];
  if (l.includes('cafe') || l.includes('food') || l.includes('restaurant') || l.includes('dining')) {
    ids.push('dining');
  }
  if (l.includes('grocery') || l.includes('mart')) ids.push('groceries');
  if (l.includes('fuel')) ids.push('fuel');
  if (l.includes('fashion') || l.includes('footwear') || l.includes('clothes')) {
    ids.push('fashion');
  }
  if (l.includes('spa') || l.includes('salon') || l.includes('health')) ids.push('health');
  if (l.includes('fitness') || l.includes('gym')) ids.push('fitness');
  if (l.includes('cinema') || l.includes('entertainment')) ids.push('entertainment');
  if (l.includes('travel') || l.includes('hotel')) ids.push('travel');
  if (l.includes('electronic')) ids.push('electronics');
  if (l.includes('family') || l.includes('kids')) ids.push('family');
  return ids.length ? ids : ['dining'];
}
