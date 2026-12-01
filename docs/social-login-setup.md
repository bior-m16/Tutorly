# Switching on "Continue with Google" and "Continue with Apple"

The buttons are in the app already. Each one starts working once its provider is switched on in Supabase. Until then, tapping it tells the person to use email.

Supabase callback URL (you need it in both setups):
`https://qemztgyclxbnamlgbppg.supabase.co/auth/v1/callback`

## Google (about 10 minutes, free)

1. Go to https://console.cloud.google.com and create a project called Tutorly (or pick an existing one).
2. Go to **APIs & Services → OAuth consent screen**.
   - Choose **External**.
   - App name: Tutorly. Add your support email.
   - Scopes: email, profile, openid.
   - Publish the app when you're ready for everyone to use it.
3. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Authorized redirect URIs: paste the Supabase callback URL above.
4. Copy the **Client ID** and **Client secret**.
5. In Supabase, go to **Authentication → Sign In / Providers → Google**.
   - Turn it on.
   - Paste the Client ID and Client secret.
   - Save.

## Apple (about 20 minutes, needs the Apple Developer Program, $99 a year)

You need the same Apple Developer account you'll use to publish on the App Store.

1. At https://developer.apple.com/account go to **Certificates, Identifiers & Profiles → Identifiers**.
2. Open the App ID `com.tutorly.app` (create it if missing) and tick **Sign in with Apple**. Save.
3. Create a new identifier of type **Services IDs**, for example `com.tutorly.app.signin`.
   - Tick **Sign in with Apple** and press **Configure**.
   - Primary App ID: `com.tutorly.app`.
   - Domains: `qemztgyclxbnamlgbppg.supabase.co`.
   - Return URLs: the Supabase callback URL above.
4. Go to **Keys**, create a key with **Sign in with Apple** ticked, and download the `.p8` file. Note the **Key ID** and your **Team ID** (top right of the page).
5. In Supabase, go to **Authentication → Sign In / Providers → Apple**.
   - Turn it on.
   - Client IDs: `com.tutorly.app.signin,com.tutorly.app`.
   - Secret key: Supabase needs a signed secret made from the `.p8` file, Team ID, Key ID and Services ID. Their Apple provider page links to a generator for this.
   - Save.
   - The secret expires every 6 months, so set a reminder to make a new one.

## Already done in the app

- Redirect URL `tutorly://auth`, which you added under URL Configuration.
- People who sign in with Google or Apple get the same account features as email sign-ups: Profile, Account page, log out and delete account.
