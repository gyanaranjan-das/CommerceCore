# CommerceCore Implementation Plan (TypeScript Modular Monolith)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build CommerceCore, a full-stack PERN (PostgreSQL, Prisma ORM, Express.js, React.js, Node.js) order and inventory management platform using a **TypeScript Modular Monolith** backend with 13 domain modules, reservation-based transactional inventory, RBAC, real-time Socket.IO notifications, Swagger docs, and Vitest/Supertest tests.

**Architecture:**
- `server/` (TypeScript + Express.js + Prisma ORM + PostgreSQL): Modular monolith under `src/modules/<domain>/` (`routes`, `controller`, `service`, `validation`, `types`, `repository`). Base API path `/api/v1` with standardized `{ success, message, data, meta }` responses.
- `client/` (React + Vite + Tailwind CSS + React Router + Zustand + TanStack Query + Axios + Recharts): Internal operations dashboard consuming `/api/v1` and Socket.IO.
- **Inventory & Order Separation:** `Inventory` (`quantityOnHand`, `quantityReserved`, `reorderLevel`) is owned exclusively by `InventoryService`. `OrderProcessingService` coordinates with `InventoryService` inside `prisma.$transaction` (reserving stock on order creation, deducting on fulfillment, releasing on cancellation).

**Tech Stack:** Node.js v26, TypeScript, Express.js, PostgreSQL, Prisma ORM, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Socket.IO, Cloudinary (with local fallback), `swagger-ui-express` + `swagger-jsdoc`, Vitest, Supertest, React, Vite, Tailwind CSS, React Router, Zustand, TanStack Query, Axios, Recharts, Lucide React.

