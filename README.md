# Bracket Builder

En turnerings-bracket-builder bygget med Next.js (App Router), TypeScript (strict) og Tailwind CSS. Alt kører client-side — ingen backend eller database er nødvendig.

## Funktioner

- Opret en turnering med navn, bracket-størrelse (4, 8, 16, 32 eller 64 hold) og format (single eller double elimination).
- Indtast holdnavne i en dynamisk liste der matcher den valgte størrelse.
- "Randomize seeding" blander rækkefølgen af de indtastede hold, før bracketten genereres.
- Har du færre hold end pladser i bracketten, får de bedst seedede hold automatisk bye i runde 1.
- Klik på et hold i en kamp for at vælge vinderen — vinderen rykker automatisk videre til næste runde.
- Double elimination inkluderer winners bracket, losers bracket og en grand final — taber vinderen af winners bracket den første grand final-kamp, spilles der automatisk et "bracket reset"-opgør.
- State gemmes i `localStorage`, så din bracket ikke forsvinder ved reload.
- Eksportér bracketten som PNG, eller brug print-knappen til en printvenlig side (landskabsformat).

## Kom i gang

```bash
npm install
npm run dev
```

Åbn [http://localhost:3000](http://localhost:3000) i browseren.

### Andre kommandoer

```bash
npm run build   # Production build
npm run start   # Kør en production build lokalt
npm run lint    # ESLint
```

## Arkitektur

Bracket-logikken er en ren funktion, adskilt fra UI'et:

- [`src/lib/types.ts`](src/lib/types.ts) — domænetyper (Team, Match, BracketData, ...).
- [`src/lib/bracket.ts`](src/lib/bracket.ts) — `generateBracket(teams, size, format, picks)` tager hold + format + de vinder-valg der er truffet indtil videre, og returnerer hele bracket-strukturen. Funktionen er ren og deterministisk: kaldes den igen med et opdateret pick-map, genberegnes alle afhængige runder — der er ingen skjult mutable state. Det gør det også trivielt at fortryde/ændre et tidligere valg: alt nedstrøms genberegnes automatisk.
- [`src/lib/layout.ts`](src/lib/layout.ts) — udregner pixel-positioner og forbindelseslinjer mellem runder.
- [`src/components/`](src/components) — `<BracketMatch />`, `<BracketRound />` og `<Bracket />`, som er rene, genanvendelige visningskomponenter.
- [`src/app/page.tsx`](src/app/page.tsx) — binder UI, `localStorage`-persistens og PNG/print-eksport sammen.

## Login (Google OAuth via Supabase Auth)

Hele appen kræver login med en `@intro.doek.dk`-konto. Det kræver et engangs-setup i Google Cloud Console og Supabase-dashboardet, som ikke kan sættes op fra koden:

1. **Google Cloud Console** ([console.cloud.google.com](https://console.cloud.google.com)):
   - Opret (eller genbrug) et projekt under intro.doek.dk-organisationen.
   - Gå til **APIs & Services → OAuth consent screen**, og vælg **Internal** som brugertype (begrænser login til intro.doek.dk-workspacet — ingen andre kan nogensinde logge ind, uanset RLS-reglerne).
   - Gå til **APIs & Services → Credentials → Create Credentials → OAuth client ID**, vælg **Web application**.
   - Under **Authorized redirect URIs**, tilføj Supabase-projektets auth-callback URL. Den finder du i Supabase-dashboardet under **Authentication → Providers → Google** (ser typisk ud som `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Kopiér **Client ID** og **Client Secret**.
2. **Supabase dashboard**:
   - Gå til **Authentication → Providers → Google**, sæt den til **Enabled**, og indsæt Client ID og Client Secret fra Google Cloud Console.
   - Gå til **Authentication → URL Configuration**, og tilføj de URL'er appen kører på under **Redirect URLs** (fx `http://localhost:3000/**` til lokal udvikling og din produktions-URL, f.eks. `https://dit-domæne.dk/**`).

Uden dette setup kan ingen logge ind, da RLS-reglerne kræver en gyldig, godkendt session ([`supabase/migrations/0002_require_intro_doek_auth.sql`](supabase/migrations/0002_require_intro_doek_auth.sql)).

## Deploy til Vercel

1. Push koden til et Git-repository (GitHub, GitLab eller Bitbucket).
2. Gå til [vercel.com/new](https://vercel.com/new) og importér repositoriet.
3. Vercel registrerer automatisk at det er et Next.js-projekt — standardindstillingerne er tilstrækkelige (`npm run build`, output-mappe styres af Next.js).
4. Klik "Deploy". Der kræves ingen miljøvariabler, da appen er ren client-side.

Du kan også deploye direkte fra CLI'en:

```bash
npm install -g vercel
vercel
```
