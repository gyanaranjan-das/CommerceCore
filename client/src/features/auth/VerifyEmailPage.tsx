import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../../services/api';

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [verified, setVerified] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/verify-email', { token });
      setVerified(true);
      toast.success('Email verified successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Verification failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[14px] p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-[#0F172A]">Verify Email</h1>
        <p className="text-sm text-[#64748B] mt-1 mb-6">
          {verified ? 'Your email has been verified.' : 'Paste your verification token below.'}
        </p>
        {!verified && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Verification token"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg font-mono"
            />
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium"
            >
              Verify Email
            </button>
          </form>
        )}
        <div className="mt-5 text-center">
          <Link to="/login" className="text-xs font-medium text-[#2563EB] hover:underline">
            Go to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
