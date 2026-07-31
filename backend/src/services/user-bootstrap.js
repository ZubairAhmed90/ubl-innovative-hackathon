/**
 * Seed mock cards / redemptions / notifications for a newly signed-in user.
 * Uses DatabaseService helpers (.run / .get), not raw better-sqlite3.
 */
const { randomUUID } = require('crypto');

function bootstrapNewUser(db, userId, name) {
  const holder = `${name} Demo`.slice(0, 40);

  const cards = [
    ['ubl', 'ubl-platinum', String(4000 + Math.floor(Math.random() * 5999))],
    ['hbl', 'hbl-classic', String(4000 + Math.floor(Math.random() * 5999))],
  ];

  for (const [bankId, productId, last4] of cards) {
    db.run(
      `INSERT OR IGNORE INTO user_cards (
        id, user_id, bank_id, card_product_id, card_number_last4,
        card_holder_name, expiry_month, expiry_year
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [randomUUID(), userId, bankId, productId, last4, holder, 12, 2028]
    );
  }

  const existingReds = db.get(
    'SELECT COUNT(*) AS count FROM redemptions WHERE user_id = ?',
    [userId]
  );
  if (!existingReds || !existingReds.count) {
    db.run(
      'INSERT INTO redemptions (id, user_id, offer_id, amount_saved, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), userId, 'cafe-flo', 630, '2026-07-20 12:00:00']
    );
    db.run(
      'INSERT INTO redemptions (id, user_id, offer_id, amount_saved, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), userId, 'fresh-mart', 210, '2026-07-18 09:30:00']
    );
  }

  const existingNotes = db.get(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ?',
    [userId]
  );
  if (!existingNotes || !existingNotes.count) {
    const notes = [
      [
        'Welcome to HisaabAI UBL',
        'We seeded demo cards so you can explore nearby Food, Clothes & Spa offers.',
        'explore',
        null,
        0,
        datetimeNowOffset(0),
      ],
      [
        'Missed savings nearby',
        'Cafe Flo had a Platinum perk within your search radius.',
        'offer',
        'cafe-flo',
        0,
        datetimeNowOffset(-2),
      ],
      [
        'Radar is live',
        'Open Radar to see niche blips around your location.',
        'radar',
        null,
        0,
        datetimeNowOffset(-5),
      ],
    ];
    for (const [title, body, screen, offerId, read, createdAt] of notes) {
      db.run(
        `INSERT INTO notifications (id, user_id, title, body, screen, offer_id, read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), userId, title, body, screen, offerId, read, createdAt]
      );
    }
  }
}

function datetimeNowOffset(hoursAgo) {
  const d = new Date(Date.now() + hoursAgo * 3600 * 1000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function phoneToUserId(phone) {
  const digits = String(phone).replace(/\D/g, '');
  const tail = digits.slice(-10) || 'guest';
  return `user-${tail}`;
}

function displayNameFromPhone(phone) {
  const digits = String(phone).replace(/\D/g, '');
  return `User ${digits.slice(-4) || 'Demo'}`;
}

module.exports = {
  bootstrapNewUser,
  phoneToUserId,
  displayNameFromPhone,
};
