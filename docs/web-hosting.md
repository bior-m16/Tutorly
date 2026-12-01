# Hosting Tutorly on the web with Vercel

The repo builds a static web app with `npm run build:web` (output in `dist/`). `vercel.json` already sets the install command, build command, output folder and single-page routing.

## First deploy
1. Merge the open pull requests in order, so the default branch has the latest app.
2. Sign in at https://vercel.com with GitHub.
3. **Add New → Project**, then import `bior-m16/Tutorly`.
4. Leave the framework preset as **Other**. The settings come from `vercel.json`, and no environment variables are needed.
5. Press **Deploy**. Vercel gives you an address like `tutorly-xxxx.vercel.app`.

Every push to the default branch then redeploys, and every pull request gets its own preview link.

## After the first deploy (Supabase)
In **Authentication → URL Configuration**:
- **Site URL**: your Vercel address, e.g. `https://tutorly-xxxx.vercel.app`.
- **Redirect URLs**: add `https://tutorly-xxxx.vercel.app/**`, keeping `tutorly://auth`. Preview links have their own addresses. Add one the same way if you want to sign in on it.

## What works on the web
- Everything in the app, including Tia's live calls, the camera and the microphone, because Vercel serves over https.
- Plus can't be bought on the web yet, so the Plus page says it's coming soon.
