# CommerceCore — System Design Document

**Date:** 2026-12-03  
**Project:** CommerceCore — Reliable Order & Inventory Management System  
**Stack:** PERN (PostgreSQL, Prisma ORM, Express.js, React.js, Node.js)  
**Repository:** `https://github.com/gyanaranjan-das/CommerceCore.git`

---

## 1. Intent & Why

Small and medium-sized e-commerce businesses often manage products in spreadsheets, track orders manually, and update stock independently—leading to overselling, stock discrepancies, lost order history, and zero visibility into operational performance.

CommerceCore solves this by acting as the **operational backbone** of an online business: a centralized, internal management platform unifying product catalog, auditable inventory ledger, transactional order processing, customer management, role-based access control (RBAC), real-time alerts, and business analytics.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Transactional reliability:** Order creation, stock deduction, inventory ledger entries, and order item snapshots execute atomically inside PostgreSQL transactions (`prisma.$transaction`).
- **Concurrency safety:** Prevent overselling under simultaneous order requests using atomic conditional updates (`stock >= quantity`) and row-level locking where needed.
- **Auditable inventory ledger:** Every stock change (sale, restock, manual adjustment, order cancellation/return) creates an immutable `InventoryTransaction` record with `previousStock`, `newStock`, `reason`, `referenceId`, and `performedBy`.
- **Historical accuracy:** `OrderItems` store snapshots of `productName`, `sku`, `variantLabel`, and `unitPrice` at purchase time so historical orders remain accurate if product prices or names change later.
- **Backend-enforced RBAC:** `Admin`, `Manager`, and `Staff` roles with granular `Permissions` enforced by Express middleware, not just frontend route guards.
- **Idempotency:** Support `Idempotency-Key` headers on order creation and stock adjustments to prevent duplicate operations on retries.
- **Real-time operational visibility:** Socket.IO events for new orders, cancellations, low-stock alerts, and out-of-stock alerts, plus Recharts analytics on the dashboard.
- **Developer & deployment readiness:** `.env.example` configuration for PostgreSQL, Swagger/OpenAPI docs (`/api-docs`), and Vitest + Supertest integration tests.

### Non-Goals
- Public customer-facing storefront, shopping cart, or checkout gateway.
- Live payment gateway integration (Stripe/Razorpay) or third-party shipping carrier APIs.
- Multi-tenant SaaS or multi-vendor marketplace support.

### Anti-Goals
- Direct mutation of `Product.stock` or `ProductVariant.stock` without a corresponding `InventoryTransaction` record.
- Frontend-only permission checks without backend middleware enforcement.
- Non-atomic order creation where an order is saved without deducting stock (or vice versa).

---

## 3. Constraints & Environment

- **Runtime:** Node.js v26.13.0, npm 11.20.0. PostgreSQL connection is configured directly via `DATABASE_URL` in `server/.env` (local PostgreSQL installation or hosted PostgreSQL such as Neon/Supabase/Render). **No Docker setup for now** (will be added later).
- **External Services:** Cloudinary (for product image uploads) and Resend (optional email notifications) will use environment variables when configured and clean local/console fallbacks in development so the app runs and passes tests without external API keys.
- **GitHub Repository:** `https://github.com/gyanaranjan-das/CommerceCore.git` (`dasgyanaranjan835@gmail.com`). Existing `spendly` content on that remote will only be replaced after the CommerceCore build is complete and the user explicitly confirms pushing.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Monorepo (`server/` + `client/`) with Prisma ORM + PostgreSQL** | Express + Prisma (`schema.prisma`, migrations, `$transaction`) + React (Vite, Tailwind, TanStack Query, Zustand, Recharts) | Fast schema iteration, strong type safety, built-in migrations, clean `$transaction` API | **Chosen** |
| **2. Monorepo with Drizzle ORM + `pg`** | Express + Drizzle SQL-first queries + React | Closer to raw SQL for complex analytics, more manual boilerplate for relations and migrations | Rejected |

---

