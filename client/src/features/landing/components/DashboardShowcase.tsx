import React, { useState } from 'react';

type TabKey = 'dashboard' | 'inventory' | 'orders';

export const DashboardShowcase: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('dashboard');

  return (
    <section id="showcase" className="border-t border-[#E2E8F0] bg-white py-16 lg:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
              A clearer view of your entire operation.
            </h2>
            <p className="mt-2 text-base text-[#475569]">
              See what is happening across your business without switching between disconnected tools.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 self-start">
            {(
              [
                ['dashboard', 'Dashboard'],
                ['inventory', 'Inventory'],
                ['orders', 'Orders'],
              ] as Array<[TabKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  tab === key ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
              <span className="font-semibold text-[#0F172A] capitalize">{tab} Workspace Preview</span>
              <span>Illustrative Data</span>
            </div>

            {tab === 'dashboard' && (
              <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[#E2E8F0]">
                  <div className="text-xs font-semibold text-[#0F172A]">Business Overview</div>
                  <p className="text-xs text-[#475569] mt-1">
                    Understand performance through centralized operational metrics.
                  </p>
                  <div className="mt-4 text-2xl font-semibold tabular-nums text-[#0F172A]">₹12,48,900</div>
                </div>
                <div className="p-4 rounded-xl border border-[#E2E8F0]">
                  <div className="text-xs font-semibold text-[#0F172A]">Inventory Visibility</div>
                  <p className="text-xs text-[#475569] mt-1">
                    Monitor stock availability and identify low-stock products.
                  </p>
                  <div className="mt-4 text-2xl font-semibold tabular-nums text-[#D97706]">4 Low-Stock SKUs</div>
                </div>
                <div className="p-4 rounded-xl border border-[#E2E8F0]">
                  <div className="text-xs font-semibold text-[#0F172A]">Order Tracking</div>
                  <p className="text-xs text-[#475569] mt-1">
                    Follow orders through their operational lifecycle.
                  </p>
                  <div className="mt-4 text-2xl font-semibold tabular-nums text-[#2563EB]">26 Pending</div>
                </div>
              </div>
            )}

            {tab === 'inventory' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#475569]">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">On Hand</th>
                      <th className="px-4 py-3">Reserved</th>
                      <th className="px-4 py-3">Available</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                    <tr>
                      <td className="px-4 py-3 font-medium">Wireless Headphones</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#475569]">WH-1001</td>
                      <td className="px-4 py-3">120</td>
                      <td className="px-4 py-3 text-[#D97706]">12</td>
                      <td className="px-4 py-3 font-semibold text-[#16A34A]">108</td>
                      <td className="px-4 py-3 text-xs font-medium text-[#16A34A]">HEALTHY</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Mechanical Keyboard</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#475569]">MK-2001</td>
                      <td className="px-4 py-3">10</td>
                      <td className="px-4 py-3 text-[#D97706]">2</td>
                      <td className="px-4 py-3 font-semibold text-[#D97706]">8</td>
                      <td className="px-4 py-3 text-xs font-medium text-[#D97706]">LOW STOCK</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'orders' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#475569]">
                    <tr>
                      <th className="px-4 py-3">Order #</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#2563EB]">ORD-20261204-8821</td>
                      <td className="px-4 py-3">Arjun Mehta</td>
                      <td className="px-4 py-3 font-medium">₹4,998</td>
                      <td className="px-4 py-3 text-xs text-[#16A34A] font-medium">PAID</td>
                      <td className="px-4 py-3 text-xs text-[#2563EB] font-medium">PROCESSING</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-[#2563EB]">ORD-20261204-8819</td>
                      <td className="px-4 py-3">Priya Nair</td>
                      <td className="px-4 py-3 font-medium">₹2,499</td>
                      <td className="px-4 py-3 text-xs text-[#D97706] font-medium">UNPAID</td>
                      <td className="px-4 py-3 text-xs text-[#D97706] font-medium">PENDING</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
