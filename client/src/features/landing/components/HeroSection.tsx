import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../../stores/authStore';

export const HeroSection: React.FC = () => {
  const accessToken = useAuthStore((s) => s.accessToken);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column */}
        <div className="lg:col-span-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-3">
            The Operations Platform for Modern Commerce
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold text-[#0F172A] tracking-[-0.03em] leading-[1.08]">
            Run your entire commerce operation from one place.
          </h1>
          <p className="mt-5 text-base sm:text-[17px] text-[#475569] leading-relaxed max-w-[54ch]">
            Manage products, inventory, orders, and customers through one connected workspace. Bring
            clarity to daily operations, maintain accurate stock, and make better business decisions.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              id="hero-primary-cta"
              to={accessToken ? '/dashboard' : '/login'}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#showcase"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A] text-sm font-semibold transition-colors"
            >
              Explore the Platform
            </a>
          </div>

          <p className="mt-4 text-xs font-medium text-[#94A3B8]">
            One workspace. Connected operations. Better control.
          </p>
        </div>

        {/* Right Column: Realistic Dashboard Preview (Illustrative Sample) */}
        <div className="lg:col-span-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <span className="ml-2 text-xs font-medium text-[#475569]">CommerceCore · Overview</span>
              </div>
              <span className="text-[11px] text-[#94A3B8]">Sample Preview</span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Mini KPI Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#475569]">Revenue (Sample)</div>
                  <div className="text-lg font-semibold text-[#0F172A] tabular-nums mt-0.5">₹4,82,500</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#475569]">Active Orders</div>
                  <div className="text-lg font-semibold text-[#0F172A] tabular-nums mt-0.5">148</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#475569]">Catalog SKUs</div>
                  <div className="text-lg font-semibold text-[#0F172A] tabular-nums mt-0.5">312</div>
                </div>
              </div>

              {/* Mini Sales Bars */}
              <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-white">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-[#0F172A]">Order & Revenue Trend</span>
                  <span className="text-[#94A3B8]">Last 7 days</span>
                </div>
                <div className="flex items-end gap-2 h-20">
                  {[38, 52, 46, 68, 60, 84, 92].map((h, idx) => (
                    <div key={idx} className="flex-1 bg-[#EFF6FF] rounded-t-md h-full flex items-end">
                      <div
                        className="w-full bg-[#2563EB] rounded-t-md"
                        style={{ height: `${h}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                  <div className="text-xs">
                    <div className="font-semibold text-[#0F172A]">MK-2001 Low Stock</div>
                    <div className="text-[#475569]">8 available · Reorder at 10</div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <div className="text-xs">
                    <div className="font-semibold text-[#0F172A]">ORD-1042 Reserved</div>
                    <div className="text-[#475569]">Atomic stock lock committed</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
