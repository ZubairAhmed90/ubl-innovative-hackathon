const { Injectable, Inject, NotFoundException, BadRequestException } = require('@nestjs/common');
const { randomUUID } = require('crypto');
const { DatabaseService } = require('../database/database.service');

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function tierRank(tier) {
  if (tier === 'platinum') return 3;
  if (tier === 'gold') return 2;
  return 1;
}

function tierMatches(cardTier, offerTier) {
  if (!offerTier) return true;
  return tierRank(cardTier) >= tierRank(offerTier);
}

@Injectable()
class BanksService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  listBanks() {
    return this.db.query(
      'SELECT id, name, subtitle, initials, color FROM banks ORDER BY name'
    );
  }

  listCardProducts(bankId) {
    const bank = this.db.get('SELECT id FROM banks WHERE id = ?', [bankId]);
    if (!bank) {
      throw new NotFoundException('Bank not found');
    }

    return this.db.query(
      `SELECT id, bank_id AS bankId, name, tier, network, description
       FROM card_products
       WHERE bank_id = ?
       ORDER BY
         CASE tier
           WHEN 'classic' THEN 1
           WHEN 'gold' THEN 2
           WHEN 'platinum' THEN 3
           ELSE 4
         END`,
      [bankId]
    );
  }
}

@Injectable()
class CategoriesService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  listCategories() {
    return this.db.query(
      'SELECT id, name, icon, sort_order AS sortOrder FROM categories ORDER BY sort_order'
    );
  }

  listDashboard(userId) {
    const categories = this.listCategories();

    return categories.map((category) => {
      const offerCount = this.db.get(
        `SELECT COUNT(*) AS count
         FROM offers o
         WHERE o.category_id = ?
           AND EXISTS (
             SELECT 1 FROM user_cards uc
             JOIN card_products cp ON cp.id = uc.card_product_id
             WHERE uc.user_id = ?
               AND uc.bank_id = o.bank_id
               AND (
                 o.card_tier IS NULL
                 OR (cp.tier = 'platinum')
                 OR (cp.tier = 'gold' AND o.card_tier IN ('classic', 'gold'))
                 OR (cp.tier = 'classic' AND o.card_tier = 'classic')
               )
           )`,
        [category.id, userId]
      );

      return {
        ...category,
        matchingOfferCount: offerCount ? offerCount.count : 0,
      };
    });
  }
}

@Injectable()
class CardsService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  listUserCards(userId) {
    return this.db.query(
      `SELECT uc.id, uc.user_id AS userId, uc.bank_id AS bankId,
              uc.card_product_id AS cardProductId, uc.card_number_last4 AS last4,
              uc.card_holder_name AS holderName, uc.expiry_month AS expiryMonth,
              uc.expiry_year AS expiryYear, cp.name AS cardName, cp.tier,
              cp.network, b.name AS bankName, b.initials AS bankInitials, b.color AS bankColor
       FROM user_cards uc
       JOIN card_products cp ON cp.id = uc.card_product_id
       JOIN banks b ON b.id = uc.bank_id
       WHERE uc.user_id = ?
       ORDER BY uc.created_at DESC`,
      [userId]
    );
  }

  uploadCard(userId, body) {
    const { bankId, cardProductId, cardNumber, holderName, expiryMonth, expiryYear } = body;

    if (!bankId || !cardProductId || !cardNumber || !holderName) {
      throw new BadRequestException(
        'bankId, cardProductId, cardNumber, and holderName are required'
      );
    }

    const digits = String(cardNumber).replace(/\D/g, '');
    if (digits.length < 12 || digits.length > 19) {
      throw new BadRequestException('Card number must be 12–19 digits');
    }

    const product = this.db.get(
      'SELECT id, bank_id FROM card_products WHERE id = ?',
      [cardProductId]
    );
    if (!product || product.bank_id !== bankId) {
      throw new BadRequestException('Card product does not match bank');
    }

    const last4 = digits.slice(-4);
    const month = Number(expiryMonth);
    let year = Number(expiryYear);
    if (year > 0 && year < 100) {
      year += 2000;
    }

    if (!month || month < 1 || month > 12 || !year || year < 2025) {
      throw new BadRequestException('Invalid expiry date');
    }

    const user = this.db.get('SELECT id FROM users WHERE id = ?', [userId]);
    if (!user) {
      this.db.run(
        `INSERT INTO users (id, name, phone, latitude, longitude, area, monthly_spend)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, 'Zara', '+923001234567', 24.8605, 67.0092, 'Gulberg III', 45000]
      );
    }

    const id = randomUUID();
    try {
      this.db.run(
        `INSERT INTO user_cards (
          id, user_id, bank_id, card_product_id, card_number_last4,
          card_holder_name, expiry_month, expiry_year
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, bankId, cardProductId, last4, holderName, month, year]
      );
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        throw new BadRequestException('This card is already linked');
      }
      throw error;
    }

    return this.db.get(
      `SELECT uc.id, uc.bank_id AS bankId, uc.card_product_id AS cardProductId,
              uc.card_number_last4 AS last4, uc.card_holder_name AS holderName,
              uc.expiry_month AS expiryMonth, uc.expiry_year AS expiryYear,
              cp.name AS cardName, cp.tier, cp.network, b.name AS bankName, b.color AS bankColor
       FROM user_cards uc
       JOIN card_products cp ON cp.id = uc.card_product_id
       JOIN banks b ON b.id = uc.bank_id
       WHERE uc.id = ?`,
      [id]
    );
  }

  removeCard(userId, cardId) {
    const result = this.db.run(
      'DELETE FROM user_cards WHERE id = ? AND user_id = ?',
      [cardId, userId]
    );
    if (result.changes === 0) {
      throw new NotFoundException('Card not found');
    }
    return { ok: true };
  }
}

