import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';

const NEXT_STATUS: Record<string, string | null> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
  DELIVERED: null,
  CANCELLED: null,
  RETURNED: null,
};

export const OrderDetailsPage: React.FC = () => {
  const { id } = useParams();
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => (await api.get(`/orders/${id}`)).data.data,
  });

  const advanceMutation = useMutation({
    mutationFn: async (nextStatus: string) => api.patch(`/orders/${id}/status`, { status: nextStatus }),
    onSuccess: () => {
      toast.success('Order status updated');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Status update failed'),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => api.post(`/orders/${id}/cancel`, { reason: cancelReason }),
    onSuccess: () => {
      toast.success('Order cancelled and reserved stock released');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      setShowCancel(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Cancellation failed'),
  });

  if (isLoading || !order) return <div className="text-sm text-[#64748B]">Loading order...</div>;

  const nextStatus = NEXT_STATUS[order.status];
  const canCancel = ['DRAFT', 'PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status);

  return (
    <div>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${new Date(order.createdAt).toLocaleString()}`}
        actions={
          <>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-[#E2E8F0] bg-white rounded-lg"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>
            {nextStatus && (
              <button
                onClick={() => advanceMutation.mutate(nextStatus)}
                className="px-4 py-2 text-sm bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg"
              >
                Mark as {nextStatus}
              </button>
            )}
            {canCancel && (
              <button
                onClick={() => setShowCancel(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] rounded-lg font-medium"
              >
                <XCircle className="w-4 h-4" />
                Cancel Order
              </button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Order Items (Price Snapshots)</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
                <th className="pb-2">Product</th>
                <th className="pb-2">SKU</th>
                <th className="pb-2">Unit Price</th>
                <th className="pb-2">Qty</th>
                <th className="pb-2 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {order.items.map((item: any) => (
                <tr key={item.id}>
                  <td className="py-3 font-medium">{item.productName}</td>
                  <td className="py-3 font-mono text-xs text-[#64748B]">{item.sku}</td>
                  <td className="py-3">₹{Number(item.unitPrice).toLocaleString()}</td>
                  <td className="py-3">{item.quantity}</td>
                  <td className="py-3 text-right font-medium">₹{Number(item.lineTotal).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex justify-end">
            <div className="w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Subtotal</span>
                <span>₹{Number(order.subtotal).toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#0F172A] text-base pt-1 border-t border-[#E2E8F0]">
                <span>Total</span>
                <span>₹{Number(order.totalAmount).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-3">Status & Customer</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Order Status</span>
                <StatusBadge status={order.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Payment</span>
                <StatusBadge status={order.paymentStatus} />
              </div>
              <div className="pt-2 border-t border-[#E2E8F0]">
                <div className="font-medium">
                  {order.customer?.firstName} {order.customer?.lastName}
                </div>
                <div className="text-xs text-[#64748B]">{order.customer?.email}</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-3">Status Timeline</h2>
            <div className="space-y-3">
              {order.statusHistory.map((h: any) => (
                <div key={h.id} className="text-xs border-l-2 border-[#2563EB] pl-3">
                  <div className="font-semibold text-[#0F172A]">{h.newStatus}</div>
                  {h.note && <div className="text-[#64748B]">{h.note}</div>}
                  <div className="text-[#94A3B8]">{new Date(h.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-[14px] w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-[#0F172A]">Confirm Order Cancellation</h2>
            <p className="text-xs text-[#64748B] mt-1 mb-4">
              Cancelling {order.orderNumber} will immediately release all reserved stock back to available inventory.
            </p>
            <textarea
              required
              minLength={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Enter cancellation reason..."
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg mb-4"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowCancel(false)} className="px-4 py-2 text-sm border rounded-lg">
                Keep Order
              </button>
              <button
                onClick={() => cancelMutation.mutate()}
                disabled={cancelReason.trim().length < 3 || cancelMutation.isPending}
                className="px-4 py-2 text-sm bg-[#DC2626] text-white rounded-lg font-medium disabled:opacity-60"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
