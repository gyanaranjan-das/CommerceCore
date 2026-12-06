import React from 'react';
import { Boxes, Package, ShoppingBag, ChartNoAxesCombined } from 'lucide-react';

const ITEMS = [
  { icon: Boxes, title: 'Organized Products', desc: 'Keep your catalog structured' },
  { icon: Package, title: 'Inventory Control', desc: 'Know what is available' },
  { icon: ShoppingBag, title: 'Order Visibility', desc: 'Manage order operations' },
  { icon: ChartNoAxesCombined, title: 'Business Insights', desc: 'Understand performance' },
];

export const ValueStrip: React.FC = () => (
  <section className="border-t border-[#E2E8F0] bg-[#EFF6FF]/60 py-10">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.title} className="flex items-start gap-3">
            <Icon className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">{item.title}</div>
              <div className="text-xs text-[#475569] mt-0.5">{item.desc}</div>
            </div>
          </div>
        );
      })}
    </div>
  </section>
);
