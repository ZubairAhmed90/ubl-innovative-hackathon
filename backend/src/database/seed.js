function seedIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM banks').get();
  if (row.count > 0) {
    seedRedemptionsIfEmpty(db);
    return;
  }

  const banks = [
    ['ubl', 'UBL Bank', 'United Bank Limited', 'UBL', '#1a4a8a'],
    ['hbl', 'HBL', 'Habib Bank Limited', 'HBL', '#2e86d6'],
    ['meezan', 'Meezan Bank', 'Islamic Banking', 'MZN', '#3fc9b0'],
    ['askari', 'Askari Bank', 'Army Welfare Trust', 'ASK', '#f4b740'],
  ];

  const insertBank = db.prepare(
    'INSERT INTO banks (id, name, subtitle, initials, color) VALUES (?, ?, ?, ?, ?)'
  );
  for (const bank of banks) {
    insertBank.run(...bank);
  }

  const cardProducts = [
    ['ubl-classic', 'ubl', 'UBL Classic', 'classic', 'Visa', 'Everyday rewards'],
    ['ubl-gold', 'ubl', 'UBL Gold', 'gold', 'Mastercard', 'Mid-tier lifestyle perks'],
    ['ubl-platinum', 'ubl', 'UBL Platinum', 'platinum', 'Visa', 'Premium dining & travel'],
    ['hbl-classic', 'hbl', 'HBL Classic', 'classic', 'Visa', 'Base HBL card'],
    ['hbl-platinum', 'hbl', 'HBL Platinum', 'platinum', 'Mastercard', 'Premium fashion & dining'],
    ['meezan-classic', 'meezan', 'Meezan Classic', 'classic', 'Visa', 'Shariah-compliant everyday'],
    ['meezan-gold', 'meezan', 'Meezan Gold', 'gold', 'Mastercard', 'Islamic premium'],
    ['askari-classic', 'askari', 'Askari Classic', 'classic', 'Visa', 'Everyday Askari'],
    ['askari-platinum', 'askari', 'Askari Platinum', 'platinum', 'Mastercard', 'Premium Askari'],
  ];

  const insertProduct = db.prepare(
    'INSERT INTO card_products (id, bank_id, name, tier, network, description) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const product of cardProducts) {
    insertProduct.run(...product);
  }

  const categories = [
    ['food', 'Food & Dining', '🍽️', 1],
    ['clothes', 'Clothes & Fashion', '👗', 2],
    ['spa-salon', 'Spa & Salon', '💅', 3],
    ['grocery', 'Grocery', '🛒', 4],
    ['fuel', 'Fuel', '⛽', 5],
    ['electronics', 'Electronics', '📱', 6],
    ['travel', 'Travel & Hotels', '✈️', 7],
  ];

  const insertCategory = db.prepare(
    'INSERT INTO categories (id, name, icon, sort_order) VALUES (?, ?, ?, ?)'
  );
  for (const category of categories) {
    insertCategory.run(...category);
  }

  const offers = [
    ['cafe-flo', 'Cafe Flo', 'food', 'ubl', 'platinum', 20, 1000, 4200, 24.8615, 67.0095, 'Gulberg III', '☕', '8 AM – 11 PM', 'Aug 31, 2026', 'Platinum dining perk'],
    ['spice-route', 'Spice Route', 'food', 'ubl', 'gold', 15, 1500, 3800, 24.8628, 67.0065, 'Gulberg III', '🍛', '11 AM – 11 PM', 'Aug 31, 2026', 'Gold dining offer'],
    ['urban-sole', 'Urban Sole', 'clothes', 'hbl', 'platinum', 25, 2000, 7400, 24.8632, 67.0128, 'Gulberg III', '👟', '10 AM – 10 PM', 'Aug 31, 2026', 'Platinum fashion'],
    ['style-hub', 'Style Hub', 'clothes', 'ubl', 'classic', 10, 1000, 3500, 24.8601, 67.0102, 'Gulberg III', '🛍️', '10 AM – 9 PM', 'Sep 15, 2026', 'Classic retail'],
    ['glow-spa', 'Glow Spa', 'spa-salon', 'ubl', 'platinum', 30, 2500, 8000, 24.8592, 67.0115, 'Gulberg III', '💆', '10 AM – 8 PM', 'Sep 30, 2026', 'Platinum spa'],
    ['cut-color', 'Cut & Color', 'spa-salon', 'hbl', 'classic', 12, 800, 2500, 24.8585, 67.0088, 'Gulberg III', '💇', '11 AM – 9 PM', 'Aug 31, 2026', 'Classic salon'],
    ['fresh-mart', 'Fresh Mart', 'grocery', 'meezan', 'gold', 12, 500, 2100, 24.8588, 67.0072, 'Gulberg III', '🛒', '7 AM – 12 AM', 'Sep 15, 2026', 'Islamic grocery'],
    ['fuel-go', 'FuelGo Station', 'fuel', 'ubl', 'classic', 8, 1000, 5000, 24.8655, 67.0155, 'Gulberg III', '⛽', '24 hours', 'Aug 31, 2026', 'Classic fuel'],
    ['tech-bay', 'Tech Bay', 'electronics', 'askari', 'platinum', 18, 3000, 25000, 24.8610, 67.0135, 'Gulberg III', '📱', '10 AM – 10 PM', 'Sep 30, 2026', 'Platinum gadgets'],
    ['skyline-hotel', 'Skyline Hotel', 'travel', 'ubl', 'platinum', 22, 5000, 18000, 24.8640, 67.0090, 'Gulberg III', '🏨', '24 hours', 'Dec 31, 2026', 'Platinum stay'],
    ['book-nook', 'Book Nook', 'clothes', 'askari', 'classic', 12, 800, 3200, 24.8595, 67.0142, 'Gulberg III', '📚', '9 AM – 9 PM', 'Sep 30, 2026', 'Classic retail'],
    ['meezan-bites', 'Meezan Bites', 'food', 'meezan', 'classic', 10, 700, 2200, 24.8608, 67.0080, 'Gulberg III', '🥗', '9 AM – 11 PM', 'Aug 31, 2026', 'Halal dining'],
  ];

  const insertOffer = db.prepare(`
    INSERT INTO offers (
      id, merchant_name, category_id, bank_id, card_tier, discount_percent,
      min_spend, sample_amount, latitude, longitude, area, icon, hours_label,
      valid_until, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const offer of offers) {
    insertOffer.run(...offer);
  }

  // Demo user — personalized profile
  db.prepare(`
    INSERT INTO users (id, name, phone, latitude, longitude, area, monthly_spend)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('user-zara', 'Zara', '+923001234567', 24.8605, 67.0092, 'Gulberg III', 45000);

  // Seed one UBL Platinum card so personalized offers work out of the box
  db.prepare(`
    INSERT INTO user_cards (
      id, user_id, bank_id, card_product_id, card_number_last4,
      card_holder_name, expiry_month, expiry_year
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'card-zara-ubl-platinum',
    'user-zara',
    'ubl',
    'ubl-platinum',
    '4821',
    'Zara Ahmed',
    12,
    2028
  );

  const insertRedemption = db.prepare(
    'INSERT INTO redemptions (id, user_id, offer_id, amount_saved, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  insertRedemption.run(
    'red-1',
    'user-zara',
    'cafe-flo',
    840,
    '2026-07-12 14:20:00'
  );
  insertRedemption.run(
    'red-2',
    'user-zara',
    'fuel-go',
    400,
    '2026-07-09 10:05:00'
  );
  insertRedemption.run(
    'red-3',
    'user-zara',
    'glow-spa',
    2400,
    '2026-07-05 16:40:00'
  );
}

function seedRedemptionsIfEmpty(db) {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get('user-zara');
  if (!user) return;

  const count = db
    .prepare('SELECT COUNT(*) AS count FROM redemptions WHERE user_id = ?')
    .get('user-zara');
  if (count.count > 0) return;

  const insertRedemption = db.prepare(
    'INSERT INTO redemptions (id, user_id, offer_id, amount_saved, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  insertRedemption.run(
    'red-1',
    'user-zara',
    'cafe-flo',
    840,
    '2026-07-12 14:20:00'
  );
  insertRedemption.run(
    'red-2',
    'user-zara',
    'fuel-go',
    400,
    '2026-07-09 10:05:00'
  );
  insertRedemption.run(
    'red-3',
    'user-zara',
    'glow-spa',
    2400,
    '2026-07-05 16:40:00'
  );
}

module.exports = { seedIfEmpty };
