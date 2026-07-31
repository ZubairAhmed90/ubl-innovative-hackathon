# HisaabAI UBL (Hackathon)

**Separate app** from the original HisaabAI — its own Expo project, package ID, builds, and OTA channel.

AI-powered banking — smart card offers & savings for the UBL Innovative Hackathon demo.

| | Original HisaabAI | This project |
|--|-------------------|--------------|
| App name | HisaabAI | **HisaabAI UBL** |
| Expo slug | `hisaabai` | **`hisaabai-ubl-hackathon`** |
| Android package | `com.hisaabai.app` | **`com.ubl.hisaabai.hackathon`** |
| EAS project | separate | **new project (see `app.json`)** |

## Thematic area

**Banking · Fintech · Personal finance**  
Also: AI (card/offer matching) · merchant deals · location-based services · consumer savings

## Problem statement

**For customers:** People hold several bank cards but rarely know which one unlocks the best discount nearby. Offers live in separate apps and SMS, so at checkout they guess — and miss savings.

**For the bank:** When customers don’t use the right card, the bank loses transaction volume, interchange, and engagement.

**What HisaabAI UBL does:** Surfaces nearby offers matched to linked cards, recommends the best card at purchase, and tracks savings in real time.

## Tech stack

| Layer | Choice |
|--------|--------|
| Mobile app | Expo / React Native + TypeScript |
| State | Zustand |
| Location / alerts | expo-location, expo-notifications |
| OTA | expo-updates + EAS Update |
| Backend | NestJS (CommonJS) + SQLite raw SQL (no Prisma) |
| API | `http://localhost:3001/api` — banks, card upload, categories, personalized offers |

## Setup

### App

```bash
npm install --legacy-peer-deps
npx expo start
```

### Backend (NestJS + raw SQL, no Prisma)

```bash
cd backend
npm install
npm run start
```

API: `http://localhost:3001/api` (Android emulator: `10.0.2.2:3001`; physical device uses Expo LAN host automatically)  
Override with `EXPO_PUBLIC_API_URL` (see root `.env.example`) after cPanel deploy.  
Full route map: `backend/API.md`. cPanel steps: `backend/DEPLOY-CPANEL.md`.  
Endpoints: health, OTP auth (+ per-user seed), banks/cards, categories, personalized/nearby offers, **radar scan**, notifications, redemptions, savings, user session — see `backend/README.md`.  
Card upload flow in the app: **bank → Classic/Gold/Platinum → scan or enter number**.  
Scan uses the camera (needs a native build with `expo-camera`); demo OCR fills fields if camera is unavailable.

## Android APK (HisaabAI UBL project)

**Latest build** (includes OTA on `preview` channel):

- Local file: `dist/HisaabAI-UBL.apk`
- Install link: https://expo.dev/accounts/zubairahmed90/projects/hisaabai-ubl-hackathon/builds/f6b5268a-a722-4da5-aef2-940db0cf007c
- EAS project: https://expo.dev/accounts/zubairahmed90/projects/hisaabai-ubl-hackathon

Rebuild:

```bash
npx eas-cli build --platform android --profile preview
```

## OTA updates (no new APK)

This APK is on the **`preview`** channel. Push JS/UI updates anytime:

```bash
npm run update:preview
# runs: eas update --channel preview --environment preview
```

Users get the update on next app open. OTA only applies to **this** project (`hisaabai-ubl-hackathon`), not the original HisaabAI app.

## Demo script (~60 seconds)

1. Login → enter phone → **Continue** (saved to **device cache**, no backend)  
2. Search radius → pick 2 km (or custom) → Continue  
3. Link / upload card (or keep seeded cards) → Continue  
4. **Radar** → niche blips from cached/local offers → Open on dashboard  
5. Home / Explore → offers within your radius  
6. Offer detail → Show at checkout → View savings  
7. Settings → manage cards / radius / Sign out  
8. (Optional) Settings → Simulate a nearby purchase → tap notification

> Prototype is **offline-first**. Set `EXPO_PUBLIC_USE_BACKEND=true` later to sync with Nest/cPanel.
