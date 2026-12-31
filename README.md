# Zaika Restaurant — Order System

Full-stack restaurant ordering system: customer table se order karta hai, order
kitchen screen par live aata hai, status customer ko live nazar aata hai, aur
admin ko sale report milti hai. **Showcase project by Hammad Ahmad** (full stack
developer, Pakistan) — portfolio/Fiverr demo ke liye banaya gaya.

## Screens

| Screen | Route | Kya hai |
|---|---|---|
| Customer Menu | `/` | Categories, search, cart, table number, live order tracking |
| Kitchen Screen | `/kitchen` | Live orders (3s polling), naye order par awaz + highlight, status buttons |
| Admin Dashboard | `/admin` | Aaj ki sale, 7 din ka graph, top dishes, menu CRUD, orders history |
| Staff Login | `/login` | Demo: `admin` / `admin123` |

## Backend architecture

- **Next.js App Router + REST API routes** (`app/api/*`) — har feature ek saaf
  endpoint: `GET/POST/PATCH/DELETE /api/menu`, `POST/GET /api/orders`,
  `GET/PATCH /api/orders/[id]`, `POST /api/auth/login|logout`,
  `GET /api/admin/stats`.
- **Server-side pricing** — order ki price client se kabhi nahi li jati; server
  menu (database) se price uthata hai, is liye price tampering mumkin nahi.
- **Auth** — scrypt password hashing, HMAC-signed httpOnly session cookie,
  protected routes par 401. Password plain text mein kahin store nahi hota.
- **Validation** — har input server par check hota hai (qty limits, table
  number lazmi, status flow enum, lambai caps).
- **Data layer** — repository pattern (`lib/store.ts`). Demo mode in-memory
  seeded store chalata hai taake showcase baghair setup ke chale; production
  mein Neon Postgres schema (`db/schema.sql`) par wohi function signatures
  SQL queries se badal jate hain, UI/API nahi badalta.
- **Order snapshot** — order items mein naam/price ki copy save hoti hai, menu
  badalne se purane orders ki history nahi bigadti.
- **Realtime** — kitchen aur customer status 3 second polling se live hain
  (scale par WebSocket/SSE par ja sakta hai, API waisa hi rahega).

## Chalana

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

Environment (production): `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET`,
`DATABASE_URL` (Neon).

## Demo flow (2 minute)

1. `/` par dish add karein → table number likh kar order bhejein.
2. `/kitchen` login karke dekhein — order live aaya hoga; "Banana Shuru" →
   "Tayyar" dabayein.
3. Customer page par status khud badalta nazar aayega.
4. `/admin` mein sale, graph aur orders history mein naya order shamil hoga.
