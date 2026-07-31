# HisaabAI UBL — API map (frontend ↔ backend)

Base URL: `{host}/api`  
Auth: header `x-user-id: <userId>` (set after OTP; restored on app launch)

Production example:

```text
EXPO_PUBLIC_API_URL=https://api.yourdomain.com/api
```

## Connected endpoints

| Method | Path | App usage |
|--------|------|-----------|
| GET | `/health` | Launch bootstrap health (optional) |
| POST | `/auth/otp/send` | Login + OTP resend |
| POST | `/auth/otp/verify` | OTP → seeds user DB rows |
| GET | `/users/me/session` | Hydrate profile, cards, notifications |
| GET | `/users/me` | Explore profile sync |
| PATCH | `/users/me` | Search radius (onboarding + Settings) |
| POST | `/users/me/location` | Home + Radar GPS sync |
| GET | `/banks` | Upload card bank list |
| GET | `/banks/:id/card-products` | Upload card tiers |
| GET | `/banks/:id` | Available via `api.getBank` |
| GET | `/cards` | Link cards, Home, Cards, Settings |
| POST | `/cards/upload` | Upload card |
| DELETE | `/cards/:id` | Link cards / Settings / Cards |
| GET | `/categories` | Explore fallback |
| GET | `/categories/dashboard` | Explore niche chips |
| GET | `/offers` | Available via `api.getOffers` |
| GET | `/offers/personalized` | Home + Explore |
| GET | `/offers/nearby` | Available via `api.getNearbyOffers` |
| GET | `/offers/:id` | Offer detail |
| GET | `/radar` / `/radar/scan` | Radar tab niches |
| GET | `/notifications` | Inbox + Home badge |
| POST | `/notifications` | Settings demo alert |
| POST | `/notifications/:id/read` | Mark one read |
| POST | `/notifications/read-all` | Mark all read |
| GET | `/redemptions` | Savings history sync |
| POST | `/redemptions` | Offer redeem (+ DB notification) |
| GET | `/savings/summary` | Savings tab |

## Database (SQLite on cPanel)

Created automatically on first start from `schema.sql` + `seed.js`:

- `users` — phone login, lat/lng, search radius  
- `banks`, `card_products`, `categories`, `offers` — catalog seed  
- `user_cards` — per-user cards (seeded on first OTP)  
- `redemptions` — savings history  
- `notifications` — in-app inbox  

Set `DATA_DIR` on the server so SQLite is writable. See `DEPLOY-CPANEL.md`.
