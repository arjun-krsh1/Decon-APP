# Deconstruct — Skincare Tracker

A React Native (Expo) skincare habit tracker. **Prompt 1** delivers the Home screen:
weather-intelligent UV/sunscreen reminders, a routine tracker, and a Notion-powered
skin journal feed.

## Run it

```
npm install
npx expo start
```

Then press `a` (Android), `w` (web), or scan the QR with **Expo Go**.

> Note: the Notion blog feed only works on a native target (Expo Go / device / simulator).
> Notion's API blocks browser requests (CORS), so the feed shows its error state on web.

## Project structure

```
src/
  app/
    (tabs)/            5-tab layout with a custom frosted-glass nav bar
      index.tsx        Home screen
      routine.tsx      placeholder
      shelf.tsx        placeholder
      skin-ai.tsx      placeholder
      insights.tsx     placeholder
    tracker/[id].tsx   Routine tracker page
    _layout.tsx        root: font loading + providers
  components/          home/ + shared/ UI
  hooks/               useWeather, useNotionBlogs, useSunscreenTimer
  context/             app state (Context + useReducer)
  constants/theme.ts   the entire design system (colors, fonts, spacing)
```

## APIs

- **Weather/UV:** Open-Meteo (no key). City name via OpenStreetMap reverse geocoding.
- **Blog feed:** Notion API (key required — see below).

## Notion Setup

1. Go to notion.so/my-integrations → create a new integration → copy the token →
   paste as `EXPO_PUBLIC_NOTION_API_KEY`.
2. Create a database in Notion with these properties:
   `Title` (title), `Category` (select), `Date` (date), `Excerpt` (rich_text).
3. Share the database with your integration (click **Share** in Notion → invite your integration).
4. Copy the database ID from the URL → paste as `EXPO_PUBLIC_NOTION_DATABASE_ID`.
5. Restart the dev server: `npx expo start --clear`.

Credentials live in `.env.local` (gitignored). A template is in `.env.local.example`.

> **Env var naming:** Expo only exposes variables prefixed with `EXPO_PUBLIC_` to the
> client bundle, so the keys are `EXPO_PUBLIC_NOTION_API_KEY` / `EXPO_PUBLIC_NOTION_DATABASE_ID`
> rather than the bare names. Anything in the client bundle is readable by users — for
> production you'd proxy Notion through a backend (planned for Prompt 2 with Supabase).

## What's stubbed for Prompt 1

- Streak count hardcoded to `0`, user name to `"there"` (Supabase wires these in Prompt 2).
- Routine + product data is mock data in `context/AppStateContext.tsx` and `tracker/[id].tsx`.
- Sunscreen card is always shown (the `morningRoutineStarted` gate is bypassed — see the
  `TODO` in `src/app/(tabs)/index.tsx`).
- Past-date routine view (read-only) and auth/onboarding come in later prompts.
