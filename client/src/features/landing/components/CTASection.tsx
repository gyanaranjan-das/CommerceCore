import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../../stores/authStore';

export const CTASection: React.FC = () => {
  const accessToken = useAuthStore((s) => s.accessToken);

  return (
    <section className="border-t border-[#E2E8F0] bg-[#EFF6FF] py-16 lg:py-20">
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight">
          Bring your entire operation into focus.
        </h2>
        <p className="mt-3 text-base text-[#475569]">
          Manage products, inventory, orders, and customers through one connected workspace built for
          operational clarity.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={accessToken ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#showcase"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-[#BFDBFE] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold transition-colors"
          >
            Explore the Platform
          </a>
        </div>
      </div>
    </section>
  );
};
