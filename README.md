# GreenBasket — Frontend

Customer storefront and role-based dashboards for GreenBasket, a grocery delivery platform. Shoppers browse fresh
products from local stores, fill their basket, pay with SSLCommerz and track each order across stores.

## Features

- **Storefront**: hero slider, featured products, special offers, categories, product search with filters, sort and
  pagination, product details (login required), special offers and a floating AI grocery assistant.
- **Auth**: email/password plus Google sign-in through Better Auth, forgot/reset password, role selection during
  registration and a reload-safe role guard for dashboards.
- **Customer**: overview with 5 stats, cart grouped by store, checkout with delivery form, SSLCommerz redirect, verified
  payment result page, order history with detail dialog and pending-order cancel, profile editing.
- **Store manager**: application status screen, store setup/resubmission, overview with 8 KPIs and Recharts charts, store
  editing, product management (add with image upload, edit, delete), store order status updates and profile.
- **Admin**: overview with 8 KPIs and charts, manager approval and account activation, store approval, transaction list
  with filters and search, profile.
- **AI Grocery Assistant**: streaming Server-Sent Events chat with quick prompts, Markdown replies, product suggestion
  cards with add-to-cart, stop/retry controls and rate-limit countdown. The Gemini API key stays on the server.
- **Design**: light and dark themes with system option, full responsive layout, reduced-motion support, skeleton loaders,
  empty states, custom 404 and error pages.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · TanStack Query · Better Auth client ·
React Hook Form + Zod · Motion · Embla Carousel · Recharts · react-markdown · sonner

## Getting started

The frontend needs the GreenBasket backend running (default `http://localhost:5000`).

```bash
npm install
cp .env.example .env.local   # then set the values for your machine
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Example | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Public frontend origin. Used by the Better Auth client. |
| `NEXT_PUBLIC_API_BASE_URL` | `/api/v1` | Relative API base. Requests stay same-origin. |
| `INTERNAL_API_URL` | `http://localhost:5000` | Backend origin. Server-side rewrite target for `/api/auth/*` and `/api/v1/*`; not exposed to the browser. |
| `NEXT_PUBLIC_APP_NAME` | `GreenBasket` | App display name. |

Secrets (MongoDB, Better Auth, Google OAuth, Cloudinary, SSLCommerz, Gemini, Resend) belong to the backend only and are
never set in this project.

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the development server. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npx tsc --noEmit` | Type check. |

## API proxy

`next.config.ts` rewrites `/api/auth/*` and `/api/v1/*` to `INTERNAL_API_URL`. The browser only calls the frontend
origin, so Better Auth cookies are first-party and sessions survive reloads.

## Deploying to Vercel

Deploy the backend and the frontend as two separate Vercel projects.

1. Backend project: set the backend env vars, including `CLIENT_URL` and `BETTER_AUTH_URL` pointing at the production
   frontend URL. Register the backend's Google OAuth redirect URI (for example
   `https://<frontend-domain>/api/auth/callback/google`) in the Google Cloud console. The local redirect URI is
   `http://localhost:3000/api/auth/callback/google`.
2. Frontend project: set
   - `NEXT_PUBLIC_APP_URL=https://<frontend-domain>`
   - `NEXT_PUBLIC_API_BASE_URL=/api/v1`
   - `INTERNAL_API_URL=https://<backend-domain>`
   - `NEXT_PUBLIC_APP_NAME=GreenBasket`
3. Make sure the backend SSLCommerz `success_url`, `fail_url`, `cancel_url` and `ipn_url` point to the backend domain,
   and the backend `CLIENT_URL` points to the frontend so payment callbacks land on `/payment/result`.
4. Deploy the frontend. If the AI stream feels buffered behind a proxy, set `NEXT_PUBLIC_AI_STREAM_URL` to the backend
   origin plus `/api/v1/ai/stream` (optional).
