import React from 'react';
import { Check } from 'lucide-react';

const FEATURES = [
  {
    tag: 'Inventory Management',
    heading: 'Know your stock. Stay in control.',
    desc: 'Monitor stock levels, manage warehouse inventory, record stock movements, and identify low-stock products before they become operational problems.',
    highlights: ['Real-time inventory visibility', 'Stock adjustments', 'Warehouse management', 'Low-stock alerts', 'Inventory transaction history'],
    preview: { label: 'WH-1001 · WH-MAIN', metric: '108 Available', sub: '120 On Hand · 12 Reserved' },
  },
  {
    tag: 'Order Management',
    heading: 'Every order, clearly managed.',
    desc: 'Manage order creation, processing, status changes, cancellation, and fulfillment through a centralized order management workflow.',
    highlights: ['Order creation', 'Order status tracking', 'Customer-linked orders', 'Stock reservation', 'Fulfillment management'],
    preview: { label: 'ORD-20261204-8821', metric: 'CONFIRMED', sub: 'Price & address snapshots locked' },
  },
  {
    tag: 'Product Management',
    heading: 'Your catalog, organized.',
    desc: 'Maintain a structured product catalog with categories, SKUs, pricing, images, and product variants.',
    highlights: ['Product catalog', 'SKU management', 'Category organization', 'Product variants', 'Image management'],
    preview: { label: 'Electronics · 2 Variants', metric: '₹2,499', sub: 'Unique SKU enforcement active' },
  },
  {
    tag: 'Business Analytics',
    heading: 'Turn operations into insights.',
    desc: 'Understand your business performance through sales trends, order activity, inventory metrics, and customer insights.',
    highlights: ['Revenue overview', 'Sales trends', 'Order analytics', 'Inventory analytics', 'Customer metrics'],
    preview: { label: '30-Day Valuation', metric: '₹3,92,400', sub: 'Aggregated from PostgreSQL' },
  },
];

export const FeaturesSection: React.FC = () => (
  <section id="features" className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 lg:py-20">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-[65ch] mb-10">
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
          Everything your operations need. Nothing scattered.
        </h2>
        <p className="mt-2.5 text-base text-[#475569]">
          Bring your essential business workflows together through one connected management platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FEATURES.map((f) => (
          <div
            key={f.tag}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col justify-between hover:border-[#BFDBFE] transition-colors"
          >
            <div>
              <div className="text-xs font-semibold text-[#2563EB] mb-2">{f.tag}</div>
              <h3 className="text-xl font-semibold text-[#0F172A]">{f.heading}</h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">{f.desc}</p>

              <ul className="mt-4 space-y-1.5">
                {f.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2 text-xs text-[#0F172A]">
                    <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-[#475569]">{f.preview.label}</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">{f.preview.sub}</div>
              </div>
              <div className="text-sm font-semibold text-[#0F172A] tabular-nums">{f.preview.metric}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
