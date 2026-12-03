import React from 'react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_MAP: Record<Tone, string> = {
  success: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
  warning: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  info: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
  neutral: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]',
};

const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: 'success',
  HEALTHY: 'success',
  DELIVERED: 'success',
  PAID: 'success',
  CONFIRMED: 'info',
  PROCESSING: 'info',
  SHIPPED: 'info',
  PENDING: 'warning',
  LOW_STOCK: 'warning',
  PARTIALLY_PAID: 'warning',
  UNPAID: 'warning',
  CANCELLED: 'danger',
  OUT_OF_STOCK: 'danger',
  SUSPENDED: 'danger',
  FAILED: 'danger',
  DRAFT: 'neutral',
  ARCHIVED: 'neutral',
  INACTIVE: 'neutral',
  RETURNED: 'neutral',
  REFUNDED: 'neutral',
};

export const StatusBadge: React.FC<{ status: string; label?: string }> = ({ status, label }) => {
  const tone = STATUS_TONE[status] || 'neutral';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${TONE_MAP[tone]}`}
    >
      {(label || status).replace(/_/g, ' ')}
    </span>
  );
};
