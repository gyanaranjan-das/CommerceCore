import React from 'react';
import { WORKFLOW_STEPS } from '../data/landingData';

export const WorkflowSection: React.FC = () => (
  <section id="workflow" className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 lg:py-20">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="max-w-[68ch] mb-10">
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
          From product creation to order fulfillment. One connected workflow.
        </h2>
        <p className="mt-2.5 text-base text-[#475569]">
          CommerceCore connects your operational processes so that product information, inventory
          availability, and order activity remain synchronized.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {WORKFLOW_STEPS.map((w) => (
          <div key={w.step} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#2563EB]">{w.domain}</span>
              <span className="font-mono text-xs text-[#94A3B8]">{w.step}</span>
            </div>
            <h3 className="text-base font-semibold text-[#0F172A]">{w.title}</h3>
            <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">{w.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
