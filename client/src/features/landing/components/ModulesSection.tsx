import React from 'react';
import { MODULES } from '../data/landingData';

export const ModulesSection: React.FC = () => (
  <section className="border-t border-[#E2E8F0] bg-white py-16 lg:py-20">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-[65ch] mb-10">
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
          One workspace. Every essential operation.
        </h2>
        <p className="mt-2.5 text-base text-[#475569]">
          Each module handles a specific part of your business while remaining connected to the rest of the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {MODULES.map((m) => (
          <div key={m.num} className="bg-white p-6">
            <div className="font-mono text-xs font-semibold text-[#2563EB] mb-2">{m.num}</div>
            <h3 className="text-base font-semibold text-[#0F172A]">{m.title}</h3>
            <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">{m.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
