# GreenBasket — Frontend

**Fresh groceries, delivered simply.** A role-based grocery delivery web application built with Next.js, React, and TypeScript.

🌐 **Live Demo:** [https://greenbasket-ai.vercel.app](https://greenbasket-ai.vercel.app)

## Project Links

| | |
| :--- | :--- |
| **Developer** | [Rahat](https://rahatbytes.vercel.app/) |
| **Portfolio** | [rahatbytes.vercel.app](https://rahatbytes.vercel.app/) |
| **GitHub** | [@rahatBytes](https://github.com/rahatBytes) |
| **Frontend Repository** | [rahatBytes/greenbasket-frontend](https://github.com/rahatBytes/greenbasket-frontend) |
| **Backend Repository** | [rahatBytes/greenbasket-server](https://github.com/rahatBytes/greenbasket-server) |
| **Backend API** | [greenbasket-server-api.vercel.app](https://greenbasket-server-api.vercel.app) |

## Purpose

GreenBasket Frontend is the customer storefront and role-based dashboard for **GreenBasket**, a grocery delivery platform for local stores. Customers browse fresh products from nearby stores, manage their cart, pay securely with SSLCommerz, track orders, and get help from an AI grocery assistant. Store managers use the same app to set up their store, manage products, and process orders, while admins approve managers and stores and monitor transactions from dedicated dashboards.

## Key Features

### Storefront
- Hero slider, featured products, special offers, categories, and fresh-deal sections.
- Shop page with live search, category and price filters, sorting, and pagination.
- Product details page (login required) with pricing, unit, stock, and offer information.
- Responsive navigation, light/dark/system theme, and polished micro-interactions.

### Authentication
- Email/password registration and login through Better Auth.
- Google sign-in with role selection during registration.
- Forgot/reset password flow and session persistence across reloads.
- Reload-safe role guard protecting dashboard routes.

### Customer Dashboard
- Overview with 5 summary stats and recent activity.
- Cart grouped by store and checkout with delivery details.
- SSLCommerz payment redirect and verified payment result page.
- Order history with details dialog and pending-order cancellation.
- Profile management with photo upload.

### Store Manager Dashboard
- Store application status, store setup, and re-submission flow.
- Overview with 8 KPIs and Recharts visualisations.
- Store editing with cover image upload.
- Product management: add, edit, delete, and image upload.
- Store order management with status updates.

### Admin Dashboard
- Overview with 8 KPIs and charts.
- Manager approval and account activation controls.
- Store approval workflow.
- Transaction list with filters and search.
- Admin profile management.

### AI Grocery Assistant
- Streaming chat responses over Server-Sent Events (SSE).
- Role-aware, multilingual replies (Bangla, English, Banglish) with greetings.
- Quick prompts, Markdown rendering, product suggestion cards, and add-to-cart actions from chat.
- Budget-aware product recommendations and an in-chat login prompt for guests.
- Stop/retry controls, rate-limit countdown, and cart refresh after AI actions.
- Gemini API key stays safely on the server.

### UX & Accessibility
- Light, dark, and system themes with reduced-motion support.
- Skeleton loaders, empty states, custom 404 and error pages, and accessible UI primitives.

## Tech Stack & npm Packages

**Core stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui

### Dependencies

| Package | Purpose |
| :--- | :--- |
| `next` | React framework (App Router, SSR, rewrites, image optimisation) |
| `react`, `react-dom` | UI runtime |
| `better-auth` | Authentication client for email/password and Google sign-in |
| `@tanstack/react-query` | Server-state fetching, caching, and mutations |
| `axios` | HTTP client with credentials for API requests |
| `react-hook-form` | Form state management |
| `@hookform/resolvers`, `zod` | Schema validation for forms and API payloads |
| `radix-ui` | Accessible UI primitives |
| `shadcn` | UI component workflow and helpers |
| `class-variance-authority`, `cn` | Variant-based styling utilities |
| `lucide-react` | Icon library |
| `motion` | Animations and transitions |
| `embla-carousel`, `embla-carousel-react`, `embla-carousel-autoplay` | Hero and product carousels |
| `recharts` | Dashboard charts |
| `react-markdown`, `remark-gfm` | Markdown rendering in AI chat replies |
| `sonner` | Toast notifications |
| `tw-animate-css` | Tailwind animation utilities |

### Dev Dependencies

| Package | Purpose |
| :--- | :--- |
| `typescript`, `@types/node`, `@types/react`, `@types/react-dom` | TypeScript and type definitions |
| `tailwindcss`, `@tailwindcss/turbopack` | Tailwind CSS v4 and Turbopack integration |
| `eslint`, `eslint-config-next` | Linting |
| `babel-plugin-react-compiler` | React Compiler support |

## Folder Structure

```text
greenbasket-frontend/
├── public/                        # Static assets
├── src/
│   ├── app/
│   │   ├── (auth)/                # Login, register, forgot/reset password
│   │   ├── (public)/              # Home, shop, product details
│   │   ├── dashboard/
│   │   │   ├── admin/             # Overview, managers, stores, transactions, profile
│   │   │   ├── customer/          # Overview, cart, checkout, orders, profile
│   │   │   └── manager/           # Overview, store setup, my store, add product, orders, profile
│   │   ├── payment/result/        # SSLCommerz payment result page
│   │   ├── error.tsx              # Route error boundary
│   │   ├── not-found.tsx          # Custom 404 page
│   │   ├── loading.tsx            # Global loading state
│   │   ├── globals.css            # Tailwind theme and global styles
│   │   └── layout.tsx             # Root layout and providers
│   ├── components/
│   │   ├── ai/                    # Chat launcher, panel, messages, composer, product cards
│   │   ├── auth/                  # Login/register/reset forms, Google button, role guard
│   │   ├── common/                # Navbar, footer, product card, pagination, theme toggle, etc.
│   │   ├── dashboard/             # Dashboard shell, stat cards, charts, profile form
│   │   ├── home/                  # Hero, featured products, offers, additional sections
│   │   ├── manager/               # Product editing dialog
│   │   ├── payment/               # Payment result UI
│   │   ├── shop/                  # Shop client, filters, grid, product details, add-to-cart
│   │   └── ui/                    # shadcn/Radix UI primitives
│   ├── hooks/                     # useAuth, useCartCount
│   ├── lib/                       # authClient, axiosInstance, helpers, constants, query keys
│   ├── providers/                 # Auth, Query, and Theme providers
│   └── types/                     # Shared API types
├── .env.example                   # Environment variable template
├── components.json                # shadcn configuration
├── eslint.config.mjs              # ESLint configuration
├── next.config.ts                 # API rewrites, images, Turbopack rules
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- GreenBasket backend running locally (`http://localhost:5000`) or a deployed backend URL

### Installation

```bash
git clone https://github.com/rahatBytes/greenbasket-frontend.git
cd greenbasket-frontend
npm install
cp .env.example .env.local
# Update .env.local for your environment
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Local example | Production | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://greenbasket-ai.vercel.app` | Public frontend origin used by the Better Auth client |
| `NEXT_PUBLIC_API_BASE_URL` | `/api/v1` | `/api/v1` | Relative API base; browser requests stay same-origin |
| `INTERNAL_API_URL` | `http://localhost:5000` | `https://greenbasket-server-api.vercel.app` | Backend origin used by server-side Next.js rewrites; never exposed to the browser |
| `NEXT_PUBLIC_APP_NAME` | `GreenBasket` | `GreenBasket` | Application display name |

> **Note:** Secrets (MongoDB, Better Auth, Google OAuth, Cloudinary, SSLCommerz, Gemini, Resend) belong to the backend only and must never be set in this project.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type check the project |

## Architecture Notes

- **Same-origin API proxy:** `next.config.ts` rewrites `/api/auth/*` and `/api/v1/*` to `INTERNAL_API_URL`. The browser only calls the frontend origin, so Better Auth cookies are first-party and sessions survive reloads.
- **AI streaming:** The chat panel consumes the backend SSE endpoint (`/api/v1/ai/stream`), renders streamed deltas and suggested products, and supports adding suggested items to the cart.
- **Role isolation:** Customer, manager, and admin dashboard areas are separated by route guards backed by backend role checks.

## Deployment on Vercel

Deploy the backend and frontend as two separate Vercel projects.

1. Deploy `greenbasket-server` first. Point its `CLIENT_URL` and `BETTER_AUTH_URL` to the frontend origin, and register `https://greenbasket-ai.vercel.app/api/auth/callback/google` (plus `http://localhost:3000/api/auth/callback/google` for local development) in Google Cloud Console.
2. Deploy this repository as the `greenbasket-frontend` project with these Production environment variables:
   - `NEXT_PUBLIC_APP_URL=https://greenbasket-ai.vercel.app`
   - `NEXT_PUBLIC_API_BASE_URL=/api/v1`
   - `INTERNAL_API_URL=https://greenbasket-server-api.vercel.app`
   - `NEXT_PUBLIC_APP_NAME=GreenBasket`
3. Ensure the backend is publicly reachable at `INTERNAL_API_URL`, and that SSLCommerz success/fail/cancel/IPN URLs and `CLIENT_URL` point to the correct backend/frontend origins.
4. Redeploy the frontend whenever `NEXT_PUBLIC_*` variables change, because they are inlined at build time.

## Author & Links

- **Portfolio:** [https://rahatbytes.vercel.app/](https://rahatbytes.vercel.app/)
- **GitHub:** [https://github.com/rahatBytes](https://github.com/rahatBytes)
- **Frontend Repository:** [https://github.com/rahatBytes/greenbasket-frontend](https://github.com/rahatBytes/greenbasket-frontend)
- **Backend Repository:** [https://github.com/rahatBytes/greenbasket-server](https://github.com/rahatBytes/greenbasket-server)
- **Live Application:** [https://greenbasket-ai.vercel.app](https://greenbasket-ai.vercel.app)
