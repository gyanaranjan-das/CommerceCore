import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('If the email exists, a reset token has been sent.');
    } catch {
      toast.error('Failed to process request');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-[14px] p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-[#0F172A]">Reset your password</h1>
        <p className="text-sm text-[#64748B] mt-1 mb-6">
          {sent ? 'Check your email (or server console in dev mode) for the reset token.' : 'Enter your account email.'}
        </p>
        {!sent && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium"
            >
              Send reset token
            </button>
          </form>
        )}
        <div className="mt-5 text-center">
          <Link to="/login" className="text-xs font-medium text-[#2563EB] hover:underline">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
