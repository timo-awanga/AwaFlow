# AwaFlow

Understand your rhythm. A mobile-first cycle and wellness app with a 30-day guest mode, Supabase accounts, an admin dashboard and Awanga AI.

## Run it in Visual Studio Code

1. Install [Node.js 18+](https://nodejs.org). Open the `awaflow` folder in VS Code and open the terminal (Ctrl+`).
2. `npm install`
3. `npm run dev` and open the URL it prints (usually http://localhost:5173). Resize to phone width or use browser device mode.

Guest mode works immediately with no setup. Accounts, sync, admin and Awanga AI need Supabase (below).

## Connect Supabase

1. Create a project at supabase.com.
2. SQL Editor: paste and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env`; fill in the Project URL and anon key (Settings > API). Restart `npm run dev`.
4. Authentication > URL Configuration: add `http://localhost:5173` (and your live URL later) as Site URL / redirect. Email confirmation and password reset use Supabase's email.
5. Become admin: sign up in the app, then run the commented `update public.profiles set role = 'admin' ...` line at the bottom of `schema.sql` with your email.

## Deploy Awanga AI

```
npm i -g supabase
supabase login
supabase link --project-ref YOUR-REF
supabase secrets set AI_PROVIDER=anthropic AI_API_KEY=your-key AI_MODEL=claude-sonnet-5-5
supabase functions deploy awanga-ai
```
Keys are stored as Supabase secrets and never reach the browser. To use another provider, add an adapter to `providers` in `supabase/functions/awanga-ai/index.ts`. Signed-in users are limited to 30 AI requests per hour; guests use the anon key and are not individually limited, so consider restricting guest AI or adding an IP limit before launch.

## How it works

- `src/cycle.js` pure prediction logic. Uses your own logged cycle lengths (average of the last 6), shows a ± margin, and falls back to your typical cycle until you have history. Ovulation is estimated 14 days before the next period.
- `src/supabase.js` one data layer: localStorage for guests, Supabase for accounts. On first sign-in, guest data is upserted into the account (safe to retry) and then cleared locally.
- `src/App.jsx` all screens as components (Home, Calendar, Insights, Chat, Profile, Admin, Auth, Menu).
- `supabase/schema.sql` tables, RLS, admin functions. Users can only read and write their own rows. Admins have no access to health tables; they use `admin_stats()` / `admin_users()`, which re-check the role in the database.
- Themes: Light, Dark, System default (follows the device via `prefers-color-scheme`); saved locally and to the profile.

## Not implemented yet (by design)

AwaConnect (only a reserved note in `schema.sql`), payments, push notifications, multi-language, account deletion (users can erase all records; deleting the auth user itself needs a server function), and automated tests. You mentioned reference images and a ZIP; I could not see them, so the design follows the AwaFlow palette from your earlier brief.

## Adding features

Add a table in a new SQL migration with RLS, add its load/save to `store` in `supabase.js`, then a component in `App.jsx` and an entry in the nav or menu. Split `App.jsx` into `src/screens/` once it grows past comfortable size.
