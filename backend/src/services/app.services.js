const {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} = require('@nestjs/common');
const { randomUUID } = require('crypto');
const { DatabaseService } = require('../database/database.service');
const {
  bootstrapNewUser,
  phoneToUserId,
  displayNameFromPhone,
} = require('./user-bootstrap');
// OTP email (disabled for prototype) — restore with sendOtp later:
// const { isSmtpConfigured, sendOtpEmail } = require('./mail.service');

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

function formatDateLabel(isoOrSqlite) {
  if (isoOrSqlite == null || isoOrSqlite === '') return 'Just now';
  const raw = String(isoOrSqlite);
  const date = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) {
    return raw;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

@Injectable()
class HealthService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  check() {
    const banks = this.db.get('SELECT COUNT(*) AS count FROM banks');
    const offers = this.db.get('SELECT COUNT(*) AS count FROM offers');
    return {
      ok: true,
      service: 'hisaabai-ubl-api',
      timestamp: new Date().toISOString(),
      counts: {
        banks: banks ? banks.count : 0,
        offers: offers ? offers.count : 0,
      },
    };
  }
}

@Injectable()
class AuthService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  /**
   * Upsert user by phone and seed demo data if needed.
   * Used by demo login (no OTP) and by verifyOtp when re-enabled.
   */
  ensureUserAccount({ phone, email, name }) {
    const userId = phoneToUserId(phone);
    let user = this.db.get('SELECT * FROM users WHERE id = ? OR phone = ?', [
      userId,
      phone,
    ]);
    let seeded = false;
    const resolvedEmail = email || null;

    if (!user) {
      const displayName = name || displayNameFromPhone(phone);
      this.db.run(
        `INSERT INTO users (
          id, name, phone, email, latitude, longitude, area, monthly_spend, search_radius_meters
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          displayName,
          phone,
          resolvedEmail,
          24.8605,
          67.0092,
          'Gulberg III',
          45000,
          2000,
        ]
      );
      bootstrapNewUser(this.db, userId, displayName);
      seeded = true;
      user = this.db.get('SELECT * FROM users WHERE id = ?', [userId]);
    } else {
      if (resolvedEmail && !user.email) {
        this.db.run('UPDATE users SET email = ? WHERE id = ?', [
          resolvedEmail,
          user.id,
        ]);
        user = this.db.get('SELECT * FROM users WHERE id = ?', [user.id]);
      }
      const cards = this.db.get(
        'SELECT COUNT(*) AS count FROM user_cards WHERE user_id = ?',
        [user.id]
      );
      if (!cards || cards.count === 0) {
        bootstrapNewUser(this.db, user.id, user.name);
        seeded = true;
      }
    }

    return {
      ok: true,
      userId: user.id,
      phone: user.phone,
      email: user.email || null,
      token: `demo-token-${user.id}`,
      seeded,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email || null,
        latitude: user.latitude,
        longitude: user.longitude,
        area: user.area,
        monthlySpend: user.monthly_spend,
        searchRadiusMeters: user.search_radius_meters || 2000,
      },
      message: seeded
        ? 'Signed in — account saved and demo cards seeded'
        : 'Signed in — account loaded from database',
    };
  }

  /** Prototype sign-in: phone only, no OTP. Saves user to DB. */
  demoLogin(body) {
    const phone = body && body.phone ? String(body.phone).trim() : '';
    const email =
      body && body.email ? String(body.email).trim().toLowerCase() : '';
    const name = body && body.name ? String(body.name).trim() : '';
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      throw new BadRequestException('Valid phone number is required');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Valid email is required');
    }
    return this.ensureUserAccount({ phone, email: email || null, name });
  }

  /*
   * --- OTP (disabled for prototype) ---
   * Re-enable later: uncomment sendOtp / verifyOtp bodies and wire login → otp screen.
   * Nodemailer helper: ./mail.service.js
   */
  generateOtpCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async sendOtp(_body) {
    // OTP disabled for demo/prototype — use POST /auth/demo-login instead
    return {
      ok: true,
      skipped: true,
      message: 'OTP is disabled in prototype mode. Use demo login.',
    };

    /*
    const phone = _body && _body.phone ? String(_body.phone).trim() : '';
    const email =
      _body && _body.email ? String(_body.email).trim().toLowerCase() : '';
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      throw new BadRequestException('Valid phone number is required');
    }
    const code = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
    this.db.run(
      'UPDATE otp_codes SET consumed = 1 WHERE phone = ? AND consumed = 0',
      [phone]
    );
    this.db.run(
      `INSERT INTO otp_codes (id, phone, email, code, expires_at, consumed)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [randomUUID(), phone, email || null, code, expiresAt]
    );
    let emailSent = false;
    if (email && isSmtpConfigured()) {
      const result = await sendOtpEmail({ to: email, code, phone });
      emailSent = !!result.sent;
    }
    return {
      ok: true,
      phone,
      email: email || null,
      emailSent,
      demoCode: emailSent ? undefined : code,
      expiresInSeconds: 300,
    };
    */
  }

  async verifyOtp(body) {
    // OTP disabled — treat verify as demo login so old clients still work
    return this.demoLogin(body);

    /*
    const phone = body && body.phone ? String(body.phone).trim() : '';
    const email =
      body && body.email ? String(body.email).trim().toLowerCase() : '';
    const code = body && body.code ? String(body.code).trim() : '';
    if (!phone || !code) {
      throw new BadRequestException('phone and code are required');
    }
    if (!/^\d{4,6}$/.test(code)) {
      throw new UnauthorizedException('Invalid OTP format');
    }
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const otpRow = this.db.get(
      `SELECT * FROM otp_codes
       WHERE phone = ? AND code = ? AND consumed = 0 AND expires_at >= ?
       ORDER BY created_at DESC LIMIT 1`,
      [phone, code, now]
    );
    if (!otpRow) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }
    this.db.run('UPDATE otp_codes SET consumed = 1 WHERE id = ?', [otpRow.id]);
    return this.ensureUserAccount({
      phone,
      email: email || otpRow.email,
      name: body.name,
    });
    */
  }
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

  getBank(bankId) {
    const bank = this.db.get(
      'SELECT id, name, subtitle, initials, color FROM banks WHERE id = ?',
      [bankId]
    );
    if (!bank) {
      throw new NotFoundException('Bank not found');
    }
    const products = this.listCardProducts(bankId);
    return { ...bank, products };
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
        `INSERT INTO users (
          id, name, phone, latitude, longitude, area, monthly_spend, search_radius_meters
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          'Guest',
          `+92${String(Date.now()).slice(-10)}`,
          24.8605,
          67.0092,
          'Gulberg III',
          45000,
          2000,
        ]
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

  listOffers(categoryId) {
    let sql = `
      SELECT o.id, o.merchant_name AS merchantName, o.category_id AS categoryId,
             c.name AS categoryName, o.bank_id AS bestBankId, b.name AS bankName,
             b.color AS bankColor, o.card_tier AS requiredTier,
             o.discount_percent AS discountPercent, o.min_spend AS minSpend,
             o.sample_amount AS sampleAmount, o.latitude, o.longitude, o.area,
             o.icon, o.hours_label AS hoursLabel, o.valid_until AS validUntil,
             o.description
      FROM offers o
      JOIN banks b ON b.id = o.bank_id
      JOIN categories c ON c.id = o.category_id
    `;
    const params = [];
    if (categoryId) {
      sql += ' WHERE o.category_id = ?';
      params.push(categoryId);
    }
    sql += ' ORDER BY o.discount_percent DESC';
    return this.db.query(sql, params);
  }

  getPersonalizedOffers(userId, categoryId, radiusMeters) {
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
    const maxRadius =
      radiusMeters != null && radiusMeters !== ''
        ? Number(radiusMeters)
        : null;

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

      if (
        maxRadius != null &&
        !Number.isNaN(maxRadius) &&
        distanceMeters > maxRadius
      ) {
        continue;
      }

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
      radiusMeters: maxRadius,
      offers: personalized,
    };
  }

  getNearbyOffers(userId, radiusMeters, categoryId) {
    const radius = Number(radiusMeters);
    if (!radius || radius < 100) {
      throw new BadRequestException('radiusMeters must be at least 100');
    }
    return this.getPersonalizedOffers(userId, categoryId || null, radius);
  }

  getOfferById(offerId, userId) {
    const result = this.getPersonalizedOffers(userId, null, null);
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
class RedemptionsService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  list(userId) {
    return this.db.query(
      `SELECT r.id, r.offer_id AS offerId, r.amount_saved AS amountSaved,
              r.created_at AS createdAt, o.merchant_name AS merchantName,
              o.bank_id AS bankId, b.name AS bankName, b.color AS bankColor,
              o.icon, o.category_id AS categoryId
       FROM redemptions r
       JOIN offers o ON o.id = r.offer_id
       JOIN banks b ON b.id = o.bank_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [userId]
    ).map((row) => ({
      ...row,
      date: formatDateLabel(row.createdAt),
    }));
  }

  redeem(userId, body) {
    const offerId = body && body.offerId;
    if (!offerId) {
      throw new BadRequestException('offerId is required');
    }

    const offer = this.db.get(
      `SELECT id, sample_amount AS sampleAmount, discount_percent AS discountPercent,
              merchant_name AS merchantName, bank_id AS bankId
       FROM offers WHERE id = ?`,
      [offerId]
    );
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    const user = this.db.get('SELECT id FROM users WHERE id = ?', [userId]);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    let amountSaved = Number(body.amountSaved);
    if (!amountSaved || amountSaved <= 0) {
      amountSaved = Math.round(
        (offer.sampleAmount * offer.discountPercent) / 100
      );
    }

    const id = randomUUID();
    this.db.run(
      `INSERT INTO redemptions (id, user_id, offer_id, amount_saved)
       VALUES (?, ?, ?, ?)`,
      [id, userId, offerId, amountSaved]
    );

    this.db.run(
      `INSERT INTO notifications (id, user_id, title, body, screen, offer_id, read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        randomUUID(),
        userId,
        'Redemption recorded',
        `You saved Rs ${Number(amountSaved).toLocaleString('en-PK')} at ${offer.merchantName}.`,
        'savings',
        offerId,
      ]
    );

    const row = this.db.get(
      `SELECT r.id, r.offer_id AS offerId, r.amount_saved AS amountSaved,
              r.created_at AS createdAt, o.merchant_name AS merchantName,
              o.bank_id AS bankId, b.name AS bankName, b.color AS bankColor, o.icon
       FROM redemptions r
       JOIN offers o ON o.id = r.offer_id
       JOIN banks b ON b.id = o.bank_id
       WHERE r.id = ?`,
      [id]
    );

    return {
      ...row,
      date: formatDateLabel(row.createdAt),
    };
  }

  summary(userId) {
    const rows = this.list(userId);
    const totalSaved = rows.reduce((sum, row) => sum + row.amountSaved, 0);
    const byBankMap = {};

    for (const row of rows) {
      if (!byBankMap[row.bankId]) {
        byBankMap[row.bankId] = {
          bankId: row.bankId,
          bankName: row.bankName,
          bankColor: row.bankColor,
          count: 0,
          total: 0,
        };
      }
      byBankMap[row.bankId].count += 1;
      byBankMap[row.bankId].total += row.amountSaved;
    }

    const byBank = Object.values(byBankMap).sort((a, b) => b.total - a.total);
    const dealCount = rows.length;
    const average = dealCount > 0 ? Math.round(totalSaved / dealCount) : 0;

    return {
      totalSaved,
      dealCount,
      averagePerDeal: average,
      monthlyTrendPercent: 18,
      byBank,
      recent: rows.slice(0, 10),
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
      `SELECT id, name, phone, email, latitude, longitude, area,
              monthly_spend AS monthlySpend,
              search_radius_meters AS searchRadiusMeters
       FROM users WHERE id = ?`,
      [userId]
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cards = this.db.get(
      'SELECT COUNT(*) AS count FROM user_cards WHERE user_id = ?',
      [userId]
    );
    const savings = this.db.get(
      'SELECT COALESCE(SUM(amount_saved), 0) AS total FROM redemptions WHERE user_id = ?',
      [userId]
    );

    return {
      ...user,
      searchRadiusMeters: user.searchRadiusMeters || 2000,
      linkedCardCount: cards ? cards.count : 0,
      totalSaved: savings ? savings.total : 0,
    };
  }

  getSession(userId) {
    const profile = this.getProfile(userId);
    const cards = this.db.query(
      `SELECT uc.id, uc.bank_id AS bankId, uc.card_product_id AS cardProductId,
              uc.card_number_last4 AS last4, uc.card_holder_name AS holderName,
              uc.expiry_month AS expiryMonth, uc.expiry_year AS expiryYear,
              cp.name AS cardName, cp.tier, cp.network,
              b.name AS bankName, b.color AS bankColor
       FROM user_cards uc
       JOIN card_products cp ON cp.id = uc.card_product_id
       JOIN banks b ON b.id = uc.bank_id
       WHERE uc.user_id = ?
       ORDER BY uc.created_at DESC`,
      [userId]
    );
    const notifications = this.db
      .query(
        `SELECT id, title, body, screen, offer_id AS offerId, read,
                created_at AS createdAt
         FROM notifications WHERE user_id = ?
         ORDER BY created_at DESC`,
        [userId]
      )
      .map((row) => ({
        ...row,
        read: !!row.read,
        createdAt: formatDateLabel(row.createdAt),
      }));

    return {
      profile,
      cards,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
    };
  }

  updateProfile(userId, body) {
    const current = this.getProfile(userId);
    const name = body.name != null ? String(body.name).trim() : current.name;
    const phone =
      body.phone != null ? String(body.phone).trim() : current.phone;
    const area = body.area != null ? String(body.area).trim() : current.area;
    const monthlySpend =
      body.monthlySpend != null
        ? Number(body.monthlySpend)
        : current.monthlySpend;
    const searchRadiusMeters =
      body.searchRadiusMeters != null
        ? Math.max(100, Math.min(50000, Number(body.searchRadiusMeters)))
        : current.searchRadiusMeters;

    if (!name) {
      throw new BadRequestException('name cannot be empty');
    }
    if (Number.isNaN(monthlySpend) || monthlySpend < 0) {
      throw new BadRequestException('monthlySpend must be a positive number');
    }

    try {
      this.db.run(
        `UPDATE users
         SET name = ?, phone = ?, area = ?, monthly_spend = ?, search_radius_meters = ?
         WHERE id = ?`,
        [name, phone, area, monthlySpend, searchRadiusMeters, userId]
      );
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        throw new BadRequestException('Phone number already in use');
      }
      throw error;
    }

    return this.getProfile(userId);
  }

  updateLocation(userId, body) {
    const latitude =
      body?.latitude != null ? body.latitude : body?.lat;
    const longitude =
      body?.longitude != null ? body.longitude : body?.lng;
    const area = body?.area;
    if (latitude == null || longitude == null) {
      throw new BadRequestException('latitude and longitude are required');
    }

    const result = this.db.run(
      `UPDATE users SET latitude = ?, longitude = ?, area = COALESCE(?, area)
       WHERE id = ?`,
      [Number(latitude), Number(longitude), area || null, userId]
    );
    if (result.changes === 0) {
      throw new NotFoundException('User not found');
    }
    return this.getProfile(userId);
  }
}

@Injectable()
class NotificationsService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  list(userId) {
    return this.db
      .query(
        `SELECT id, title, body, screen, offer_id AS offerId, read,
                created_at AS createdAt
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        [userId]
      )
      .map((row) => ({
        ...row,
        read: !!row.read,
        createdAt: formatDateLabel(row.createdAt),
      }));
  }

  markRead(userId, id) {
    const result = this.db.run(
      'UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (result.changes === 0) {
      throw new NotFoundException('Notification not found');
    }
    return { ok: true };
  }

  markAllRead(userId) {
    this.db.run('UPDATE notifications SET read = 1 WHERE user_id = ?', [userId]);
    return { ok: true };
  }

  create(userId, body) {
    const id = randomUUID();
    this.db.run(
      `INSERT INTO notifications (id, user_id, title, body, screen, offer_id, read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        id,
        userId,
        body.title || 'Alert',
        body.body || '',
        body.screen || null,
        body.offerId || null,
      ]
    );
    return this.list(userId).find((n) => n.id === id);
  }
}

@Injectable()
class RadarService {
  constructor(@Inject(DatabaseService) databaseService) {
    this.db = databaseService;
  }

  getRadar(userId, radiusMeters, latOverride, lngOverride) {
    const user = this.db.get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const maxRadius = Math.max(
      100,
      Number(radiusMeters) || user.search_radius_meters || 2000
    );

    let lat =
      latOverride != null && latOverride !== ''
        ? Number(latOverride)
        : user.latitude != null
          ? user.latitude
          : 24.8605;
    let lng =
      lngOverride != null && lngOverride !== ''
        ? Number(lngOverride)
        : user.longitude != null
          ? user.longitude
          : 67.0092;

    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      (lat !== user.latitude || lng !== user.longitude)
    ) {
      this.db.run(
        'UPDATE users SET latitude = ?, longitude = ? WHERE id = ?',
        [lat, lng, userId]
      );
    }

    const cards = this.db.query(
      `SELECT uc.bank_id AS bankId, cp.tier
       FROM user_cards uc
       JOIN card_products cp ON cp.id = uc.card_product_id
       WHERE uc.user_id = ?`,
      [userId]
    );

    const offers = this.db.query(
      `SELECT o.id, o.merchant_name AS merchantName, o.category_id AS categoryId,
              c.name AS categoryName, c.icon AS categoryIcon, o.bank_id AS bankId,
              b.name AS bankName, b.color AS bankColor, o.card_tier AS requiredTier,
              o.discount_percent AS discountPercent, o.latitude, o.longitude,
              o.area, o.icon
       FROM offers o
       JOIN categories c ON c.id = o.category_id
       JOIN banks b ON b.id = o.bank_id`
    );

    const points = [];
    for (const offer of offers) {
      const matching = cards.filter(
        (card) =>
          card.bankId === offer.bankId &&
          tierMatches(card.tier, offer.requiredTier)
      );
      if (cards.length > 0 && matching.length === 0) continue;

      const distance = Math.round(
        haversineMeters(lat, lng, offer.latitude, offer.longitude)
      );
      if (distance > maxRadius) continue;

      const bearing = bearingDegrees(lat, lng, offer.latitude, offer.longitude);
      points.push({
        id: offer.id,
        offerId: offer.id,
        merchantName: offer.merchantName,
        categoryId: offer.categoryId,
        categoryName: offer.categoryName,
        categoryIcon: offer.categoryIcon,
        bankName: offer.bankName,
        bankColor: offer.bankColor,
        discountPercent: offer.discountPercent,
        icon: offer.icon,
        area: offer.area,
        latitude: offer.latitude,
        longitude: offer.longitude,
        distanceMeters: distance,
        bearing,
        // 0..1 normalized for radar ring
        radiusRatio: Math.min(1, distance / maxRadius),
      });
    }

    points.sort((a, b) => a.distanceMeters - b.distanceMeters);

    const nicheMap = {};
    for (const point of points) {
      if (!nicheMap[point.categoryId]) {
        nicheMap[point.categoryId] = {
          categoryId: point.categoryId,
          name: point.categoryName,
          icon: point.categoryIcon,
          count: 0,
          avgBearing: 0,
          nearestMeters: point.distanceMeters,
          blips: [],
        };
      }
      const niche = nicheMap[point.categoryId];
      niche.count += 1;
      niche.blips.push(point);
      niche.avgBearing =
        niche.blips.reduce((s, p) => s + p.bearing, 0) / niche.blips.length;
      niche.nearestMeters = Math.min(niche.nearestMeters, point.distanceMeters);
    }

    const nicheColors = {
      food: '#E85D04',
      clothes: '#7B2CBF',
      'spa-salon': '#C9184A',
      grocery: '#2A9D8F',
      fuel: '#0077B6',
      travel: '#4361EE',
      electronics: '#F4A261',
    };

    const niches = Object.values(nicheMap)
      .sort((a, b) => a.nearestMeters - b.nearestMeters)
      .map((niche) => {
        const top = niche.blips[0];
        return {
          id: niche.categoryId,
          niche: niche.categoryId,
          label: niche.name,
          icon: niche.icon || '📍',
          color: nicheColors[niche.categoryId] || '#4A90D9',
          offerCount: niche.count,
          distanceMeters: niche.nearestMeters,
          angle: niche.avgBearing,
          radiusRatio: Math.min(0.95, niche.nearestMeters / maxRadius),
          topOffer: top
            ? {
                id: top.id,
                merchant: top.merchantName,
                title: `${top.discountPercent}% off at ${top.merchantName}`,
                discountLabel: `${top.discountPercent}%`,
                category: top.categoryName,
              }
            : null,
          blips: niche.blips,
        };
      });

    return {
      center: { latitude: lat, longitude: lng, area: user.area },
      radiusMeters: maxRadius,
      pointCount: points.length,
      points,
      niches,
    };
  }
}

function bearingDegrees(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

module.exports = {
  HealthService,
  AuthService,
  BanksService,
  CategoriesService,
  CardsService,
  OffersService,
  RedemptionsService,
  UsersService,
  NotificationsService,
  RadarService,
};
