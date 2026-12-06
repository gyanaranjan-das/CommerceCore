import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => (
  <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-12">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-[#2563EB] text-white flex items-center justify-center font-bold text-xs">
              CC
            </div>
            <span className="text-sm font-semibold text-[#0F172A]">CommerceCore</span>
          </div>
          <p className="mt-3 text-xs text-[#475569] leading-relaxed">
            A centralized workspace for modern commerce operations.
          </p>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#0F172A] mb-3">Product</div>
          <ul className="space-y-2 text-xs text-[#475569]">
            <li><a href="#showcase" className="hover:text-[#0F172A]">Overview</a></li>
            <li><a href="#features" className="hover:text-[#0F172A]">Features</a></li>
            <li><a href="#workflow" className="hover:text-[#0F172A]">Workflow</a></li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#0F172A] mb-3">Resources</div>
          <ul className="space-y-2 text-xs text-[#475569]">
            <li><a href="#faq" className="hover:text-[#0F172A]">FAQ</a></li>
            <li>
              <a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer" className="hover:text-[#0F172A]">
                API Documentation
              </a>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#0F172A] mb-3">Account</div>
          <ul className="space-y-2 text-xs text-[#475569]">
            <li><Link to="/login" className="hover:text-[#0F172A]">Log In</Link></li>
            <li><Link to="/register" className="hover:text-[#0F172A]">Get Started</Link></li>
          </ul>
        </div>
      </div>

      <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
        <span>© {new Date().getFullYear()} CommerceCore. All rights reserved.</span>
        <span>Internal Order & Inventory Operations Platform</span>
      </div>
    </div>
  </footer>
);
