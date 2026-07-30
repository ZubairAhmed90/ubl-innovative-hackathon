# Cursor Build Prompts — HisaabAI (Expo App)

*Updated to match the 7 approved screens from Figma — every detail below (copy, layout, stats) reflects what's already signed off, not the earlier draft. Build to this, not to memory of the first pass.*

Use these in order, in Cursor's Composer/Agent mode, inside a fresh Expo project. Run `npx expo start` after each numbered step to confirm it actually works before moving to the next — don't stack three prompts without testing, or you'll be debugging three screens' worth of errors at once.

**Tech stack these prompts assume** (stated up front so Cursor's context stays consistent across prompts):
- Expo (managed workflow) + Expo Router for navigation, TypeScript
- Plain `StyleSheet` with a central theme file — not NativeWind, to avoid config/version friction during a hackathon timeline
- Local mock data only — no real bank API or card-network integration. This is a demo app; the pitch is the concept, not a production banking connection
- `expo-location` for foreground-only location (matches "While Using the App" permission)
- `expo-notifications` for a locally-triggered demo notification (simulates the missed-opportunity alert without needing a real transaction webhook)
- A lightweight Zustand store for app state

---

## Prompt 1 — Project setup and design system

```
Create a new Expo Router app in this directory using the TypeScript
template. Set up this file structure:

app/
  (auth)/
    login.tsx
    otp.tsx
    link-cards.tsx
    _layout.tsx
  (tabs)/
    index.tsx        (Home)
    cards.tsx
    savings.tsx
    profile.tsx
    _layout.tsx
  offer/
    [id].tsx
  _layout.tsx
components/
  ui/
    Button.tsx
    Card.tsx
    Badge.tsx
    BankBadge.tsx
constants/
  theme.ts
data/
  banks.ts
  offers.ts
store/
  useAppStore.ts

Install: expo-router, expo-location, expo-notifications,
@expo/vector-icons, zustand.

In constants/theme.ts, export a theme object with:

colors: {
  navy: '#1a4a8a',
  blue: '#2e86d6',
  sky: '#4fb8e8',
  teal: '#3fc9b0',
  gold: '#f4b740',
  red: '#e63946',
  textPrimary: '#2b2b2b',
  textSecondary: '#6b6b6b',
  textMuted: '#9a9a9a',
  background: '#fafafa',
  surface: '#ffffff',
  border: '#e5e5e5',
}
spacing: a scale from 4 to 32 in steps of 4
radius: { sm: 8, md: 12, lg: 16, pill: 999 }
typography: title (bold, 20), subtitle (medium, 15, textSecondary),
  body (regular, 14), caption (regular, 12, textMuted)

Build Button.tsx as a full-width pill button component with a variant
prop ('primary' = navy fill white text, 'outline' = bordered) and a
loading state that shows an ActivityIndicator.

Build Card.tsx as a simple rounded, bordered, white-background container
with padding from the theme.

Build Badge.tsx as a small pill label that accepts a color prop, used for
discount tags and status labels.

Build BankBadge.tsx as a small circle showing a bank's initials in white
on a colored background, accepting bankId and size props.

Don't build any screens yet — just the structure, theme, and shared
components. Confirm the app boots with `npx expo start` before we
continue.
```

---

## Prompt 2 — Mock data and app state

```
In data/banks.ts, export an array of mock banks. Note the subtitle field —
it shows under the bank name on the link-cards screen (the approved design
uses the bank's full legal name or category, not a repeat of the short
name):
[
  { id: 'ubl', name: 'UBL Bank', subtitle: 'United Bank Limited', initials: 'UBL', color: theme.colors.navy },
  { id: 'hbl', name: 'HBL', subtitle: 'Habib Bank Limited', initials: 'HBL', color: theme.colors.blue },
  { id: 'meezan', name: 'Meezan Bank', subtitle: 'Islamic Banking', initials: 'MZN', color: theme.colors.teal },
  { id: 'askari', name: 'Askari Bank', subtitle: 'Army Welfare Trust', initials: 'ASK', color: theme.colors.gold },
]

In data/offers.ts, export an array of mock offers, each with:
id, merchantName, category, discountPercent, latitude, longitude,
bestBankId, sampleAmount (e.g. 4200), icon (an emoji or icon name for the
small avatar shown in offer rows), hoursLabel (e.g. "8 AM – 11 PM"),
validUntil (e.g. "Aug 31, 2026"), minSpend (e.g. 1000), area (e.g.
"Gulberg III" — used both as the location chip on Home and the map
caption on the detail screen).

Include at least 6 offers across different categories (cafe, retail,
grocery, fuel) using coordinates roughly clustered around a single city
so distance calculations are meaningful — Karachi coordinates are fine
(24.86, 67.01) as a center point, offsetting each offer by a few hundred
meters. Match the three approved demo offers exactly:
- Cafe Flo, Cafe & Restaurant, 15% off, bestBankId 'ubl', 240m away
- Urban Sole, Footwear & Fashion, 20% off, bestBankId 'hbl', 480m away
- Fresh Mart, Grocery & Essentials, 10% off, bestBankId 'meezan', 600m away

In store/useAppStore.ts, create a Zustand store with:
- linkedCards: array of { bankId: string, last4: string } (the approved
  offer-detail screen shows a masked card number like "•••• 4821", so
  store a last4 per linked card, not just the bank id)
- addLinkedCard(bankId): generates a random 4-digit last4 and pushes it
- removeLinkedCard(bankId)
- savingsTotal: number, starts at 3240 so the demo opens with realistic
  numbers already in place (see note below)
- redemptions: array of { offerId, amountSaved, date }, pre-seeded with 3
  entries matching the approved monthly-report screen: Cafe Flo Aug 12
  2026 +630, Urban Sole Aug 9 2026 +1480, Fresh Mart Aug 5 2026 +210
- redeemOffer(offerId, amountSaved): pushes to redemptions and adds to
  savingsTotal
- currentUser: { name: 'Zara', phone: '' }
- monthlyTrendPercent: 18 (static, drives the "+18%" badge on Home and
  the monthly report screen)

Note on pre-seeding: the approved designs show a savings figure and
redemption history already populated on first load (Home shows "Rs
3,240 · 3 cards · 12 redemptions", the monthly report shows 12 deals
total). Pre-seed enough mock redemptions to make those numbers add up
believably — you don't need exactly 12 rows, but the displayed count
should read 12. This makes the demo look like a real, lived-in account
instead of an empty new signup, which is what the judges will actually
see.

Don't wire this into any screens yet — just get the store and mock data
in place and verify there are no TypeScript errors.
```

---

## Prompt 3 — Onboarding flow: login, OTP, link cards

```
Build three screens in app/(auth)/ matching this flow: login → otp →
link-cards → redirect into (tabs).

login.tsx:
- Centered layout. Logo mark: 3 vertical bars of varying height in navy,
  blue, and teal, stacked directly above the wordmark, using simple View
  components with fixed widths/heights and borderRadius, not an image —
  this matches the app's real logo, so keep it to exactly 3 bars in that
  color order
- "HisaabAI" as a bold title directly below the bars, tagline below that:
  "Every card. Every deal. One app." in theme.typography.subtitle
- Label "MOBILE NUMBER" in small uppercase gray text, letter-spaced
- A bordered input row with a "PK" country-code segment on the left
  (separated by a thin vertical divider) and the phone number field on
  the right, placeholder "+92 300 1234567", keyboardType 'phone-pad'
- Button (primary variant) labeled "Send OTP" that navigates to
  app/(auth)/otp.tsx using expo-router's router.push, passing the phone
  number as a param
- Below the button, small centered gray text: "By continuing you agree
  to our " followed by "Terms of Service" and "Privacy Policy" as tappable
  blue links (both can be no-op Alert.alert placeholders for the demo)
- At the very bottom, a rounded card containing a small teal shield
  icon, bold text "Bank-grade encryption", and gray subtext "We never
  store your PIN or passwords"

otp.tsx:
- Back button (chevron-left icon in a rounded gray square) using
  router.back()
- "Verify your number" as a large bold title
- Gray subtext: "We sent a 6-digit code to " followed by the phone
  number in bold, passed from login
- 6 individual square TextInputs for OTP digits in a row with even
  gaps, thin bordered boxes that highlight with a navy border and light
  blue fill when focused, auto-advancing focus between them
- Below the boxes: "Didn't get a code? Resend in " followed by a
  countdown in blue/bold, e.g. "0:26" (a static or simple interval-based
  countdown is fine, doesn't need to be production-grade)
- Button (primary) labeled "Verify" that navigates to
  app/(auth)/link-cards.tsx

link-cards.tsx:
- "Link your cards" title, subtext "We match offers across every card
  you add"
- Map over data/banks.ts, rendering a row per bank on a light gray
  background: BankBadge component showing the bank's initials, the
  bank's short name in bold, the bank's subtitle in gray underneath, and
  a circular plus-icon button on the right. On tap, call addLinkedCard
  from the store and swap the plus icon for a teal checkmark
- Below the list, small centered gray text: "You can add or remove
  cards anytime from Settings"
- Button (primary) labeled "Select a bank to continue" — shown in a
  disabled/grayed-out state with muted text and background until at
  least one card is linked, then it becomes fully active navy with
  white text and label "Continue". On press, navigate to
  app/(tabs)/index.tsx and replace the navigation stack so the user
  can't swipe back into onboarding
```

---

## Prompt 4 — Home screen with location-based offers

```
Build app/(tabs)/index.tsx as the home screen.

On mount, request foreground location permission using expo-location
(Location.requestForegroundPermissionsAsync). If granted, get the
current position and calculate distance in meters from the user to each
offer in data/offers.ts using the Haversine formula (write this as a
small utility in a new file lib/distance.ts). If permission is denied,
fall back to showing offers sorted by their original order with a
"Enable location for distances" inline prompt instead of a distance
value.

Layout:
- Top row: small gray "Good morning," caption above a bold "Hi, {currentUser.name} 👋" line (a simple time-of-day check — morning/afternoon/evening — is a nice touch but a static "Good morning," is fine for the demo). On the right, a white circular bell icon button (Feather 'bell') with a small red dot badge in the corner to imply an unread notification
- A savings summary Card with a solid navy background (not the lighter
  teal tint from the earlier draft — the approved design uses full navy
  for this block so it reads as the hero stat), containing:
  - small uppercase label "SAVED THIS MONTH" in a muted white/blue tone
  - large bold white "Rs {savingsTotal}"
  - a row underneath with 3 small overlapping colored dots (representing
    linked banks) followed by "{linkedCards.length} cards · {redemptions.length} redemptions"
  - a small green pill on the right of that row showing "↑ +{monthlyTrendPercent}%"
  - a small star icon button in the top-right corner of the card (no-op
    for the demo, implies a "favorite this view" affordance)
- A row with "Offers near you" as a bold section label on the left and
  a small rounded gray chip on the right showing the resolved area name
  (e.g. "Gulberg III") with a location-pin icon
- A FlatList of offer Cards, each showing: a small square icon avatar on
  the left showing the offer's icon/emoji on a light gray background,
  merchant name (bold) with the category as a gray subtitle line
  underneath, a red Badge with the discount percentage in the top right,
  and below that a row with a map-pin icon plus distance, a small
  colored circular initial badge for the best bank, and the bank's short
  name — plus a chevron-right icon at the far right of the whole card
- Only show offers whose bestBankId matches one of the user's
  linkedCards — this reinforces that the app only surfaces offers
  relevant to cards the user actually has
- Tapping an offer card navigates to app/offer/[id].tsx with the offer id

The (tabs) layout should show a bottom tab bar with 4 tabs: Home, Cards,
Savings, Profile, using Feather icons (home, credit-card, bar-chart-2,
user), active tint theme.colors.navy, inactive tint
theme.colors.textMuted, with a small dot indicator under the active
tab's icon matching the approved design.
```

---

## Prompt 5 — Offer detail and redemption screen

```
Build app/offer/[id].tsx.

Read the offer id from the route params, look it up in data/offers.ts.

Layout:
- A navy header block (not a plain white top) containing: a translucent
  back button (chevron in a rounded dark square) top left, a square icon
  avatar showing the offer's icon on the left, merchant name (bold,
  white, large) and category (light gray/blue) underneath it, and the
  discount Badge in red aligned to the top right of the header
- Below the header, a white Card labeled "BEST CARD TO USE" (small
  uppercase gray label), showing the BankBadge and name for bestBankId,
  a gray line underneath reading "Linked · •••• {last4}" using the
  matching linkedCard's last4, and a teal checkmark icon on the right
- A light blue-tinted row with a small clock icon and text: "Save
  approx. Rs {sampleAmount * discountPercent / 100} on a Rs
  {sampleAmount} purchase" (the savings figure in bold)
- A simple placeholder map area: a light gridded rectangle with a red
  map-pin centered, and a small floating label under the pin showing
  "{distance} · {offer.area}" (reuse the distance utility from Prompt 4)
- A row of 3 small info cards side by side: "Hours" with offer.hoursLabel,
  "Valid until" with offer.validUntil, "Min spend" with "Rs
  {offer.minSpend}" — each with a small icon above the label
- Button (primary) labeled "Show at checkout" — on press, call
  redeemOffer from the store with the offer id and calculated savings
  amount, then navigate back to the home tab and show a brief success
  state (a simple Alert.alert is fine for the demo) confirming the
  redemption was recorded
```

---

## Prompt 6 — Monthly report screen

```
Build app/(tabs)/savings.tsx as a monthly report, not a plain list — the
approved design is a proper summary screen.

Layout:
- Top row: small gray "Monthly report" caption above a bold "August
  2026" title (a static label is fine for the demo), with a small
  rounded blue-tinted pill on the right showing "{redemptions.length
  or a fixed 12} deals"
- A large navy Card (same treatment as the Home savings card):
  - small uppercase label "TOTAL SAVED THIS MONTH" in muted white
  - large bold white "Rs {savingsTotal}"
  - two smaller stat chips side by side underneath, each on a slightly
    lighter navy/translucent background: "Avg per deal" with "Rs
    {average}" (savingsTotal divided by deal count), and "Best month"
    with "+{monthlyTrendPercent}%"
- A white Card titled "Savings by bank" (bold) with "August" in gray on
  the right. Below that, one row per bank that has at least one
  redemption: BankBadge, bank name in bold with "{count} deals" in gray
  next to it, the rupee total for that bank on the right in bold, and
  underneath a full-width rounded progress-bar track with a filled
  portion (in that bank's color) sized proportionally to its share of
  the total — compute this from the redemptions array grouped by the
  matching offer's bestBankId
- "Recent redemptions" as a bold section label with "See all" in blue on
  the right (no-op for the demo)
- A list built from the store's redemptions array (most recent first),
  each row showing: a small icon avatar matching the merchant's offer
  icon, the merchant name in bold with the date as a gray caption
  underneath, a small colored bank-initial badge next to the date, and
  the amount on the right formatted as "+{amount}" in bold green
  (theme.colors.teal)
- If redemptions is empty, show a simple empty state instead of the
  bank breakdown and list: "Redeem an offer from the home screen to see
  it here"
```

---

## Prompt 7 — Missed-opportunity notification (demo trigger)

```
Set up expo-notifications for local notifications (this simulates the
real card-auth-triggered alert, since we don't have a live bank webhook
in a demo build).

On app/(tabs)/profile.tsx, add a section titled "Demo tools" (make clear
in a comment this section would not exist in production, it's for
judges/demo purposes only) with a button labeled "Simulate a nearby
purchase". On press:
- Request notification permissions if not already granted
  (Notifications.requestPermissionsAsync)
- Schedule a local notification firing after 1 second, with title
  "HisaabAI" and body: "You just spent Rs 4,200 at Cafe Flo. On your
  UBL card that's Rs 3,570 net — and the balance stays in your account
  till the 15th." (note "net" — that's the approved wording, matches
  the pitch deck's phrasing exactly)
- If the platform/notification library supports action buttons, add two:
  "View savings" and "Dismiss" — "View savings" should deep-link into
  app/(tabs)/savings.tsx (not the offer detail screen — the approved
  design routes a tapped notification to the report, not back to the
  merchant), "Dismiss" just clears the notification. If action buttons
  aren't straightforward in Expo Go, a plain tap-to-open on the
  notification body is an acceptable fallback for the demo, routing to
  the savings tab
```

---

## Prompt 8 — App icon, splash, and demo polish

```
Update app.json:
- Set the app name to "HisaabAI"
- Set splash screen backgroundColor to theme.colors.background and a
  simple placeholder icon using the navy/blue/teal bar mark described
  in Prompt 3 (a static image asset is fine — generate a simple square
  PNG with the bar mark centered, or ask me for one if you can't
  generate images directly)
- Set the app's primary color / tint to theme.colors.navy where app.json
  supports it

Create a README.md at the project root with: what the app does in 2-3
sentences, the tech stack list from the top of this prompt set, setup
steps (npm install, npx expo start), and a "Demo script" section listing
the exact tap sequence to show the full flow in under 60 seconds: login
→ OTP → link a card → home screen offers → tap an offer → redeem →
savings tab showing the update → profile tab → simulate a nearby
purchase → tap the notification (lands on savings, showing the same
update from a different entry point).
```

---

## Notes for using these in Cursor

- Test after every prompt with `npx expo start` (press `i` for iOS simulator or scan the QR code with Expo Go). Catching a broken screen immediately is much faster than debugging three broken screens at once.
- If Cursor's agent mode drifts from the theme file, paste this back into the chat: "Use the tokens in constants/theme.ts for all colors and spacing, don't hardcode new values" — that alone usually fixes it without a full regeneration.
- Commit to git after each prompt succeeds. If a later prompt makes a mess, you want a clean point to reset to instead of losing an afternoon of working screens.
- Prompt 7's "Demo tools" section is important to flag as demo-only in the code — it's a legitimate stand-in for the real card-authorization webhook, but if a judge asks "how does this actually trigger in production," the honest answer is the auth-message hook from your pitch deck, not a manual button.