**Spec:** [2026-12-03-commercecore-design.md](file:///d:/Ediyrex%20projects/CommerceCore/docs/superpowers/specs/2026-12-03-commercecore-design.md) + Backend Module & Database Schema Specification (13 Modules).

## Global Constraints
- **No Docker for now:** Do not create `Dockerfile` or `docker-compose.yml`. Use `DATABASE_URL` in `server/.env` directly.
- **TypeScript Backend:** All `server/src/` and `server/prisma/seed.ts` files are TypeScript (`tsconfig.json`, strict mode).
- **API Contract:** All routes mounted under `/api/v1` returning `{ success, message, data, meta? }` or `{ success: false, message, errors? }`.
- **Single Source of Truth for Stock:** Only `InventoryService` mutates `Inventory` (`quantityOnHand`, `quantityReserved`), always appending an `InventoryTransaction` inside the same `prisma.$transaction`.
- **External Service Fallbacks:** Cloudinary and Resend fall back cleanly to local `/uploads` and console logging when API keys are absent.
- **Git Remote Protection:** Do not force-push or wipe `https://github.com/gyanaranjan-das/CommerceCore.git` until explicitly instructed by the user.

## Review Focus
1. **Concurrent order reservation race:** Two simultaneous `POST /api/v1/orders` requests competing for the last 1 available unit (`quantityOnHand - quantityReserved = 1`) — second request must fail with `409 Conflict` and leave `availableStock = 0`.
2. **Duplicate order cancellation:** Calling `POST /api/v1/orders/:id/cancel` twice — second call must fail with `409 Conflict` and release `quantityReserved` **only once**.
3. **Price & address snapshot immutability:** Updating `Product.basePrice` or `CustomerAddress` after order creation must not alter `OrderItem.unitPrice`, `Order.totalAmount`, or `OrderAddress`.
4. **RBAC enforcement & privilege escalation:** A `Staff` user calling `DELETE /api/v1/products/:id` or `POST /api/v1/roles` must get `403 Forbidden`; users cannot elevate their own roles; last active `Super Admin` cannot be deleted.
5. **Circular category prevention:** Setting a category's `parentId` to itself or a descendant must fail with `400 Bad Request`.

---

### Task 1: TypeScript Server Scaffold, Prisma Schema (All 13 Modules) & Seed
- **Files:** `server/package.json`, `server/tsconfig.json`, `server/.env.example`, `server/prisma/schema.prisma`, `server/prisma/seed.ts`, `server/src/config/env.ts`, `server/src/config/cors.ts`, `server/src/config/cloudinary.ts`, `server/src/database/prisma.ts`, `server/src/app.ts`, `server/src/server.ts`
- **Deliverable:** `npx tsc --noEmit` and `npx prisma validate` pass cleanly; seed script creates `Super Admin`, `Admin`, `Manager`, `Staff` roles, all permission slugs, default warehouse, sample categories/products/inventory/customers.

### Task 2: Core Middleware & Shared Services
- **Files:** `server/src/middleware/authenticate.ts`, `authorize.ts`, `validate.ts`, `rate-limit.ts`, `error-handler.ts`, `idempotency.ts`, `server/src/services/token.service.ts`, `email.service.ts`, `notification.service.ts`, `server/src/modules/activity-logs/audit.service.ts`, `server/src/utils/api-response.ts`, `server/src/sockets/socket.server.ts`
- **Deliverable:** Standardized `/api/v1` response helpers, JWT access/refresh verification, permission-based `authorize('products.read')`, Zod validation, rate limiting, idempotency, and audit/notification services.

### Task 3: Auth, Users, Roles & Permissions Modules (Modules 01–03)
- **Files:** `server/src/modules/auth/*`, `server/src/modules/users/*`, `server/src/modules/roles/*`, `server/src/modules/permissions/*`, `server/tests/auth-rbac.test.ts`
- **Deliverable:** Register, login, refresh rotation, logout, logout-all, forgot/reset password, email verification, user management, role & permission CRUD, and RBAC tests.

### Task 4: Categories, Products & Uploads Modules (Modules 04, 05, 12)
- **Files:** `server/src/modules/categories/*`, `server/src/modules/products/*`, `server/src/modules/uploads/*`, `server/tests/products-categories.test.ts`
- **Deliverable:** Nested categories (with circular reference guard), products + variants + images, search/filter/sort/pagination, Cloudinary + local fallback upload, and integration tests.

### Task 5: Customers & Inventory Modules (Modules 06, 07)
- **Files:** `server/src/modules/customers/*`, `server/src/modules/inventory/*`, `server/tests/inventory.test.ts`
- **Deliverable:** Customer profiles + multiple addresses, `InventoryService` (atomic `reserveStock`, `releaseStock`, `deductReservedStock`, `stockIn`, `adjustStock`, `returnStock`), `InventoryTransaction` ledger, low-stock & out-of-stock queries, inventory valuation, and concurrency tests.

### Task 6: Orders Module (Module 08)
- **Files:** `server/src/modules/orders/*`, `server/tests/orders.test.ts`
- **Deliverable:** Transactional order creation (backend pricing calculation, `OrderItem` & `OrderAddress` snapshots, `InventoryService.reserveStock`), status lifecycle (`OrderStatusHistory`), atomic cancellation (`InventoryService.releaseStock`), invoice endpoint, and all Review Focus tests.

### Task 7: Dashboard, Notifications, Activity Logs, Settings & Swagger (Modules 09–11, 13)
- **Files:** `server/src/modules/dashboard/*`, `server/src/modules/notifications/*`, `server/src/modules/activity-logs/*`, `server/src/modules/settings/*`, `server/src/config/swagger.ts`
- **Deliverable:** Analytics endpoints, user-scoped notifications (`NotificationRecipient` + Socket.IO), append-only activity logs, system settings, and `/api-docs` OpenAPI UI.

### Task 8: Frontend Scaffold, Auth, Layout & Socket.IO
- **Files:** `client/package.json`, `client/src/api/axios.ts`, `client/src/stores/authStore.ts`, `client/src/stores/socketStore.ts`, `client/src/components/Layout.jsx`, `client/src/App.jsx`
- **Deliverable:** Vite + React + Tailwind + TanStack Query + Zustand + Axios (`/api/v1` with refresh interceptor) + Sidebar/Topbar + real-time notification bell.

### Task 9: Frontend Operational Pages & Final Verification
- **Files:** `client/src/pages/*` (Login, Register, Dashboard, Products, ProductForm, ProductDetails, Categories, Inventory, StockHistory, Orders, CreateOrder, OrderDetails, Customers, Notifications, ActivityLogs, Users, Roles, Settings), `README.md`
- **Deliverable:** Full UI wired to `/api/v1`, `npm run build` passes in `client/`, `npx tsc --noEmit` & Vitest pass in `server/`.
