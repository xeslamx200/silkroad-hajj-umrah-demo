# Silk Road — للحج والعمرة · Hajj & Umrah Management Platform (Demo)

A bilingual (Arabic-first, RTL / English LTR) demonstration platform for **Silk Road Hajj & Umrah**. It combines:

- **Public website**: homepage, Umrah and Hajj package listings with search, filters and sorting, package details, a 3-package comparison, and an 8-step booking wizard.
- **Admin dashboard**: executive overview, bookings, CRM, pilgrims and travelers, packages, trips and groups with room allocation, hotels, flights, transportation, documents, payments, expenses, financial reports, employees and role permissions, notifications, settings and activity log.
- **Customer portal**: upcoming trip with countdown, booking progress, document uploads, payment history, printable booking confirmation, notifications and profile.

> **This is a demo.** All people, bookings and payments are fictional. No visas, flight tickets or hotel reservations are issued. Data lives in the browser (`localStorage`), and sign-in is a local demo mechanism, **not** production security.

---

## Quick start

Requirements: **Node.js 20+** (tested on Node 25) and npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build
npm start            # http://localhost:3000
```

No environment variables are needed. The first page load generates the demo dataset in the browser.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (Next.js + React hooks rules) |
| `npm run typecheck` | TypeScript strict check |
| `npm run check:data` | Generates the seed in Node and checks counts, referential integrity and the finance totals |

---

## Demo accounts

Password for **every** account: `Demo@123`. The login page also lists clickable shortcuts.

| Role | Email | Can access |
|---|---|---|
| Super Admin | `admin@silkroad.demo` | Everything |
| Manager | `manager@silkroad.demo` | Everything except employee management and settings |
| Sales Agent | `sales@silkroad.demo` | Bookings, customers and travelers (only their own and unassigned records), packages (view) |
| Accountant | `finance@silkroad.demo` | Payments, expenses, financial reports, activity log |
| Operations Officer | `operations@silkroad.demo` | Trips, travelers, rooms, hotels, flights, transportation |
| Document Officer | `documents@silkroad.demo` | Document review (approve and reject) |
| Customer | `customer@silkroad.demo` | Customer portal: one completed trip, plus an upcoming Ramadan VIP booking with missing and rejected documents |

Any customer in the dataset, including one created by a new website booking, can sign in to the portal with their email and `Demo@123`.

Role permissions are editable in **Admin → Employees & Roles → Permission matrix**.

---

## Demo scenario (about 10 minutes)

This exact scenario is automated and passes end to end.

1. Open the website (Arabic by default; use **English** in the header to switch).
2. **Umrah Packages** → open **Ramadan Umrah — 15 Days**.
3. **Book this package** → complete the 8 steps (2 travelers) → submit. Note the booking reference, e.g. `SR-2611-180`.
4. Sign in as `admin@silkroad.demo` → **Bookings**. The new request appears at the top with status *New request*, and a notification appears in the bell menu.
5. Open the booking. Show the **Confirmation checklist**: documents and deposit are missing, so **Confirm booking** is disabled.
6. Click the customer's name to show the CRM profile (bookings, payments, travelers, communications).
7. **Travelers** tab → review, edit, or verify travelers.
8. **Documents** tab → upload passport, photo and national ID for each traveler (any image or PDF) → **Preview** → **Approve** (or **Reject** with a reason, which the customer sees).
9. **Record payment** → the deposit is pre-filled → save. The remaining balance updates immediately.
10. **Confirm booking**. All checks are now green.
11. Use **Booking created → My account**, or sign in at `/login` → *Customers* with the customer's email. The portal shows **Confirmed**, the progress tracker, documents, the outstanding balance and a printable confirmation.
12. Sign in as `finance@silkroad.demo` → **Financial Reports**. Revenue, collected amounts and outstanding balances include the new booking and payment.

Other workflows worth showing:

- **Admin → Packages → New package** → **Save & publish**. It appears on `/umrah` or `/hajj` straight away.
- **Trips & Groups** → open a trip → **Hotels & room allocation** → **Add rooms** → **Auto-allocate by family**. Room capacity is enforced.
- **Cancel a booking**. A refund is calculated from the cancellation policy in Settings, seats are released, and travelers are removed from their trip and rooms.
- **Settings → Reset demo data** restores the original dataset.

---

## Technology

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript** (strict)
- **Tailwind CSS v4** with design tokens in `src/app/globals.css`
- **Radix UI** primitives (dialog, dropdown, tabs, tooltip, switch), styled in the shadcn/ui pattern
- **Zustand** + **Immer**, persisted to `localStorage`
- **React Hook Form** + **Zod** for validation
- **Recharts** for time-series charts, **Lucide** icons, **Sonner** toasts
- **IBM Plex Sans Arabic** for Arabic and Latin text

## Architecture

```
src/
  app/
    (site)/            Public website: home, umrah, hajj, packages/[id], compare, book/[id], services, about, contact, credits
    login/             Demo sign-in for staff and customers
    admin/             Dashboard: one folder per module; [id] routes for details
    portal/            Customer portal
  components/
    ui/                Primitives: button, form, dialog, data-table, tabs, badges, etc.
    site/ admin/ portal/   Feature components and shared dialogs
    brand/logo.tsx     Official logo variants
  lib/
    types.ts           Domain model
    business.ts        All business rules and calculations (single source of truth)
    store.ts           Workflow actions; enforces the rules and writes the audit log and notifications
    seed.ts            Deterministic, interlinked demo data
    permissions.ts     Roles and default permission matrix
    i18n/              Typed [Arabic, English] dictionary; a missing translation fails the type check
