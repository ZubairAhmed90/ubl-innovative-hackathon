# HisaabAI UBL Backend

NestJS API using **CommonJS** (`const x = require(...)` / `module.exports`) and **raw SQL** (SQLite via `better-sqlite3`). **No Prisma.**

## Stack

- NestJS (JavaScript / CommonJS)
- SQLite + raw `.sql` schema
- Seeded banks, card products (Classic / Gold / Platinum), categories, personalized offers

## Run

```bash
cd backend
npm install
npm run start:dev
```

API base: `http://localhost:3001/api`

## Key endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/banks` | List banks |
| GET | `/banks/:bankId/card-products` | Card tiers for a bank |
| GET | `/categories` | Food, Clothes, Spa & Salon, etc. |
| GET | `/categories/dashboard` | Category dashboard for user cards |
| GET | `/cards` | User's uploaded cards |
| POST | `/cards/upload` | Upload card (bank → product → number) |
| DELETE | `/cards/:cardId` | Remove linked card |
| GET | `/offers/personalized?categoryId=` | Offers matched to bank + card tier + location |
| GET | `/users/me` | User profile (spend + location) |

Send header `x-user-id: user-zara` (default demo user).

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
