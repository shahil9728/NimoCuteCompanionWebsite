# Nimo — AI Desk & Dashboard Companion (Landing Page)

A calm, product-first landing page for **Nimo**, an emotionally intelligent cat-eared AI companion robot for your desk and your car dashboard. Optimised for one conversion: **Join the Waitlist**. The visual rules (palette, type, components) are in [`DESIGN.md`](./DESIGN.md).

Built as a lightweight **Vite + TypeScript** static site — no framework runtime, fast to build, trivial to deploy on Render.

---

## ✨ Features

- Split hero (real desk photo) with an **inline, above‑the‑fold waitlist form**
- Frictionless waitlist everywhere: hero form, sticky nav CTA, slide‑in bar, and a climax section — all email‑only with inline success
- Light on purpose: native scrolling, one IntersectionObserver fade-in, no blur or endless loops. GSAP loads on demand only for the playground
- Interactive **playground Nimo** (`src/nimo/`) — an SVG Nimo you can pet, boop, flick, hug and tickle (mouse or touch). He has a mood that changes over time, falls asleep when ignored, remembers past visits, and has 5 tricks to find that unlock an "Adopt Nimo" button
- Sections: Hero · What is Nimo · Little moments (desk, bedside, car, backpack) · Playground · He grows with you · Features · How it works · Before/After · Guides · FAQ · Waitlist · Footer (with a rolling Nimo)
- SEO: canonical `https://www.heynimo.in/`, meta + Open Graph + Twitter with a **self-hosted** `og-nimo-desk-companion.jpg`, JSON‑LD graph (Organization, WebSite, WebPage, ImageObject, Product, FAQPage), image sitemap, crawler-friendly `robots.txt`, real `/privacy` + `/terms` pages, and a true 404 page. See [`SEO.md`](./SEO.md).
- Analytics: **Google Analytics 4** (`G-3C9Z4YQVRT`) + **Google Tag** (`GT-WF4ZWBSR`) via `gtag.js`, with custom events, plus **Microsoft Clarity** heatmaps and session replays
- Accessibility: semantic HTML, ARIA, focus states, full `prefers-reduced-motion` support

---

## 🧱 Tech stack

| | |
|---|---|
| Build | Vite 5 |
| Language | TypeScript (bundled with esbuild — no blocking type‑check) |
| Animation | CSS + one IntersectionObserver; GSAP (CDN, loaded on demand) for the playground only |
| Data | Supabase (`@supabase/supabase-js`) |
| Analytics | Google `gtag.js` (GA4 + Google Tag) |
| Hosting | Render.com static site |

> Imagery lives in `public/images/` as plain WebP files with descriptive names, explicit sizes and alt text. Fonts (Inter, Quicksand) are self-hosted in `public/fonts/`. Logo masters are in `public/brand/`.

---

## 📁 Project structure

