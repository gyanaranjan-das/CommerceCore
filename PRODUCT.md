# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Operations managers, inventory coordinators, and small-to-medium e-commerce business owners managing daily product catalogs, warehouse stock, order fulfillment, and customer records from one internal command center.

## Product Purpose

CommerceCore replaces fragmented spreadsheets and manual stock updates with a single transactional order and inventory management platform. Success means zero overselling, full inventory traceability, and fast, reliable order fulfillment.

## Positioning

Unlike public storefront builders or basic CRUD dashboards, CommerceCore separates Product, Inventory, Order, Order Processing, and Audit concerns—coordinating stock reservations, fulfillment deductions, and cancellations atomically inside PostgreSQL transactions with an immutable `InventoryTransaction` ledger.

## Operating Context

Internal web operations workspace used on desktop and tablet during daily fulfillment, stock receiving, cycle counts, and order status management.

## Capabilities and Constraints

- 13 backend modules (`auth`, `users`, `roles`, `permissions`, `products`, `categories`, `customers`, `inventory`, `orders`, `dashboard`, `notifications`, `activity-logs`, `uploads`, `settings`) + `warehouses`.
- Reservation-based stock model: `availableStock = quantityOnHand - quantityReserved`.
- Backend-enforced RBAC (`Super Admin`, `Admin`, `Manager`, `Staff`) with granular permissions.
- Real-time Socket.IO alerts and Recharts analytics.
- Explicit non-goals: no public customer storefront, shopping cart, payment gateway, or multi-tenant SaaS.

## Brand Commitments

- Name: CommerceCore ("Reliable Order & Inventory Management System").
- Seeded visual system in existing app: light-first Modern Enterprise Minimalism (`#F8FAFC` background, `#FFFFFF` surface, `#2563EB` primary accent, `#0F172A` text, Inter font, Lucide icons).

## Evidence on Hand

- Working full-stack PERN TypeScript application (`server/` + `client/`) with live PostgreSQL schema, seed data (`WH-1001` Wireless Headphones, `MK-2001` Mechanical Keyboard, `AC-3001` USB-C Braided Cable), and interactive Order → Inventory Reservation → Ledger flow.
- No external customer testimonials or third-party press; demonstration data must be clearly labeled synthetic.

## Product Principles

1. Transactional reliability over optimistic UI assumptions.
2. Inventory accuracy through an immutable movement ledger.
3. Clarity and scanability for high-frequency operational workflows.
4. Backend-enforced security and auditability on every mutation.
