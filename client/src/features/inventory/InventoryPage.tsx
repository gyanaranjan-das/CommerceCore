import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SlidersHorizontal, History } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../services/api';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuthStore } from '../../stores/authStore';

export const InventoryPage: React.FC = () => {
  const [tab, setTab] = useState<'stock' | 'history'>('stock');
  const [selected, setSelected] = useState<any | null>(null);
  const [adjustmentType, setAdjustmentType] = useState<'ADD' | 'REMOVE' | 'CORRECT'>('ADD');
  const [quantity, setQuantity] = useState('10');
  const [reason, setReason] = useState('');
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const queryClient = useQueryClient();

  const { data: invData } = useQuery({
    queryKey: ['inventory'],
    queryFn: async () => (await api.get('/inventory')).data.data,
  });

  const { data: txData } = useQuery({
    queryKey: ['inventory-transactions'],
    queryFn: async () => (await api.get('/inventory/transactions')).data.data,
    enabled: tab === 'history',
  });

  const adjustMutation = useMutation({
    mutationFn: async () =>
      api.post('/inventory/adjustments', {
        inventoryId: selected.id,
        adjustmentType,
        quantity: Number(quantity),
        reason,
      }),
    onSuccess: () => {
      toast.success('Inventory adjusted and recorded in ledger');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
      setSelected(null);
      setReason('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Adjustment failed'),
  });

  const previewOnHand = () => {
    if (!selected) return 0;
    const q = Number(quantity) || 0;
    if (adjustmentType === 'ADD') return selected.quantityOnHand + q;
    if (adjustmentType === 'REMOVE') return Math.max(0, selected.quantityOnHand - q);
    return q;
  };

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Real-time stock availability, reservations, and auditable movement ledger."
        actions={
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1">
            <button
              onClick={() => setTab('stock')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'stock' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B]'}`}
            >
              Stock Levels
            </button>
            <button
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'history' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B]'}`}
            >
              <History className="w-3.5 h-3.5" />
              Stock Ledger
            </button>
          </div>
        }
      />

      {tab === 'stock' ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">On Hand</th>
                  <th className="px-4 py-3">Reserved</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Reorder Level</th>
                  <th className="px-4 py-3">Health</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(invData || []).map((inv: any) => (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      {inv.product?.name || `${inv.variant?.product?.name} (${inv.variant?.name})`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#64748B]">
                      {inv.product?.sku || inv.variant?.sku}
                    </td>
                    <td className="px-4 py-3">{inv.quantityOnHand}</td>
                    <td className="px-4 py-3 text-[#64748B]">{inv.quantityReserved}</td>
                    <td className="px-4 py-3 font-semibold">{inv.availableStock}</td>
                    <td className="px-4 py-3 text-[#64748B]">{inv.reorderLevel}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inv.stockHealth} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasPermission('inventory.adjust') && (
                        <button
                          onClick={() => setSelected(inv)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E2E8F0] hover:bg-[#F1F5F9]"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Adjust
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-semibold text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Prev → New</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">By</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(txData || []).map((t: any) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-medium">
                      {t.inventory?.product?.name || t.inventory?.variant?.name}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.type} />
                    </td>
                    <td className="px-4 py-3 font-semibold">{t.quantity}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {t.previousQuantity} → {t.newQuantity}
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{t.reason}</td>
                    <td className="px-4 py-3 text-xs">
                      {t.user?.firstName} {t.user?.lastName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#94A3B8]">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Side Drawer for Stock Adjustment */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="bg-white w-full max-w-md h-full p-6 overflow-y-auto border-l border-[#E2E8F0]">
            <h2 className="text-lg font-semibold text-[#0F172A]">Adjust Stock</h2>
            <p className="text-xs text-[#64748B] mt-1 mb-5">
              {selected.product?.name || selected.variant?.name} (Current On Hand: {selected.quantityOnHand}, Reserved: {selected.quantityReserved})
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                adjustMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium mb-1">Adjustment Type</label>
                <select
                  value={adjustmentType}
                  onChange={(e) => setAdjustmentType(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white"
                >
                  <option value="ADD">Add Stock (+)</option>
                  <option value="REMOVE">Remove Stock (-)</option>
                  <option value="CORRECT">Correct Stock (=)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Quantity</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>

              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs flex justify-between">
                <span className="text-[#64748B]">Resulting On-Hand Stock:</span>
                <span className="font-semibold text-[#0F172A]">{previewOnHand()} units</span>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Reason (Required for Audit)</label>
                <textarea
                  required
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Damaged in transit, Cycle count correction..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustMutation.isPending}
                  className="px-4 py-2 text-sm bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-lg"
                >
                  {adjustMutation.isPending ? 'Applying...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