```
.
├── index.html            # markup + <head> (SEO, JSON-LD)
├── 404.html              # real 404 page (Render serves it with a 404 status)
├── <slug>.html           # 11 SEO content pages, e.g. a-day-with-nimo.html (see SEO.md §3)
├── privacy.html          # /privacy (extensionless copy made after the build)
├── terms.html            # /terms (same)
├── partials/             # nav, footer, guide cards, dialogs, analytics.html (the tracking tags)
├── SEO.md                # what's implemented + owner checklist
├── DESIGN.md             # palette, type, components and motion rules
├── email/welcome.html    # the welcome email (source of truth)
├── apps-script/Code.gs   # generated from email/welcome.html; pasted into Google Apps Script
├── public/
│   ├── favicon.svg / favicon.ico / apple-touch-icon.png / icon-*.png
│   ├── site.webmanifest
│   ├── og-nimo-desk-companion.jpg  # social share image (1200x630)
│   ├── brand/            # logo masters: nimo-logo(-white).svg, nimo-icon.svg
│   ├── email/            # images the welcome email loads (keep these filenames)
│   ├── images/           # product photos (WebP)
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── main.ts           # all interactions (imports styles + lib modules)
│   ├── page.ts           # content pages: nav, waitlist, sticky bar, dialogs (no GSAP)
│   ├── vite-env.d.ts
│   ├── styles/
│   │   └── main.css      # design system (imagery now lives in public/images)
│   └── lib/
│       ├── analytics.ts  # gtag event helpers (track.*)
│       └── supabase.ts   # Supabase client + joinWaitlist()
├── render.yaml           # Render Blueprint (static site)
├── .env.example
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 🚀 Local development

```bash
npm install
cp .env.example .env       # then paste your Supabase anon key
npm run dev                # http://localhost:5173
npm run build              # outputs ./dist
npm run preview            # serve the production build
```

---

## 🔑 Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | no | `https://ymzdchbgtkoiokgoqkdc.supabase.co` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | **yes** (to persist) | — | Supabase → Project Settings → API → **anon public** |
| `VITE_WAITLIST_TABLE` | no | `waitlist` | Destination table name |
| `VITE_WEB3FORMS_KEY` | no | — | Emails you on each signup. Free key at [web3forms.com](https://web3forms.com) |
| `VITE_WAITLIST_COUNT_OFFSET` | no | `696` | Added to the real signup count shown on the page. Set to `0` once the real list is big enough |
| `VITE_WELCOME_ENDPOINT` | no | — | The Apps Script web app URL (ends in `/exec`) that sends the welcome email. Empty = no welcome email |
| `VITE_WELCOME_TOKEN` | with the endpoint | — | Must equal `SHARED_TOKEN` in `scripts/build-apps-script.mjs`. Public by design (it ships in the JS bundle) |

Until the anon key is set, the form still works — emails are cached in `localStorage` and the success state shows. Once the key is present, submissions are written to Supabase.

---

## 🗄️ Supabase setup

1. Open your project → **SQL Editor** → run:

```sql
-- Waitlist table + anonymous-insert policy
create extension if not exists "pgcrypto";

create table if not exists public.waitlist (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  source     text default 'website',
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

-- Anonymous visitors may INSERT (join) but cannot read the list.
create policy "anon can join waitlist"
  on public.waitlist
  for insert
  to anon
  with check (true);
```

2. Copy your **anon public** key (Project Settings → API) into `VITE_SUPABASE_ANON_KEY` (locally in `.env`, and in Render → Environment).

That's all the client needs — RLS lets anonymous users insert only, so nobody can read other people's emails from the browser. View signups in the Supabase Table Editor.

---

## 🔢 Live waitlist count

The "N friends" numbers on the page (`[data-waitlist-count]`) show `VITE_WAITLIST_COUNT_OFFSET` + the real number of rows in `waitlist`, and go up by one when someone joins. RLS blocks reading rows, so the count comes from a small function: run [`supabase/waitlist_count.sql`](./supabase/waitlist_count.sql) once in the Supabase SQL Editor. Until then the page shows the offset alone.

## 📬 Email alerts on new signups

Every waitlist submission is stored in Supabase **and** emailed to the owner (`shahilverma91383@gmail.com`) via [Web3Forms](https://web3forms.com) — a free relay that works from a static site with no backend. The email notes whether the person is a **new** signup or **already on the list**, plus where on the site they joined. If the Supabase write ever fails, the email still goes out so no lead is lost.

**Activate it (one step):**
1. Go to [web3forms.com](https://web3forms.com), enter `shahilverma91383@gmail.com`, and copy the **access key** they email you.
2. Set `VITE_WEB3FORMS_KEY` in `.env` (local) and in **Render → Environment**, then redeploy.

The access key is safe to expose in the client (it only ever sends to your address). Until it's set, signups still work and are stored in Supabase — you just won't get the email.

## 💌 Welcome email to new signups

**Live since 15 Nov 2026.** Every *new* address that joins gets a "You're on the Nimo waitlist 🐾" email
from **nimo.cutu@gmail.com** (re-joining with the same address does not send a second one).

How it works:
- After a successful join, `src/lib/welcome.ts` POSTs the address and `VITE_WELCOME_TOKEN` to
  `VITE_WELCOME_ENDPOINT`, a Google Apps Script web app running as nimo.cutu@gmail.com. Sending from
  that account (Google's own DKIM) is what keeps it out of spam; a third-party sender cannot send
  "from" a gmail.com address.
- The script checks the token, skips an address it mailed in the last 6 hours, and stops at
  **80 emails a day** (consumer Gmail allows about 100). Past that, signups still save; they just
  don't get the welcome. Move to a real email service before daily signups get near that.
- If `VITE_WELCOME_ENDPOINT` is empty at build time, the sending code is left out of the bundle
  entirely and nothing is sent.
- Check the deployment is alive: open the `/exec` URL in a browser; it answers
  `{"ok":true,"quotaRemaining":…}`.

**Change the email:**
1. Edit `email/welcome.html` (email-safe HTML: tables and inline styles; images from
   `https://www.heynimo.in/email/…` as JPEG/PNG, not WebP or SVG). The plain-text version lives in
   `scripts/build-apps-script.mjs`.
2. `npm run email:script` regenerates `apps-script/Code.gs`.
3. Paste it over the code in the Apps Script project and save. Run `sendTestEmail` to get a
   "[TEST]" copy.
4. **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy.** This keeps the same
   `/exec` URL. ("New deployment" would create a new URL, which then has to go into Render.)

If you ever change the token, update it in both `scripts/build-apps-script.mjs` and Render's
`VITE_WELCOME_TOKEN`, then redeploy both. Keep the image filenames in `public/email/`: sent emails
keep loading them for as long as people keep the email.

---

## 💬 Feedback button

The floating **Feedback** button sends the message straight to the owner's inbox through the same Web3Forms key as the signup alerts, and stores a backup row in the Supabase `feedback` table (run [`supabase/feedback.sql`](./supabase/feedback.sql) once). The visitor never leaves the page or opens an email app.

## 📈 Google Analytics / Tag

`gtag.js` is bootstrapped in **`partials/analytics.html`**, the only copy of the tracking tags. `index.html`, `404.html`, `privacy.html` and `terms.html` include it directly, and every content page gets it through `partials/page-head.html`, so a new page copied from an existing one is tracked automatically. It's configured for both IDs:

- `G-3C9Z4YQVRT` — GA4 Measurement ID
- `GT-WF4ZWBSR` — Google Tag

It stays off on `localhost`, `127.x`, `[::1]`, `*.local` and private LAN addresses (`192.168.x`, `10.x`, `172.16–31.x`), so nothing reaches GA while you work on the site; `window.gtag` is then undefined and every helper is a no-op.

`gtag()` calls queue in `dataLayer` straight away, but `gtag.js` itself (~180 KB) is only fetched once the page's `load` event fires, so it never competes with the hero image and fonts on a slow phone. The trade-off: a visitor who leaves before the page finishes loading isn't counted.

**Microsoft Clarity** (heatmaps and session replays, project `zklkjhe3af`) is set up in the same file, with the same localhost/LAN guard and the same load-after-`load` rule. Clarity masks form inputs by default, so typed emails never appear in replays. It's disclosed in the privacy policy (sections 1, 3 and 4).

To change IDs, edit `partials/analytics.html` and rebuild. All helpers live in `src/lib/analytics.ts`; page-wide listeners (sections, link clicks, menus) in `src/lib/insights.ts`.

| Event | Parameters | Fires when |
|---|---|---|
| `watch_the_film_cta_click` | `location` (`hero`) | "Watch the film" is clicked (also still sends `cta_click`) |
| `waitlist_form_start` | `location` | first keystroke or autofill in a waitlist email box (focus and taps don't count; the exit prompt and Join buttons focus the box by code) |
| `waitlist_click` | `location` | a Join button or a waitlist submit is pressed |
| `waitlist_form_error` | `location`, `reason` (`empty`, `invalid_email`, `submit_failed`) | a join attempt fails |
| `form_submit` | `form`, `location` | a join succeeds (new or already on the list) |
| `generate_lead` | `lead_source` | a **new** address joins — GA4's recommended lead event |
| `section_view` | `section` (section id/label, or `h2: <heading>` on content pages) | a section's top passes 60% of the screen, once per page view |
| `scroll_depth` | `percent` (25/50/75/100) | scroll milestones |
| `faq_open` | `question` | a visitor opens an FAQ |
| `emotion_select` | `emotion` | a mood chip is picked in the playground |
| `nimo_play` | `gesture` | first use of each playground gesture per page view |
| `nimo_milestone` | `name` (`love`, `furious`, `all_tricks`, `cta_shown`) | playground milestones |
| `nav_menu_open` | `menu` (Guides, Compare) | a nav dropdown opens |
| `nav_click` | `area` (nav, nav_menu, mobile_menu, footer), `label`, `destination` | an internal link in the nav or footer |
| `content_click` | `area` (guide_card, article, page), `destination` | an internal link in the page body |
| `social_click` | `network` (x, instagram), `area` | a social icon/link |
| `sticky_bar` | `action` (`shown` once per page, `dismiss`) | the bottom waitlist bar |
| `exit_prompt` | `action`, `trigger` | the "leaving already?" dialog |
| `survey_answer` / `survey_complete` | `question`, `answer` / `answered` | the post-signup survey |
| `share` | `method` | WhatsApp / copy link after joining |
| `cta_click` / `button_click` | `cta` / `label` | other buttons (feedback sent/failed, playground adopt). The "Watch the film" dialog has its own waitlist form, so its joins arrive as the waitlist events with `location` `film` |

User property: `waitlist_member = yes` once this browser has joined (set on join and on every later visit).

**One-time setup in GA4 (Admin):**
1. *Custom definitions* → create event-scoped dimensions for `location`, `section`, `question`, `colorway`, `emotion`, `area`, `destination`, `network`, `menu`, `reason`, `lead_source`, and a user-scoped one for `waitlist_member`. Without these the parameters are collected but not shown in reports.
2. *Events* → mark `generate_lead` (and `watch_the_film_cta_click` if you want it) as **key events**.
3. Google Ads → *Goals → Conversions → Import → Google Analytics 4* → pick `generate_lead`, so ads optimise for real sign-ups.

Renamed in October 2026: `button_click` labels `faq:…`, `colorway:…`, `emotion:…` and `guide:…` became `faq_open`, `colorway_select`, `emotion_select` and `content_click`.

---

## ☁️ Deploy to Render

**Option A — Blueprint (recommended):** push this repo, then in Render click **New + → Blueprint** and select it. `render.yaml` provisions a static site with:

- Build: `npm install && npm run build`
- Publish dir: `./dist`

After the first deploy, add `VITE_SUPABASE_ANON_KEY` under the service's **Environment** tab and redeploy.

**Option B — Manual static site:** New + → **Static Site** → connect this repo →
Build Command `npm install && npm run build`, Publish Directory `dist`, add the env vars.

> **Live domain:** `https://www.heynimo.in` (apex `heynimo.in` 301s to `www`). Canonical, `og:url`, `sitemap.xml`, `robots.txt` and JSON‑LD all point there. If the domain ever changes again, update those five places.

---

## 📝 Notes

- Testimonials and the "642 friends" count are placeholders — swap in real ones before a serious launch. They carry no Review schema, deliberately, so no fabricated ratings reach Google.
- The OG/social image is self‑hosted at `/og-nimo-desk-companion.jpg`.
- Want a full **React + React‑Three‑Fiber** version with a real interactive 3D Nimo? That path is available on request.
