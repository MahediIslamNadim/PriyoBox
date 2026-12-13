# PriyoBox — Free Surprise Website Maker (with Supabase)

A full-stack React + Vite + Tailwind + Supabase web application inspired by Meow Webpages, where anyone can create, customize, and share interactive Birthday, Anniversary, Apology, and Friendship surprise websites with zero sign-up.

## 1. Setup Supabase First
1. Create a free project at https://supabase.com
2. Open **SQL Editor** in your Supabase Dashboard and run the contents of `supabase/schema.sql`.
   - This creates the `pages` table, public RLS policies, and the `card-media` storage bucket.
3. Go to **Project Settings -> API** and copy your `Project URL` and `anon public` key.

## 2. Test Locally on Your Computer
```bash
cp .env.example .env
# Paste your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY inside .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser!

## 3. Push to GitHub & Deploy to Netlify
1. Push this folder to a GitHub repository.
2. Connect the repo in Netlify (Build command: `npm run build`, Publish directory: `dist`).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify **Environment Variables**.
