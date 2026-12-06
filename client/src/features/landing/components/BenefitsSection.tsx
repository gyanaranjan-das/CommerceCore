import React from 'react';
import { BENEFITS } from '../data/landingData';

export const BenefitsSection: React.FC = () => (
  <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 lg:py-20">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-4">
        <h2 className="text-3xl font-semibold text-[#0F172A] tracking-tight">
          Less operational fragmentation. More control.
        </h2>
        <p className="mt-3 text-sm text-[#475569] leading-relaxed">
          CommerceCore is designed around the workflows that keep commerce businesses running.
        </p>
      </div>

      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
        {BENEFITS.map((b) => (
          <div key={b.title} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">{b.title}</h3>
            <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">{b.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
