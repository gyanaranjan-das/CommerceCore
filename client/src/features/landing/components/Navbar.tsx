import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuthStore } from '../../../stores/authStore';

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const accessToken = useAuthStore((s) => s.accessToken);

  const navLinks = [
    { label: 'Product', href: '#showcase' },
    { label: 'Features', href: '#features' },
    { label: 'Solutions', href: '#workflow' },
    { label: 'About', href: '#faq' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold text-sm">
            CC
          </div>
          <span className="text-base font-semibold tracking-tight text-[#0F172A]">CommerceCore</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} className="hover:text-[#0F172A] transition-colors">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {accessToken ? (
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] whitespace-nowrap"
              >
                Log In
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
          {navLinks.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A]"
            >
              {l.label}
            </a>
          ))}
          <div className="pt-3 border-t border-[#E2E8F0] flex gap-2.5">
            <Link
              to="/login"
              className="flex-1 text-center py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#0F172A]"
            >
              Log In
            </Link>
            <Link
              to={accessToken ? '/dashboard' : '/login'}
              className="flex-1 text-center py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
