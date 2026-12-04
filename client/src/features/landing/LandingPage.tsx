import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Truck,
  AlertTriangle,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

interface LedgerEntry {
  id: string;
  type: 'STOCK_IN' | 'RESERVATION' | 'SALE' | 'RELEASE' | 'CONFLICT';
  delta: string;
  detail: string;
  timestamp: string;
}

const INITIAL_LEDGER: LedgerEntry[] = [
  {
    id: 'TX-9041',
    type: 'STOCK_IN',
    delta: '+3',
    detail: 'Initial warehouse stock · WH-MAIN',
    timestamp: '09:00:00',
  },
];

const BADGE_STYLE: Record<LedgerEntry['type'], string> = {
  STOCK_IN: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
  RESERVATION: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
  SALE: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
  RELEASE: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  CONFLICT: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
};

export const LandingPage: React.FC = () => {
  const accessToken = useAuthStore((s) => s.accessToken);

  const [onHand, setOnHand] = useState(3);
  const [reserved, setReserved] = useState(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>(INITIAL_LEDGER);
  const [statusNotice, setStatusNotice] = useState<string>('Ready. 3 units available for reservation.');

  const available = onHand - reserved;

  const pushLedger = (type: LedgerEntry['type'], delta: string, detail: string) => {
    const id = `TX-${Math.floor(9042 + Math.random() * 900)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour12: false });
    setLedger((prev) => [{ id, type, delta, detail, timestamp }, ...prev.slice(0, 4)]);
  };

  const handleReserve = () => {
    if (available < 1) {
      setStatusNotice('409 Conflict: Insufficient available stock. Transaction rolled back.');
      pushLedger('CONFLICT', '0', 'Rejected order · availableStock < 1');
      return;
    }
    setReserved((r) => r + 1);
    setStatusNotice('201 Created: Order placed and 1 unit atomically reserved.');
    pushLedger('RESERVATION', '-1 avail', `Reserved 1 unit · available ${available} → ${available - 1}`);
  };

  const handleShip = () => {
    if (reserved < 1) {
      setStatusNotice('No reserved units to ship. Place an order first.');
      return;
    }
    setOnHand((h) => h - 1);
    setReserved((r) => r - 1);
    setStatusNotice('200 OK: Order shipped. Reservation converted to physical SALE deduction.');
    pushLedger('SALE', '-1 hand', `Fulfilled order · onHand ${onHand} → ${onHand - 1}`);
  };

  const handleCancel = () => {
    if (reserved < 1) {
      setStatusNotice('No active reservation to release.');
      return;
    }
    setReserved((r) => r - 1);
    setStatusNotice('200 OK: Order cancelled. 1 reserved unit released exactly once.');
    pushLedger('RELEASE', '+1 avail', `Cancelled order · available ${available} → ${available + 1}`);
  };

  const handleConcurrentRace = () => {
    if (available < 1) {
      setStatusNotice('409 Conflict: Both concurrent requests rejected (0 available).');
      pushLedger('CONFLICT', '0', '2x Concurrent Race · both rejected (0 avail)');
      return;
    }
    setReserved((r) => r + 1);
    setStatusNotice(
      available === 1
        ? 'Concurrent Race: Order A won (201), Order B blocked with 409 Conflict. Zero overselling.'
        : 'Concurrent Race: Order A & B evaluated sequentially via PostgreSQL row lock.'
    );
    pushLedger('RESERVATION', '-1 avail', `Order A committed · Order B blocked (409)`);
  };

  const handleReset = () => {
    setOnHand(3);
    setReserved(0);
    setLedger(INITIAL_LEDGER);
    setStatusNotice('Reset to 3 units on hand, 0 reserved.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold text-sm">
              CC
            </div>
            <span className="text-base font-semibold tracking-tight text-[#0F172A]">CommerceCore</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B]">
            <a href="#workflow" className="hover:text-[#0F172A] transition-colors">
              Workflow
            </a>
            <a href="#architecture" className="hover:text-[#0F172A] transition-colors">
              Architecture
            </a>
            <a
              href="http://localhost:5000/api-docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F172A] transition-colors"
            >
              API Docs
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {accessToken ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex text-sm font-medium text-[#64748B] hover:text-[#0F172A] px-3 py-2"
                >
                  Sign in
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Launch Workspace
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* First Viewport: 45/55 Asymmetric Split */}
      <main>
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left 45% (5 cols) */}
            <div className="lg:col-span-5 pt-2">
              <h1 className="text-4xl sm:text-[44px] font-semibold text-[#0F172A] tracking-[-0.03em] leading-[1.1]">
                Zero overselling. One ledger for orders and stock.
              </h1>

              <p className="mt-5 text-base text-[#64748B] leading-relaxed max-w-[48ch]">
                CommerceCore is the internal operations backbone for e-commerce teams—unifying
                catalog, multi-warehouse stock reservations, transactional order processing, and
                RBAC in one PostgreSQL-backed command center.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  id="hero-primary-cta"
                  to={accessToken ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors"
                >
                  {accessToken ? 'Open Dashboard' : 'Sign In to Workspace'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="http://localhost:5000/api-docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A] text-sm font-medium transition-colors"
                >
                  Explore API Docs
                  <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                </a>
              </div>

              <div className="mt-10 pt-6 border-t border-[#E2E8F0]">
                <div className="text-xs font-medium text-[#64748B] mb-2.5">
                  Backend-enforced RBAC roles
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Super Admin', 'Admin', 'Manager', 'Staff'].map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A]"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 55% (7 cols): Interactive Order -> Reservation -> Ledger Simulator */}
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                    WH-1001
                  </span>
                  <span className="text-sm font-semibold text-[#0F172A]">Wireless Headphones</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Interactive Simulation
                  </span>
                  <button
                    onClick={handleReset}
                    className="p-1.5 rounded-md text-[#64748B] hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
                    title="Reset simulation"
                    aria-label="Reset simulation"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stock Formula Strip */}
              <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                <div className="p-4">
                  <div className="text-xs text-[#64748B]">On Hand</div>
                  <div className="text-2xl font-semibold text-[#0F172A] tabular-nums mt-0.5">
                    {onHand}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-[#64748B]">Reserved</div>
                  <div className="text-2xl font-semibold text-[#D97706] tabular-nums mt-0.5">
                    {reserved}
                  </div>
                </div>
                <div className="p-4 bg-[#F8FAFC]">
                  <div className="text-xs text-[#64748B]">Available (On Hand − Reserved)</div>
                  <div
                    className={`text-2xl font-semibold tabular-nums mt-0.5 ${
                      available === 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                    }`}
                  >
                    {available}
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap gap-2">
                <button
                  onClick={handleReserve}
                  className="px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors"
                >
                  Place Order (Reserve 1)
                </button>
                <button
                  onClick={handleShip}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-xs font-medium text-[#0F172A]"
                >
                  <Truck className="w-3.5 h-3.5 text-[#64748B]" />
                  Ship (Deduct 1)
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-xs font-medium text-[#0F172A]"
                >
                  Cancel (Release 1)
                </button>
                <button
                  onClick={handleConcurrentRace}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] text-xs font-medium text-[#DC2626]"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  2x Concurrent Race
                </button>
              </div>

              {/* Status Feedback Bar */}
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs text-[#0F172A] flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>{statusNotice}</span>
              </div>

              {/* Immutable Ledger Table */}
              <div className="p-4">
                <div className="text-xs font-semibold text-[#64748B] mb-2.5">
                  InventoryTransaction Ledger (Immutable)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-left text-[#64748B]">
                        <th className="pb-2 pr-3 font-medium whitespace-nowrap">Tx ID</th>
                        <th className="pb-2 pr-3 font-medium whitespace-nowrap">Type</th>
                        <th className="pb-2 pr-3 font-medium whitespace-nowrap">Delta</th>
                        <th className="pb-2 pr-3 font-medium whitespace-nowrap">Detail</th>
                        <th className="pb-2 font-medium text-right whitespace-nowrap">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {ledger.map((row) => (
                        <tr key={row.id + row.timestamp}>
                          <td className="py-2 pr-3 font-mono text-[#64748B] whitespace-nowrap">{row.id}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${BADGE_STYLE[row.type]}`}
                            >
                              {row.type}
                            </span>
                          </td>
                          <td className="py-2 pr-3 font-mono font-medium tabular-nums whitespace-nowrap">{row.delta}</td>
                          <td className="py-2 pr-3 text-[#0F172A] min-w-[180px]">{row.detail}</td>
                          <td className="py-2 text-right font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                            {row.timestamp}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="border-t border-[#E2E8F0] bg-white py-16">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
              Transactional order-to-ledger execution
            </h2>
            <p className="mt-2 text-sm text-[#64748B] max-w-[65ch]">
              Every stock-changing operation runs inside a PostgreSQL transaction. Orders never
              mutate inventory directly—InventoryService owns all balances and appends an audit row.
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-px bg-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {[
                {
                  step: '1. Order Created',
                  desc: 'Backend validates customer & calculates authoritative totals. OrderItem snapshots preserve SKU and unit price.',
                },
                {
                  step: '2. Atomic Reservation',
                  desc: 'Conditional SQL update increments quantity_reserved only when (quantity_on_hand - quantity_reserved) >= qty.',
                },
                {
                  step: '3. Shipped Fulfillment',
                  desc: 'Shipping converts the reservation into a physical deduction and records a SALE entry in the ledger.',
                },
                {
                  step: '4. Single Cancellation',
                  desc: 'Atomic status guard ensures cancelling an order releases reserved stock exactly once—never twice.',
                },
              ].map((item) => (
                <div key={item.step} className="bg-white p-6">
                  <div className="text-sm font-semibold text-[#0F172A]">{item.step}</div>
                  <p className="mt-2 text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture Separation Table */}
        <section id="architecture" className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
                  Separated domain boundaries
                </h2>
                <p className="mt-2 text-sm text-[#64748B] max-w-[65ch]">
                  13 TypeScript backend modules organized as a modular monolith over PostgreSQL and
                  Prisma ORM.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#64748B]">
                <Layers className="w-4 h-4 text-[#2563EB]" />
                <span>PostgreSQL · Prisma · Express · React</span>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3">Domain</th>
                    <th className="px-5 py-3">Responsibility</th>
                    <th className="px-5 py-3">Guarantee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {[
                    [
                      'Products & Categories',
                      'Catalog, SKUs, variants, images, nested categories',
                      'Circular hierarchy guard; soft-archive preserves order history',
                    ],
                    [
                      'Inventory & Warehouses',
                      'On-hand, reserved, reorder alerts, inter-warehouse transfers',
                      'Single source of truth; immutable InventoryTransaction ledger',
                    ],
                    [
                      'Orders & Processing',
                      'Order creation, status state machine, invoices, cancellations',
                      'Backend-calculated totals + Idempotency-Key deduplication',
                    ],
                    [
                      'Auth, RBAC & Audit',
                      'JWT access/refresh rotation, granular permission slugs, logs',
                      'Backend middleware enforcement; append-only ActivityLog',
                    ],
                  ].map(([domain, resp, guarantee]) => (
                    <tr key={domain}>
                      <td className="px-5 py-3.5 font-semibold text-[#0F172A]">{domain}</td>
                      <td className="px-5 py-3.5 text-[#64748B]">{resp}</td>
                      <td className="px-5 py-3.5 text-[#0F172A]">{guarantee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Closing Band */}
        <section className="border-t border-[#E2E8F0] bg-white py-14">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-semibold text-[#0F172A]">
                Ready to run your operations on one ledger?
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                Sign in with the seeded Super Admin, Manager, or Staff account to explore the live
                workspace.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to={accessToken ? '/dashboard' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium"
              >
                <Lock className="w-4 h-4" />
                {accessToken ? 'Go to Dashboard' : 'Sign In to Workspace'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>CommerceCore — Reliable Order & Inventory Management System</span>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[#0F172A]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#0F172A]">
              Register
            </Link>
            <a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer" className="hover:text-[#0F172A]">
              Swagger API
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
