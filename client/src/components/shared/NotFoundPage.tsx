import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
    <div className="text-4xl font-bold text-[#0F172A]">404</div>
    <p className="text-sm text-[#64748B] mt-2 mb-5">The page you requested could not be found.</p>
    <Link
      to="/dashboard"
      className="px-4 py-2 text-sm font-medium bg-[#2563EB] text-white rounded-lg hover:bg-[#1D4ED8]"
    >
      Back to Dashboard
    </Link>
  </div>
);