```

### Business rules (in `src/lib/business.ts` and `src/lib/store.ts`)

- One customer can have many bookings. One booking can have many travelers. One package can have many bookings, across one or more departures.
- **Totals:** price per person × travelers − discount. **Paid** counts *completed* payments minus refunds; **pending payments are never counted as collected.**
- **Confirmation** requires at least one traveler, approved required documents (passport and photo, plus national ID for Egyptian travelers), a deposit (25% by default), available seats, and passports valid 6 months past the return date. Each requirement can be switched on or off in Settings.
- **Seats:** a departure with no seats left cannot accept bookings; packages show *Almost full* at 80% occupancy (configurable).
- **Cancellation:** the refund depends on how long before departure the booking is cancelled (configurable). A refund payment is recorded, the retained fee stays as revenue, seats are released, and travelers are removed from trips and rooms.
- **Rooms:** capacity is enforced, and each traveler has exactly one room per hotel on a trip.
- **Finance reports** are computed only from recorded bookings, payments and expenses. The currency is a setting (EGP by default) and is not hard-coded.

## Brand

The supplied logo (`images/silk-road-logo.jpeg`) was trimmed of its screenshot edges only. The variants in `public/brand/` are:

- `logo-navy.png`: the original artwork.
- `logo-on-dark.png`: the navy background removed, for dark surfaces.
- `logo-on-light.png`: the wordmark set in brand navy, for white surfaces.
- `mark.png`: the fan symbol alone, used for the favicon and collapsed sidebar.

Brand colours were sampled from the logo: navy `#04113D`, sky `#19C2FE`, turquoise `#02B3BD`, blue `#0184D8`, red `#E21921`, green `#90B235`, orange `#FDA007`. Chart colours were checked with a colour-blindness validator.

## Current limitations (demo)

- Data is stored in **one browser's localStorage**. It is not shared between devices or users, and clearing browser data resets it. Uploaded images are compressed; large non-image files keep only their metadata.
- **Authentication is simulated.** Every account uses the same password, and permissions are enforced in the interface only.
- No real emails, SMS or WhatsApp messages are sent. Notifications exist only inside the app.
- There is no online payment. Payments are recorded manually by staff.
- Seeded documents are file-less records, previewed as clearly marked *SPECIMEN* mock-ups.
- Social media buttons and "Forgot password" are labelled as demo-only.

## What production needs

| Area | Requirement |
|---|---|
| Backend and database | PostgreSQL, for example Supabase, with the `lib/types.ts` model as the schema. Move `store.ts` actions into server-side API routes or server actions. |
| Authentication | Real identity (Supabase Auth or NextAuth), hashed passwords and MFA for staff, with permission checks enforced on the server. |
| Document storage | Private object storage (S3 or Supabase Storage) with signed URLs, virus scanning and retention rules for passport data. |
| Payments | An Egyptian payment gateway (e.g. Paymob or Fawry) with webhooks to mark payments completed. |
| Messaging | A transactional email provider and an SMS or WhatsApp Business API for booking, document and payment notifications. |
| Compliance | The company's licence details, official terms and cancellation policy, and a privacy policy for personal data. |
| Operations | Backups, an audit log stored on the server, monitoring and error reporting. |

## Photo credits

Photos of Makkah and Madinah come from Wikimedia Commons (CC0, CC BY and CC BY-SA). The full attribution list is at `/credits`, generated from `src/data/photo-credits.json`.