## 5. System Architecture

```text
CommerceCore/
├── README.md                   # Project overview, setup, API & architecture docs
├── server/                     # Express.js + Prisma + Socket.IO + Swagger API
│   ├── prisma/
│   │   ├── schema.prisma       # 12+ relational models, indexes, constraints
│   │   └── seed.js             # Default roles, permissions, admin/manager/staff, sample catalog
│   ├── src/
│   │   ├── config/             # env, prisma client, swagger, cloudinary, logger
│   │   ├── middleware/         # auth (JWT), rbac (permissions), validate (Zod), idempotency, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/           # register, login, refresh, logout, me, password reset
│   │   │   ├── users/          # user & role management (Admin)
│   │   │   ├── categories/     # category CRUD
│   │   │   ├── products/       # product + variant CRUD, image upload, search/filter/sort/paginate
│   │   │   ├── inventory/      # stock add/deduct/adjust, ledger history, low-stock, valuation
│   │   │   ├── orders/         # transactional create, list, detail, status lifecycle, cancel + restore, invoice
│   │   │   ├── customers/      # customer CRUD, order history, total spend
│   │   │   ├── dashboard/      # KPIs, sales chart, order status distribution, inventory performance
│   │   │   ├── notifications/  # alerts list, mark read, unread count
│   │   │   └── activityLogs/   # audit trail query
│   │   ├── sockets/            # Socket.IO room/event emitters
│   │   ├── app.js              # Express app setup (exported for Supertest)
│   │   └── server.js           # HTTP + Socket.IO server entry
│   └── tests/                  # Vitest + Supertest integration & concurrency tests
└── client/                     # React (Vite) + Tailwind CSS + TanStack Query + Zustand + Recharts
    └── src/
        ├── api/                # Axios instance with JWT refresh interceptor + endpoint modules
        ├── stores/             # Zustand auth & notification/UI stores
        ├── components/         # Layout (Sidebar, Topbar, NotificationBell), shared UI primitives, charts
        ├── pages/              # Login, Register, Dashboard, Products, Add/Edit Product, Product Details,
        │                       # Categories, Inventory, Stock History, Orders, Order Details,
        │                       # Customers, Notifications, Activity Logs, Users, Settings
        └── App.jsx             # React Router + ProtectedRoute + RoleRoute
```

---

## 6. Relational Database Schema (PostgreSQL / Prisma)

