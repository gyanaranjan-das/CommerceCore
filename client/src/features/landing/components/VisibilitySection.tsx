import React from 'react';
import { AlertTriangle, Bell, Clock, History } from 'lucide-react';

export const VisibilitySection: React.FC = () => (
  <section className="border-t border-[#E2E8F0] bg-white py-16 lg:py-20">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-6">
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
          Know what needs attention. Before it becomes a problem.
        </h2>
        <p className="mt-3 text-base text-[#475569]">
          Get a clearer picture of inventory levels, pending orders, recent activity, and business
          performance from a centralized operational dashboard.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            { icon: AlertTriangle, title: 'Inventory Awareness', desc: 'Identify low-stock and out-of-stock products.' },
            { icon: Clock, title: 'Order Visibility', desc: 'Understand which orders need attention.' },
            { icon: Bell, title: 'Centralized Metrics', desc: 'Review essential business performance indicators.' },
            { icon: History, title: 'Operational History', desc: 'Track important changes through activity records.' },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="flex items-start gap-3">
                <Icon className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" />
                <div>
                  <div className="text-sm font-semibold text-[#0F172A]">{b.title}</div>
                  <div className="text-xs text-[#475569] mt-0.5">{b.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-6 space-y-3">
        <div className="p-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Low Stock Alert · Mechanical Keyboard (MK-2001)</div>
              <div className="text-xs text-[#475569]">8 available units (below reorder threshold of 10)</div>
            </div>
          </div>
          <span className="text-[11px] font-medium text-[#D97706] whitespace-nowrap">Illustrative</span>
        </div>

        <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">Pending Orders Queue</div>
            <div className="text-xs text-[#475569]">Orders awaiting confirmation or warehouse dispatch</div>
          </div>
          <div className="text-lg font-semibold text-[#2563EB] tabular-nums">14 Orders</div>
        </div>

        <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white">
          <div className="text-xs font-semibold text-[#475569] mb-2">Recent Activity Feed (Sample)</div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span>Manager Maya adjusted <span className="font-mono text-[#2563EB]">WH-1001</span> (+20 units)</span>
              <span className="text-[#94A3B8]">2m ago</span>
            </div>
            <div className="flex justify-between">
              <span>Staff Sam created <span className="font-mono text-[#2563EB]">ORD-8821</span> (Reserved 2)</span>
              <span className="text-[#94A3B8]">9m ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);
