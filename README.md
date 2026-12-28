# PriyoBox v3.0 — Digital Gift Box SaaS

A production-ready, white-labelable React + Vite + Tailwind + Supabase micro-SaaS platform for creating and sharing interactive digital gift boxes (Birthday, Eid Salami, Pohela Boishakh, Graduation, Apology, Anniversary & Custom) with manual **bKash & Nagad** billing, Single Box Passes, Pro plans, and B2B Gift Shop QR print sheets.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Lucide Icons |
| **Backend & Auth** | Supabase (PostgreSQL, Row Level Security, `SECURITY DEFINER` RPCs, Storage, Edge Functions) |
| **QR & Effects** | `qrcode.react`, `canvas-confetti` |
| **Hosting & Security** | Netlify (`netlify.toml` with CSP, HSTS, X-Frame-Options, SPA routing) |

## Key SaaS Capabilities

- **Server-Side Privacy:** Secret PIN & Scheduled Midnight Lock are enforced via Supabase `SECURITY DEFINER` RPCs (`get_page_public_meta`, `unlock_surprise_page`) so card contents never leak before unlock.
- **Free Trial Credit System & 4-Tier Manual Billing (bKash & Nagad):**
  - **Free Trial (৳0):** 3 lifetime card credits per Free account, 12-hour link validity, up to 3 photos.
  - **Event Pass (৳79 one-time):** +1 Pro Event Credit (365-day validity, all Pro studio features).
  - **Pro Monthly (৳199 / 30 days):** Unlimited Pro cards, custom MP3 BGM, voice/video, midnight lock, envelopes & 4-Up A4 QR sheets.
  - **Pro Yearly (৳499 / year):** Full 1-year unlimited Pro & Gift Shop partner access.
  - Instant **Promo/Gift Code Redemption** & downloadable payment receipts.
- **Creator Studio:** Auto-saved drafts, Edit Live Published Boxes (keeping the same `/b/<slug>` link & QR), Duplicate Box, up to 10 Polaroid photos, Custom MP3 BGM, Voice/Video, "Open When..." Envelopes, Zero Watermark mode, and Thank-You Inbox with open tracking.
- **B2B / Gift Shop Ready:** Custom Partner Brand header on single QR Gift Tags and cut-ready **4-Up A4 Printable QR Sheets (PNG)**.
- **White-Label Ready:** Rebrand name, tagline, support links, pricing, and bKash/Nagad numbers in one file (`src/config/brand.js`) or `.env`.
- **Admin SaaS Console (`/admin`):** Revenue metrics, manual bKash/Nagad approval, box credit grants, abuse report moderation (box suspend/dismiss), promo code generator, and CSV exports.

## Project Structure

```text
PriyoBox/
├── public/                 # Static public assets
├── src/
│   ├── components/         # UI, studio, admin, and gift box components
│   ├── config/             # White-label brand configuration
│   ├── data/               # Templates and static presets
│   ├── lib/                # Supabase client and helpers
│   ├── App.jsx             # Root application and routing
│   └── main.jsx            # Entry point
├── supabase/
│   ├── functions/          # Edge functions (e.g., cleanup-expired)
│   └── schema*.sql         # Ordered PostgreSQL & RLS migration scripts
├── .env.example            # Environment variable template
├── netlify.toml            # Production build, redirects & security headers
└── package.json            # Dependencies and Vite scripts
```

## 1. Setup Supabase Database (Run in Order)

Open **Supabase Dashboard → SQL Editor** and run each script sequentially:

1. `supabase/schema.sql`
2. `supabase/schema_phase1_security.sql`
3. `supabase/schema_v2.sql`
4. `supabase/schema_v3_saas.sql`
5. `supabase/schema_v4_trial_credits.sql`
6. `supabase/schema_v6_signature.sql`

> **Storage Bucket:** Ensure a public Storage bucket named `card-media` exists in Supabase Storage before running `schema_v3_saas.sql` (which automatically hardens its 70 MB limit and safe MIME whitelist).

> **Google OAuth (Optional):** Enable the Google provider under **Supabase → Authentication → Providers** for one-click sign-in.

> **Cleanup Edge Function (Optional):**
> ```bash
> supabase secrets set CRON_SECRET=your-strong-secret
> supabase functions deploy cleanup-expired
> ```
> Trigger on a schedule with header `x-cron-secret: your-strong-secret`.

## 2. Local Development

```bash
cp .env.example .env
# Fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_BKASH_NUMBER, VITE_NAGAD_NUMBER
npm install
npm run dev
```

## 3. Production Build & Deploy (Netlify)

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Security & Routing:** Security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`) and SPA `/b/:slug` redirects are pre-configured in `netlify.toml`.
- **Environment Variables:** Configure all variables from `.env.example` in your Netlify Site Environment Variables.

## License

This project is licensed under the [MIT License](LICENSE).
