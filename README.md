# CommerceCore — Reliable Order & Inventory Management System

A full-stack PERN (**PostgreSQL · Express.js · React · Node.js · TypeScript**) operational platform for managing products, auditable inventory, transactional orders, customers, RBAC, real-time notifications, and business analytics.

## Architecture

- **Backend (`server/`):** TypeScript Modular Monolith (13 domain modules under `/api/v1`), Prisma ORM + PostgreSQL, Zod validation, JWT access/refresh rotation, permission-based RBAC, Socket.IO, Cloudinary (with local `/uploads` fallback), Swagger/OpenAPI (`/api-docs`), Vitest + Supertest.
- **Frontend (`client/`):** React + TypeScript + Vite, Tailwind CSS ("Modern Enterprise Minimalism"), React Router, Zustand, TanStack Query, Axios (with automatic token refresh), Recharts, Lucide React, Sonner.

## Quick Start

### 1. Configure PostgreSQL & Backend
```bash
cd server
cp .env.example .env   # Set your PostgreSQL DATABASE_URL and JWT secrets
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```
- API runs at `http://localhost:5000/api/v1`
- Swagger UI at `http://localhost:5000/api-docs`

### 2. Run Frontend
```bash
cd client
npm install
npm run dev
```
- App runs at `http://localhost:5173`

### 3. Default Seeded Accounts
- **Super Admin:** `admin@commercecore.dev` / `Password123!`
- **Manager:** `manager@commercecore.dev` / `Password123!`
- **Staff:** `staff@commercecore.dev` / `Password123!`

### 4. Run Tests
```bash
cd server
npm test
```