@Injectable()
class OffersService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  getPersonalizedOffers(userId, categoryId) {
    const user = this.db.get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cards = this.db.query(
      `SELECT uc.bank_id AS bankId, cp.tier, cp.name AS cardName, uc.card_number_last4 AS last4
       FROM user_cards uc
       JOIN card_products cp ON cp.id = uc.card_product_id
       WHERE uc.user_id = ?`,
      [userId]
    );

    if (cards.length === 0) {
      return {
        user: {
          id: user.id,
          name: user.name,
          area: user.area,
          monthlySpend: user.monthly_spend,
        },
        offers: [],
        message: 'Upload a card to see personalized offers',
      };
    }

    let sql = `
      SELECT o.id, o.merchant_name AS merchantName, o.category_id AS categoryId,
             c.name AS categoryName, o.bank_id AS bestBankId, b.name AS bankName,
             b.color AS bankColor, o.card_tier AS requiredTier, o.discount_percent AS discountPercent,
             o.min_spend AS minSpend, o.sample_amount AS sampleAmount, o.latitude, o.longitude,
             o.area, o.icon, o.hours_label AS hoursLabel, o.valid_until AS validUntil, o.description
      FROM offers o
      JOIN banks b ON b.id = o.bank_id
      JOIN categories c ON c.id = o.category_id
      WHERE 1 = 1
    `;
    const params = [];

    if (categoryId) {
      sql += ' AND o.category_id = ?';
      params.push(categoryId);
    }

    const allOffers = this.db.query(sql, params);
    const personalized = [];

    for (const offer of allOffers) {
      const matchingCards = cards.filter(
        (card) =>
          card.bankId === offer.bestBankId &&
          tierMatches(card.tier, offer.requiredTier)
      );
      if (matchingCards.length === 0) continue;

      matchingCards.sort((a, b) => tierRank(b.tier) - tierRank(a.tier));
      const bestCard = matchingCards[0];
      const distanceMeters = haversineMeters(
        user.latitude,
        user.longitude,
        offer.latitude,
        offer.longitude
      );
      const tierBoost = tierRank(bestCard.tier) * 2;
      const distanceScore = Math.max(0, 2000 - distanceMeters) / 100;
      const score = offer.discountPercent + tierBoost + distanceScore;

      personalized.push({
        ...offer,
        matchedCard: {
          name: bestCard.cardName,
          tier: bestCard.tier,
          last4: bestCard.last4,
        },
        distanceMeters: Math.round(distanceMeters),
        estimatedSave: Math.round(
          (offer.sampleAmount * offer.discountPercent) / 100
        ),
        personalizedForSpend: user.monthly_spend,
        score,
      });
    }

    personalized.sort((a, b) => b.score - a.score);

    return {
      user: {
        id: user.id,
        name: user.name,
        area: user.area,
        monthlySpend: user.monthly_spend,
        latitude: user.latitude,
        longitude: user.longitude,
      },
      linkedCardCount: cards.length,
      offers: personalized,
    };
  }

  getOfferById(offerId, userId) {
    const result = this.getPersonalizedOffers(userId, null);
    const matched = result.offers.find((item) => item.id === offerId);
    if (matched) {
      return matched;
    }

    const offer = this.db.get(
      `SELECT o.id, o.merchant_name AS merchantName, o.category_id AS categoryId,
              c.name AS categoryName, o.bank_id AS bestBankId, b.name AS bankName,
              b.color AS bankColor, o.card_tier AS requiredTier,
              o.discount_percent AS discountPercent, o.min_spend AS minSpend,
              o.sample_amount AS sampleAmount, o.latitude, o.longitude, o.area,
              o.icon, o.hours_label AS hoursLabel, o.valid_until AS validUntil,
              o.description
       FROM offers o
       JOIN banks b ON b.id = o.bank_id
       JOIN categories c ON c.id = o.category_id
       WHERE o.id = ?`,
      [offerId]
    );

    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    return {
      ...offer,
      estimatedSave: Math.round(
        (offer.sampleAmount * offer.discountPercent) / 100
      ),
      matchedCard: null,
      distanceMeters: null,
    };
  }
}

@Injectable()
class UsersService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  getProfile(userId) {
    const user = this.db.get(
      `SELECT id, name, phone, latitude, longitude, area,
              monthly_spend AS monthlySpend
       FROM users WHERE id = ?`,
      [userId]
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  updateLocation(userId, body) {
    const { latitude, longitude, area } = body;
    const result = this.db.run(
      `UPDATE users SET latitude = ?, longitude = ?, area = COALESCE(?, area)
       WHERE id = ?`,
      [latitude, longitude, area || null, userId]
    );
    if (result.changes === 0) {
      throw new NotFoundException('User not found');
    }
    return this.getProfile(userId);
  }
}

module.exports = {
  BanksService,
  CategoriesService,
  CardsService,
  OffersService,
  UsersService,
};
