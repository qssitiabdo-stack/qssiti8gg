# HALAQ.ma — Barber Booking App

A premium barber booking mobile application for Morocco, built with Expo SDK 54 + React Native + Express backend.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js (TypeScript) on port 3000
- **State**: React Context + AsyncStorage (local persistence)
- **Design**: Inter font, deep navy + user-customizable accent colors

## Route Structure

```
app/
  _layout.tsx              # Root Stack layout with providers
  index.tsx                # Auth-based redirect
  (auth)/
    onboarding.tsx         # 3-slide animated onboarding
    role-select.tsx        # Client vs Barber role selection
    sign-in.tsx            # Sign in form
    sign-up.tsx            # Sign up form
  (client)/
    _layout.tsx            # Client tab navigation (5 tabs)
    index.tsx              # Home - barbers feed, search, categories
    explore.tsx            # Explore - filter/search all barbers
    bookings.tsx           # My bookings - upcoming/past
    favorites.tsx          # Saved barbers
    profile.tsx            # Client profile + stats
  (barber)/
    _layout.tsx            # Barber tab navigation (4 tabs)
    index.tsx              # Dashboard - schedule, stats, online toggle
    bookings.tsx           # Appointments management
    services.tsx           # Services CRUD
    profile.tsx            # Barber profile + availability editor
  (admin)/
    _layout.tsx            # Admin tab navigation (5 tabs) + useAdminPermission() hook for permission gating
    index.tsx              # Dashboard - welcome header, stats, booking chart, revenue, top barbers, activity log, system health
    users.tsx              # Users management - stats, search, filter/sort, detail modal, timed ban system (reason + duration), bulk actions
    barbers.tsx            # Barbers management - stats, search, sort, detail modal with services/reviews
    bookings.tsx           # Bookings management - stats, search, filter, detail modal, status actions, export
    settings.tsx           # Settings - admin card, notifications, platform stats, security, sub-admin management, data mgmt
  barber/
    [id].tsx               # Barber detail (services, reviews, about)
  booking/
    new.tsx                # Multi-step booking flow (3 steps with animations)
```

## Key Features

- Animated launch intro with typing effect
- Onboarding carousel with scroll-animated slides
- Role-based auth (Client / Barber / Admin) stored in AsyncStorage
- Client portal: Home, Explore, Bookings, Favorites, Profile
- Barber portal: Dashboard, Appointments, Services CRUD, Availability
- Admin portal: Dashboard (analytics, activity log, system health), Users (timed bans, bulk actions, permission-based barber filtering), Barbers, Bookings (export, status management), Settings (sub-admin CRUD with granular permissions — create/edit/delete)
- 3-step booking flow with step animations, progress stepper, and success modal
- Smooth page transition animations (slide, fade)
- User-customizable accent colors (coral-red, ocean-blue, emerald-green, royal-purple, sunset-orange, teal)
- Native tabs with liquid glass on iOS 26+, BlurView fallback

## Theming System

- `constants/colors.ts` exports `buildColors(accentKey)` for dynamic palette generation
- `src/context/ThemeContext.tsx` provides `useAppTheme()` hook returning `{ colors, accentKey, setAccentKey, ... }`
- All consumers use `const { colors: C } = useAppTheme()` — NEVER hardcode `#E94560`
- **StyleSheet rule**: `C` is a runtime hook value — NEVER put `C.accent` inside `StyleSheet.create()`. Use inline styles: `{ backgroundColor: C.accent }`
- Available accent keys: `coral-red`, `ocean-blue`, `emerald-green`, `royal-purple`, `sunset-orange`, `teal`
- Accent stored in AsyncStorage as `@halaq_accent_color`
- `components/AccentColorSelector.tsx` provides the color picker UI

## Design Tokens

- Primary: `#1A1A2E` (deep navy)
- Accent: Dynamic (default `#E94560` coral-red)
- Background light: `#F5F5F7` / dark: `#0F0F23`
- Font: Inter (400, 500, 600, 700)

## Context Providers

- `ThemeProvider` — theme mode, accent color, dynamic color palette
- `LanguageProvider` — i18n, RTL support
- `AlertContext` — custom themed alert/confirm modals replacing native `Alert.alert()` and `confirm()` across all screens
- `AuthContext` — user authentication, role (client/barber/admin), profile storage, admin CRUD (createAdmin/getAdminList/deleteAdmin/updateAdminPermissions)
- `BookingContext` — bookings CRUD, favorites management
- `NotificationProvider` — notification management

## Mock Data

Seed data in `src/data/seed.ts` with 5 realistic Moroccan barbers, services, reviews.

## Workflows

- **Start Backend**: `npm run server:dev` — Express API server on port 3000 (localhost only)
- **Start Frontend**: `npm run expo:dev` — Expo Metro web dev server on port 5000 (0.0.0.0, webview)

## Replit Environment Notes

- Frontend (Expo web via Metro) runs on port 5000 with outputType "webview"
- Backend (Express API) runs on port 3000 with outputType "console"
- `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000` is set in the expo:dev script for API calls
- `EXPO_PUBLIC_DOMAIN` is set to `$REPLIT_DEV_DOMAIN` for Replit proxy compatibility
- Metro listens on 0.0.0.0 (WEB_HOST default) to work through Replit's proxy iframe

## Optional Environment Variables

- `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY` — for live barber tracking
- `SUPABASE_SERVICE_ROLE_KEY` — for server-side Supabase operations
- `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` — for payment processing
- `EXPO_PUBLIC_GEOAPIFY_API_KEY` — for map routing features
- `DATABASE_URL` — for PostgreSQL via Drizzle ORM

## CRLF Note

Some files (e.g., `barber/[id].tsx`, `explore.tsx`) use `\r\n` line endings. Use `sed` for direct replacements if the edit tool fails on these files.
