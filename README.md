# Tutorly

Tutorly is an AI study app for students, built with Expo and React Native. A student can snap a photo of a homework problem or type it in. Tutorly then walks through the solution step by step, and it also offers study tools: quizzes, flashcards, a calculator, a writing helper, summaries and a live voice tutor.

The AI runs on Claude (Haiku 4.5) behind a Supabase backend. The app never holds an AI key.

## Features

**Home**
- **Snap and solve:** take a photo of a problem (or pick one from the library) to get the subject, the steps, the final answer and the difficulty.
- **Hint-first mode:** reveal one step at a time with a hint before each step, or show everything at once.
- **Ask your tutor:** ask follow-up questions about any solution.
- **Practice problems:** three new problems on the same skill, with answers.
- **Typed questions:** use the Ask bar or the Type screen when you have no photo.
- **History:** past solves are saved on the device.

**Study tools**
- **Quiz Me:** a 5-question multiple-choice quiz on a topic or a photo of notes, with explanations and a score.
- **Flashcards:** a 10 to 15 card deck on a topic or a photo of notes. Decks are saved on the device.
- **Calculator:** a scientific calculator with fractions and history, plus a unit converter. It runs on the device with no AI cost. "Explain step by step" sends the expression to the solver.
- **Writing helper:** General (email, academic, creative and more), Essay outline, Essay, and Improve (expand, shorten, continue, rewrite, fix grammar, simplify). Text or photo input, copy, quick refine and saved history.
- **Summarize:** paste text or snap a page to get a TL;DR, key points and key terms. Choose Brief, Standard or Detailed, with an optional simple-language switch. Turn any summary into flashcards or a quiz in one tap.

**Tutor**
- **Study chat:** Quick answers, or Coach me for step-by-step guidance. Photos can be attached.
- **Chat:** a general assistant for everyday student questions.
- **Live tutor (Tia):** a voice call with a tutor named Tia, on ElevenLabs Agents. Calls end at 10 minutes.

**Profile**
- A Tutorly Plus card, study stats and a daily check-in streak.
- A Plus plans page (through RevenueCat).
- Help with an FAQ, a contact row and a clear-data option.

**Free and Plus**
- Free users get **5 AI actions a day**. A solve, quiz, deck, write, summary, new chat or live call each count as one action. Follow-ups and practice problems don't count.
- **Tutorly Plus** removes the limit. RevenueCat handles purchases, and a webhook records who has Plus.

## How it works

```
Expo app  ──(anonymous Supabase session)──▶  Supabase edge function `tutor`  ──▶  Anthropic (Claude)
                                                     │                      └──▶  ElevenLabs (voice call token)
                                                     └── Postgres: daily usage, `subscribers.plus_until`
RevenueCat  ──webhook──▶  edge function `revenuecat-webhook`  ──▶  `subscribers`
```

- The app signs each device in with **anonymous auth**, and every backend call carries that session.
- The `tutor` function handles every AI action (`solve`, `followup`, `practice`, `quiz`, `flashcards`, `write`, `summarize`, `chat`, `voice_session`) and enforces the daily limit.
- History, decks, chats, writing and the streak are stored on the device in AsyncStorage. There are no accounts or sync yet.

## Project layout

```
App.tsx                     App entry and navigation setup
app.config.js               Expo config, permissions and public settings
src/screens/                One file per screen (Home, Scan, Result, Quiz, Flashcards, Tutor, LiveTutor, Profile, ...)
src/services/               claudeService (calls the backend), supabase, subscriptions (RevenueCat), voice
src/calc/                   On-device calculator parser and unit converter
src/components, hooks, utils, types, theme.ts
supabase/functions/tutor/               AI backend
supabase/functions/revenuecat-webhook/  Marks Plus subscribers
supabase/migrations/                    Usage limit and subscriber tables
docs/live-tutor-setup.md                Setting up Tia on ElevenLabs
```

## Running the app

You need Node 18 or newer and npm.

```bash
npm install
npm run web        # in the browser
npm start          # Expo Go: scan the QR code with your phone
```

The app points at the shared Supabase project by default (see `app.config.js`), so it works out of the box. Two features need more than Expo Go:

- **Purchases** need RevenueCat keys and a development or store build.
- **The live tutor** works in the web build. On a phone it needs a development or store build, because it uses native WebRTC.

### Builds

The project uses EAS. Profiles are in `eas.json`.

```bash
npm install -g eas-cli
eas build --profile development --platform android   # or ios
eas build --profile production --platform all
```

### Settings

Copy `.env.example` to `.env` and fill in what you need. All of these are optional.

| Variable | What it does |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` | Use a different Supabase project. |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` | RevenueCat public SDK keys. Purchases stay hidden until these are set. |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | The address shown under Help > Contact us. The row is hidden until this is set. |
| `EAS_PROJECT_ID` | Your EAS project ID. |

## Backend setup

You only need this if you run your own Supabase project.

1. Create a Supabase project and turn on **Anonymous sign-ins** (Authentication > Sign In / Providers).
2. Apply the migrations in `supabase/migrations/`.
3. Deploy both functions:
   ```bash
   supabase functions deploy tutor
   supabase functions deploy revenuecat-webhook --no-verify-jwt
   ```
4. Add these secrets under **Edge Functions > Secrets**:

   | Secret | Used by |
   | --- | --- |
   | `ANTHROPIC_API_KEY` | `tutor`: every AI action |
   | `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | `tutor`: the live voice tutor (see [docs/live-tutor-setup.md](docs/live-tutor-setup.md)) |
   | `REVENUECAT_WEBHOOK_AUTH` | `revenuecat-webhook`: must match the Authorization header set in RevenueCat |

5. In RevenueCat, create an entitlement named `plus`. Then point a webhook at `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook` and give it the same Authorization value.

Keep `@expo/vector-icons` at 14.0.4 and `expo-font` at ~12.0.10. Other versions crash the web build on Expo SDK 51.

## Tech stack

Expo SDK 51, React Native 0.74, TypeScript, React Navigation, Supabase (auth, Postgres, edge functions), Anthropic Claude, ElevenLabs Agents, RevenueCat.