Core entities matching the specification:
1. **`Role`** (`id`, `name` [`ADMIN`, `MANAGER`, `STAFF`], `description`, `createdAt`)
2. **`Permission`** (`id`, `code` e.g. `products:write`, `orders:cancel`, `users:manage`, `description`)
3. **`RolePermission`** (join table: `roleId`, `permissionId`)
4. **`User`** (`id`, `name`, `email` unique, `passwordHash`, `roleId`, `isActive`, `resetTokenHash`, `resetTokenExpiresAt`, `createdAt`, `updatedAt`)
5. **`RefreshToken`** (`id`, `tokenHash`, `userId`, `expiresAt`, `revokedAt`, `createdAt`)
6. **`Category`** (`id`, `name` unique, `slug` unique, `description`, `isActive`, `createdAt`, `updatedAt`)
7. **`Product`** (`id`, `name`, `sku` unique, `description`, `categoryId`, `price`, `discountPrice`, `costPrice`, `stock`, `lowStockThreshold`, `status` [`ACTIVE`, `DRAFT`, `ARCHIVED`], `imageUrl`, `isVisible`, `createdAt`, `updatedAt`)
8. **`ProductVariant`** (`id`, `productId`, `name` e.g. `"Size / Color"`, `sku` unique, `price`, `stock`, `attributes` JSON, `createdAt`, `updatedAt`)
9. **`Customer`** (`id`, `name`, `email` unique, `phone`, `address`, `status` [`ACTIVE`, `INACTIVE`], `createdAt`, `updatedAt`)
10. **`Order`** (`id`, `orderNumber` unique, `customerId`, `processedById`, `status` [`PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `RETURNED`], `paymentStatus` [`UNPAID`, `PAID`, `REFUNDED`], `subtotal`, `tax`, `discount`, `totalAmount`, `notes`, `stockDeducted` boolean, `stockRestored` boolean, `createdAt`, `updatedAt`)
11. **`OrderItem`** (`id`, `orderId`, `productId`, `variantId` nullable, `productNameSnapshot`, `skuSnapshot`, `variantSnapshot`, `unitPriceSnapshot`, `quantity`, `lineTotal`)
12. **`InventoryTransaction`** (`id`, `productId`, `variantId` nullable, `type` [`INITIAL`, `SALE`, `RESTOCK`, `ADJUSTMENT`, `RETURN`, `CANCELLATION`], `quantityChange` signed int, `previousStock`, `newStock`, `reason`, `referenceType`, `referenceId`, `performedById`, `createdAt`)
13. **`Notification`** (`id`, `type` [`LOW_STOCK`, `OUT_OF_STOCK`, `NEW_ORDER`, `ORDER_CANCELLED`, `STOCK_ADJUSTMENT`], `title`, `message`, `referenceId`, `isRead`, `targetRole`, `createdAt`)
14. **`ActivityLog`** (`id`, `userId`, `action`, `entityType`, `entityId`, `details` JSON, `ipAddress`, `createdAt`)
15. **`IdempotencyKey`** (`id`, `key` unique, `method`, `path`, `userId`, `statusCode`, `responseBody` JSON, `createdAt`)

---

## 7. Key Engineering & Business Logic

1. **Preventing Overselling (Atomic Order Creation):**
   - Inside `prisma.$transaction`:
     - For each requested item, execute an atomic conditional update:
       `UPDATE products SET stock = stock - $qty WHERE id = $id AND stock >= $qty` (or on `product_variants` when `variantId` is provided).
     - If `count === 0`, throw a `409 Conflict` (`Insufficient stock for SKU ...`), rolling back the entire transaction.
     - Create `Order` (`stockDeducted: true`) + `OrderItem` snapshots + `InventoryTransaction` (`type: 'SALE'`) + `ActivityLog` + `Notification` (if new stock `<= lowStockThreshold` or `=== 0`).
2. **Idempotent Order Cancellation & Stock Restoration:**
   - Inside `prisma.$transaction`:
     - Atomically claim cancellation on the order (`WHERE id = $id AND status NOT IN ('CANCELLED', 'RETURNED') AND stockDeducted = true AND stockRestored = false`).
     - Restore stock on each `Product` / `ProductVariant`, insert `InventoryTransaction` (`type: 'CANCELLATION'`), set `stockRestored = true`, and emit `ORDER_CANCELLED` notification. This guarantees stock is restored **exactly once**.
3. **RBAC Matrix (Enforced in Express Middleware):**
   - **Admin:** Full access (including Users, Roles/Permissions, Settings, Delete/Archive).
   - **Manager:** Products, Categories, Inventory, Orders, Customers, Dashboard/Analytics, Notifications, Activity Logs.
   - **Staff:** Read Products/Inventory/Customers, Create & Process Orders (status updates), limited inventory adjustments (cannot delete products or manage users/settings).
4. **Idempotency Middleware:**
   - Checks `Idempotency-Key` header on `POST /api/orders` and `POST /api/inventory/adjust`; returns cached response if already processed.

---

## 8. Verification Plan

- **Backend Integration Tests (Vitest + Supertest):**
  - Auth & RBAC enforcement (`Staff` blocked from `Admin` routes).
  - Product & Category CRUD + pagination/filtering.
  - Inventory ledger creation on restock/adjustment.
  - Order creation atomicity, historical price snapshot preservation, concurrent order overselling prevention (`Promise.all` competing for last stock), and single-restoration on cancellation.
- **Frontend Build & Smoke Check:**
  - `npm run build` in `client/` succeeds cleanly with zero TypeScript/Vite/ESLint errors.
