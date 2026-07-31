# HisaabAI UBL Backend

NestJS API using **CommonJS** (`const x = require(...)` / `module.exports`) and **raw SQL** (SQLite via `better-sqlite3`). **No Prisma.**

## Stack

- NestJS (JavaScript / CommonJS)
- SQLite + raw `.sql` schema
- Seeded banks, card products (Classic / Gold / Platinum), categories, personalized offers, demo redemptions

## Run

```bash
cd backend
npm install
npm run start
# or
npm run start:dev
```

API base: `http://localhost:3001/api`

Send header `x-user-id: user-zara` (default demo user).

## Auth / OTP

- **Prototype:** OTP is **disabled**. Login uses `POST /auth/demo-login` (phone → save/load user in SQLite).
- OTP + Nodemailer code is **commented** in `AuthService` and `app/(auth)/otp.tsx` for later.
- **Free SMS?** Still not practical long-term; email OTP can be re-enabled when needed.

## Data persistence

All user actions write to SQLite via the API (OTP user, cards from scan/upload, radius, location, redemptions, notifications). The app no longer keeps ghost `local-*` records when the API is down — Verify / Upload / Redeem will error until the backend is reachable.

## Production / cPanel

See **[DEPLOY-CPANEL.md](./DEPLOY-CPANEL.md)** for Node.js App setup, `app.js` startup, `DATA_DIR`, and pointing the Expo app at your public URL.

## Endpoints

### Health & auth
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health + DB counts |
| POST | `/auth/otp/send` | Demo OTP send (`{ phone }`) |
| POST | `/auth/otp/verify` | Demo OTP verify (`{ phone, code }` — code `1234`) |

### Banks & cards
| Method | Path | Description |
|--------|------|-------------|
| GET | `/banks` | List banks |
| GET | `/banks/:bankId` | Bank + its card products |
| GET | `/banks/:bankId/card-products` | Card tiers for a bank |
| GET | `/cards` | User's uploaded cards |
| POST | `/cards/upload` | Upload card (bank → product → number) |
| DELETE | `/cards/:cardId` | Remove linked card |

### Categories & offers
| Method | Path | Description |
|--------|------|-------------|
| GET | `/categories` | Food, Clothes, Spa & Salon, etc. |
| GET | `/categories/dashboard` | Category dashboard for user cards |
| GET | `/offers` | All offers (`?categoryId=`) |
| GET | `/offers/personalized` | Matched by bank + tier + location (`?categoryId=&radiusMeters=`) |
| GET | `/offers/nearby` | Personalized within radius (`?radiusMeters=&categoryId=`) |
| GET | `/offers/:offerId` | Single offer (personalized when possible) |

### Savings & profile
| Method | Path | Description |
|--------|------|-------------|
| GET | `/redemptions` | User redemption history |
| POST | `/redemptions` | Redeem offer (`{ offerId, amountSaved? }`) |
| GET | `/savings/summary` | Totals, avg, by-bank breakdown |
| GET | `/users/me` | Profile (spend + location + card/savings counts) |
| PATCH | `/users/me` | Update profile (`name`, `phone`, `area`, `monthlySpend`) |
| POST | `/users/me/location` | Update lat/lng/area |

## Upload body example

```json
{
  "bankId": "ubl",
  "cardProductId": "ubl-platinum",
  "cardNumber": "4111111111114821",
  "holderName": "Zara Ahmed",
  "expiryMonth": 12,
  "expiryYear": 2028
}
```

Only last 4 digits are stored.
